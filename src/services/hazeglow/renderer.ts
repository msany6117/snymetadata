import { cellGrid } from "./cells";
import {
  EFFECT_COLOR_MODES,
  EFFECTS,
  MAX_MESH_POINTS,
  MAX_STOPS,
  MOTIONS,
  SHAPES,
  type Effect,
  type GradientConfig,
  type Motion,
} from "./config";
import { IDLE_POINTER, type PointerState } from "./pointer";
import { mulberry32 } from "./random";
import { VERTEX_SHADER, cellShader, compositeShader, fragmentShader } from "./shader";
import { createColors } from "./tokens";

export interface RendererOptions {
  preserveDrawingBuffer?: boolean;
  powerPreference?: WebGLPowerPreference;
  failIfMajorPerformanceCaveat?: boolean;
  initialConfig?: GradientConfig;
}

export interface Renderer {
  readonly maxSize: number;
  readonly isSoftware: boolean;
  readonly ready: Promise<boolean>;
  render(config: GradientConfig, time: number, pointer?: PointerState): void;
  renderTile?(
    config: GradientConfig,
    time: number,
    fullWidth: number,
    fullHeight: number,
    tileOriginX: number,
    tileOriginY: number,
    tileWidth: number,
    tileHeight: number,
    pointer?: PointerState,
  ): void;
  getBufferSize?(): { width: number; height: number };
  finish?(): void;
  flush(): void;
  waitFrameDone(signal?: AbortSignal): Promise<void>;
  resize(width: number, height: number): void;
  dispose(): void;
}

const UNIFORMS = [
  "u_resolution",
  "u_tileOrigin",
  "u_time",
  "u_loop",
  "u_seed",
  "u_grainSeed",
  "u_shape",
  "u_motion",
  "u_center",
  "u_size",
  "u_roundness",
  "u_softness",
  "u_rotation",
  "u_rampDirection",
  "u_angle",
  "u_warp",
  "u_warpScale",
  "u_grain",
  "u_palette",
  "u_paletteCount",
  "u_background",
  "u_meshPoints",
  "u_meshColors",
  "u_meshCount",
  "u_effect",
  "u_effectSize",
  "u_effectAmount",
  "u_effectColorMode",
  "u_pointer",
  "u_pointerForce",
] as const;

export const MAX_RESTORES = 1;
const MAX_MAIN_CACHE = 16;
const MAX_CELL_CACHE = 8;
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|lavapipe|basic render|software/i;
const GENERIC_RENDERER = "WebKit WebGL";

type UniformName = (typeof UNIFORMS)[number];
type Uniforms = Record<UniformName, WebGLUniformLocation | null>;

interface Pass {
  program: WebGLProgram;
  uniforms: Uniforms;
}

interface CellTarget {
  composite: Pass;
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  limit: number;
  width: number;
  height: number;
  passes: Map<Motion, Pass>;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string, label: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    console.error(`[hazeglow] ${label} shader compile failed:`, gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function uniformsOf(gl: WebGL2RenderingContext, program: WebGLProgram): Uniforms {
  const uniforms = {} as Uniforms;
  for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
  return uniforms;
}

function link(gl: WebGL2RenderingContext, source: string, label: string): Pass | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER, "vertex");
  const fragment = compile(gl, gl.FRAGMENT_SHADER, source, label);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    console.error(`[hazeglow] ${label} program link failed:`, gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return { program, uniforms: uniformsOf(gl, program) };
}

function createCellTarget(gl: WebGL2RenderingContext): CellTarget | null {
  const composite = link(gl, compositeShader(), "composite");
  if (!composite) return null;
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  if (!texture || !framebuffer) {
    gl.deleteProgram(composite.program);
    if (texture) gl.deleteTexture(texture);
    if (framebuffer) gl.deleteFramebuffer(framebuffer);
    return null;
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, 1, 1, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (complete) {
    const rawLimit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const limit = typeof rawLimit === "number" && Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 2048;
    return { composite, texture, framebuffer, limit, width: 1, height: 1, passes: new Map() };
  }
  gl.deleteProgram(composite.program);
  gl.deleteTexture(texture);
  gl.deleteFramebuffer(framebuffer);
  return null;
}

function deleteCellTarget(gl: WebGL2RenderingContext, target: CellTarget): void {
  if (!gl.isContextLost()) {
    gl.deleteProgram(target.composite.program);
    for (const pass of target.passes.values()) gl.deleteProgram(pass.program);
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.framebuffer);
  }
  target.passes.clear();
}

function rendererName(gl: WebGL2RenderingContext): string {
  try {
    const reported: unknown = gl.getParameter(gl.RENDERER);
    if (typeof reported === "string" && reported !== GENERIC_RENDERER) return reported;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const unmasked: unknown = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null;
    return typeof unmasked === "string" ? unmasked : "";
  } catch {
    return "";
  }
}

export function createRenderer(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options?: RendererOptions,
): Renderer | null {
  const baseAttrs: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? false,
    powerPreference: options?.powerPreference ?? "low-power",
  };
  let acquired: WebGL2RenderingContext | null = null;
  try {
    acquired = canvas.getContext("webgl2", {
      ...baseAttrs,
      failIfMajorPerformanceCaveat: options?.failIfMajorPerformanceCaveat ?? false,
    }) as WebGL2RenderingContext | null;
    if (!acquired) {
      acquired = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: options?.preserveDrawingBuffer ?? false,
        failIfMajorPerformanceCaveat: false,
      }) as WebGL2RenderingContext | null;
    }
    if (!acquired) {
      acquired = canvas.getContext("webgl2") as WebGL2RenderingContext | null;
    }
  } catch (err) {
    console.warn("[hazeglow] getContext('webgl2') threw:", err);
    acquired = null;
  }
  if (!acquired) {
    console.warn("[hazeglow] WebGL2 context unavailable in this browser/environment.");
    return null;
  }
  const gl: WebGL2RenderingContext = acquired;
  if (gl.isContextLost()) {
    console.warn("[hazeglow] WebGL2 context was already lost.");
    return null;
  }
  const isSoftware = SOFTWARE_RENDERER.test(rendererName(gl));

  const mainCache = new Map<string, Pass>();
  const failedKeys = new Set<string>();
  let fallbackPass: Pass | null = null;
  let cellTarget: CellTarget | null | undefined;
  let disposed = false;
  let losses = 0;
  let last: { config: GradientConfig; time: number; pointer: PointerState } | null = null;
  const palette = new Float32Array(MAX_STOPS * 3);
  const meshPoints = new Float32Array(MAX_MESH_POINTS * 2);
  const meshColors = new Float32Array(MAX_MESH_POINTS * 3);

  function keyOf(motion: Motion, effect: Effect): string {
    return `${motion}:${effect}`;
  }

  function evictOldestMain(keepKey: string): void {
    while (mainCache.size > MAX_MAIN_CACHE) {
      const oldestKey = mainCache.keys().next().value;
      if (!oldestKey || oldestKey === keepKey) break;
      const oldest = mainCache.get(oldestKey);
      mainCache.delete(oldestKey);
      if (oldest && !gl.isContextLost() && oldest !== fallbackPass) {
        gl.deleteProgram(oldest.program);
      }
    }
  }

  function getOrCompileMain(motion: Motion, effect: Effect): Pass | null {
    const key = keyOf(motion, effect);
    const cached = mainCache.get(key);
    if (cached) {
      // Refresh LRU order
      mainCache.delete(key);
      mainCache.set(key, cached);
      return cached;
    }
    if (!failedKeys.has(key)) {
      const pass = link(gl, fragmentShader(motion, effect), key);
      if (pass) {
        mainCache.set(key, pass);
        evictOldestMain(key);
        return pass;
      }
      failedKeys.add(key);
    }
    // Graceful fallback: drop effect first, then motion, then baseline uber/none
    if (effect !== "none") {
      const noFx = getOrCompileMain(motion, "none");
      if (noFx) return noFx;
    }
    if (motion !== "none") {
      const bare = getOrCompileMain("none", "none");
      if (bare) return bare;
    }
    if (!fallbackPass && !failedKeys.has("uber")) {
      fallbackPass = link(gl, fragmentShader(), "uber");
      if (!fallbackPass) failedKeys.add("uber");
    }
    return fallbackPass;
  }

  function getOrCompileCell(target: CellTarget, motion: Motion): Pass | null {
    const cached = target.passes.get(motion);
    if (cached) {
      target.passes.delete(motion);
      target.passes.set(motion, cached);
      return cached;
    }
    const pass = link(gl, cellShader(motion), `cell:${motion}`);
    if (!pass) return null;
    target.passes.set(motion, pass);
    while (target.passes.size > MAX_CELL_CACHE) {
      const oldestKey = target.passes.keys().next().value;
      if (!oldestKey || oldestKey === motion) break;
      const oldest = target.passes.get(oldestKey);
      target.passes.delete(oldestKey);
      if (oldest && !gl.isContextLost()) gl.deleteProgram(oldest.program);
    }
    return pass;
  }

  const initMotion: Motion = options?.initialConfig?.motion ?? "drift";
  const initEffect: Effect = options?.initialConfig?.effect ?? "none";
  const initialPass = getOrCompileMain(initMotion, initEffect);
  if (!initialPass) {
    console.warn("[hazeglow] Initial WebGL2 shader failed to compile.");
    return null;
  }
  const ready = Promise.resolve(true);

  const colors = createColors("ownerDocument" in canvas ? canvas : null, () => {
    if (last && !disposed) render(last.config, last.time, last.pointer);
  });

  function render(config: GradientConfig, time: number, pointer: PointerState = IDLE_POINTER): void {
    last = { config, time, pointer };
    if (disposed || gl.isContextLost()) return;
    const single = getOrCompileMain(config.motion, config.effect);
    if (!single) return;

    const stops = config.palette.slice(0, MAX_STOPS);
    stops.forEach((stop, index) => palette.set(colors.get(stop), index * 3));
    const mesh = config.mesh.slice(0, MAX_MESH_POINTS);
    mesh.forEach(([x, y, color], index) => {
      meshPoints[index * 2] = x;
      meshPoints[index * 2 + 1] = y;
      meshColors.set(colors.get(color), index * 3);
    });

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const grid = cellGrid(config.effect, config.effectSize, width, height);
    if (grid && cellTarget === undefined) cellTarget = createCellTarget(gl);
    let active: CellTarget | null =
      grid && cellTarget && grid.width <= cellTarget.limit && grid.height <= cellTarget.limit ? cellTarget : null;
    if (grid && active) {
      gl.bindTexture(gl.TEXTURE_2D, active.texture);
      if (grid.width > active.width || grid.height > active.height) {
        const nextWidth = Math.max(grid.width, active.width);
        const nextHeight = Math.max(grid.height, active.height);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, nextWidth, nextHeight, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, null);
        if (gl.getError() === gl.NO_ERROR) {
          active.width = nextWidth;
          active.height = nextHeight;
        } else {
          deleteCellTarget(gl, active);
          cellTarget = null;
          active = null;
        }
      }
    }
    if (grid && active) {
      const cellPass = getOrCompileCell(active, config.motion);
      if (cellPass) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, active.framebuffer);
        draw(cellPass, grid.width, grid.height, config, time, pointer, stops.length, mesh.length);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        draw(active.composite, width, height, config, time, pointer, stops.length, mesh.length);
        return;
      }
    }
    draw(single, width, height, config, time, pointer, stops.length, mesh.length);
  }

  function renderTile(
    config: GradientConfig,
    time: number,
    fullWidth: number,
    fullHeight: number,
    tileOriginX: number,
    tileOriginY: number,
    tileWidth: number,
    tileHeight: number,
    pointer: PointerState = IDLE_POINTER,
  ): void {
    if (disposed || gl.isContextLost()) return;
    const single = getOrCompileMain(config.motion, config.effect);
    if (!single) return;

    const stops = config.palette.slice(0, MAX_STOPS);
    stops.forEach((stop, index) => palette.set(colors.get(stop), index * 3));
    const mesh = config.mesh.slice(0, MAX_MESH_POINTS);
    mesh.forEach(([x, y, color], index) => {
      meshPoints[index * 2] = x;
      meshPoints[index * 2 + 1] = y;
      meshColors.set(colors.get(color), index * 3);
    });

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    draw(
      single,
      tileWidth,
      tileHeight,
      config,
      time,
      pointer,
      stops.length,
      mesh.length,
      fullWidth,
      fullHeight,
      tileOriginX,
      tileOriginY,
    );
  }

  function draw(
    pass: Pass,
    width: number,
    height: number,
    config: GradientConfig,
    time: number,
    pointer: PointerState,
    stopCount: number,
    meshCount: number,
    fullWidth = gl.drawingBufferWidth,
    fullHeight = gl.drawingBufferHeight,
    tileOriginX = 0,
    tileOriginY = 0,
  ): void {
    const uniforms = pass.uniforms;
    gl.viewport(0, 0, width, height);
    gl.useProgram(pass.program);
    gl.uniform2f(uniforms.u_resolution, fullWidth, fullHeight);
    gl.uniform2f(uniforms.u_tileOrigin, tileOriginX, tileOriginY);
    gl.uniform1f(uniforms.u_time, time);
    gl.uniform1f(uniforms.u_loop, config.loop * config.speed);
    const offset = mulberry32(config.seed);
    gl.uniform2f(uniforms.u_seed, offset() * 100, offset() * 100);
    gl.uniform1ui(uniforms.u_grainSeed, config.seed >>> 0);
    gl.uniform1i(uniforms.u_shape, Math.max(0, SHAPES.indexOf(config.shape)));
    gl.uniform1i(uniforms.u_motion, Math.max(0, MOTIONS.indexOf(config.motion)));
    gl.uniform2f(uniforms.u_center, config.center[0], config.center[1]);
    gl.uniform2f(uniforms.u_size, config.size[0], config.size[1]);
    gl.uniform1f(uniforms.u_roundness, config.roundness);
    gl.uniform1f(uniforms.u_softness, config.softness);
    gl.uniform1f(uniforms.u_rotation, (config.rotation * Math.PI) / 180);
    gl.uniform1f(uniforms.u_rampDirection, config.rampDirection);
    gl.uniform1f(uniforms.u_angle, (config.angle * Math.PI) / 180);
    gl.uniform1f(uniforms.u_warp, config.warp);
    gl.uniform1f(uniforms.u_warpScale, config.warpScale);
    gl.uniform1f(uniforms.u_grain, config.grain);
    gl.uniform3fv(uniforms.u_palette, palette);
    gl.uniform1i(uniforms.u_paletteCount, Math.max(1, stopCount));
    gl.uniform3fv(uniforms.u_background, colors.get(config.background));
    gl.uniform2fv(uniforms.u_meshPoints, meshPoints);
    gl.uniform3fv(uniforms.u_meshColors, meshColors);
    gl.uniform1i(uniforms.u_meshCount, meshCount);
    gl.uniform1i(uniforms.u_effect, Math.max(0, EFFECTS.indexOf(config.effect)));
    gl.uniform1f(uniforms.u_effectSize, config.effectSize);
    gl.uniform1f(uniforms.u_effectAmount, config.effectAmount);
    gl.uniform1i(uniforms.u_effectColorMode, Math.max(0, EFFECT_COLOR_MODES.indexOf(config.effectColorMode)));
    gl.uniform2f(uniforms.u_pointer, pointer.x, pointer.y);
    const direction = config.hoverMode === "push" ? -1 : 1;
    gl.uniform1f(uniforms.u_pointerForce, pointer.force * config.hover * direction);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function clearPrograms(): void {
    mainCache.clear();
    failedKeys.clear();
    fallbackPass = null;
    cellTarget = undefined;
  }

  function onContextLost(event: Event): void {
    losses += 1;
    if (losses <= MAX_RESTORES) event.preventDefault();
    clearPrograms();
  }

  function onContextRestored(): void {
    if (disposed) return;
    if (last) render(last.config, last.time, last.pointer);
  }

  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  const rawMaxRb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  const rawMaxVp = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | null;
  const maxRb = typeof rawMaxRb === "number" && Number.isFinite(rawMaxRb) && rawMaxRb > 0 ? rawMaxRb : 4096;
  const maxVp = rawMaxVp && rawMaxVp.length >= 2 ? [rawMaxVp[0]!, rawMaxVp[1]!] : [maxRb, maxRb];

  return {
    maxSize: Math.min(maxRb, ...maxVp),
    isSoftware,
    ready,
    render,
    renderTile,
    getBufferSize() {
      return {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
      };
    },
    finish() {
      if (!gl.isContextLost()) gl.finish();
    },
    flush() {
      if (!gl.isContextLost()) gl.flush();
    },
    async waitFrameDone(signal?: AbortSignal) {
      if (gl.isContextLost() || disposed) return;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        gl.finish();
        return;
      }
      gl.flush();
      const startedAt = performance.now();
      try {
        while (!gl.isContextLost() && !disposed) {
          if (signal?.aborted) return;
          const status = gl.clientWaitSync(sync, 0, 0);
          if (
            status === gl.ALREADY_SIGNALED ||
            status === gl.CONDITION_SATISFIED ||
            status === gl.WAIT_FAILED
          ) {
            return;
          }
          if (performance.now() - startedAt > 10000) {
            return;
          }
          await new Promise((r) => setTimeout(r, 10));
        }
      } finally {
        if (!gl.isContextLost()) {
          gl.deleteSync(sync);
        }
      }
    },
    resize(width, height) {
      const nextWidth = Math.max(1, Math.round(width));
      const nextHeight = Math.max(1, Math.round(height));
      if (canvas.width !== nextWidth) canvas.width = nextWidth;
      if (canvas.height !== nextHeight) canvas.height = nextHeight;
    },
    dispose() {
      disposed = true;
      colors.dispose();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      if (!gl.isContextLost()) {
        for (const pass of mainCache.values()) {
          if (pass !== fallbackPass) gl.deleteProgram(pass.program);
        }
        if (fallbackPass) gl.deleteProgram(fallbackPass.program);
      }
      if (cellTarget) deleteCellTarget(gl, cellTarget);
      clearPrograms();
    },
  };
}
