import type { GradientConfig } from "./config";
import { IDLE_POINTER, type PointerState } from "./pointer";
import type { Renderer } from "./renderer";

function hexToRgba(color: string, alpha: number): string {
  const c = color.trim();
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
  if (match) {
    let hex = match[1]!;
    if (hex.length === 3) hex = hex.split("").map((ch) => ch + ch).join("");
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
  }
  return c;
}

export function createCanvas2dRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;

  let disposed = false;

  function render(config: GradientConfig, time: number, pointer: PointerState = IDLE_POINTER): void {
    if (disposed || !ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    if (w <= 0 || h <= 0) return;

    const minSide = Math.min(w, h);
    const t = config.motion === "none" ? 0 : time;
    const palette = config.palette.length > 0 ? config.palette : ["#6a3df5", "#35aef2", "#f59a22"];

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = config.background || "#05030f";
    ctx.fillRect(0, 0, w, h);

    if (config.shape === "mesh" && config.mesh.length > 0) {
      const spread = minSide * (0.42 + 0.35 * config.softness);
      for (let i = 0; i < config.mesh.length; i++) {
        const pt = config.mesh[i]!;
        const phase = i * 2.399;
        const ox = Math.sin(t * 0.7 + phase) * 0.06;
        const oy = Math.cos(t * 0.65 + phase * 1.3) * 0.06;
        const px = (pt[0] + ox + (pointer.x - pt[0]) * pointer.force * config.hover * 0.08) * w;
        const py = (pt[1] + oy + (pointer.y - pt[1]) * pointer.force * config.hover * 0.08) * h;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, spread);
        grad.addColorStop(0, hexToRgba(pt[2], 0.92));
        grad.addColorStop(0.55, hexToRgba(pt[2], 0.42));
        grad.addColorStop(1, hexToRgba(pt[2], 0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      return;
    }

    const driftX = Math.sin(t * 0.55) * 0.055;
    const driftY = Math.cos(t * 0.47) * 0.045;
    const breathe = 1 + Math.sin(t * 0.85) * (config.motion === "none" ? 0 : 0.08);
    const dir = config.hoverMode === "push" ? -1 : 1;
    const cx = (config.center[0] + driftX + (pointer.x - 0.5) * pointer.force * config.hover * 0.08 * dir) * w;
    const cy = (config.center[1] + driftY + (pointer.y - 0.5) * pointer.force * config.hover * 0.08 * dir) * h;
    const rx = Math.max(20, config.size[0] * minSide * 0.85 * breathe);
    const ry = Math.max(20, config.size[1] * minSide * 0.85 * breathe);
    const angleRad = ((config.angle + config.rotation) * Math.PI) / 180 + Math.sin(t * 0.4) * (config.motion === "none" ? 0 : 0.14);

    // Base directional linear wash
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);
    const halfDiag = Math.hypot(w, h) * 0.52;
    const baseGrad = ctx.createLinearGradient(
      cx - cosA * halfDiag,
      cy - sinA * halfDiag,
      cx + cosA * halfDiag,
      cy + sinA * halfDiag,
    );
    const count = palette.length;
    for (let i = 0; i < count; i++) {
      baseGrad.addColorStop(count === 1 ? 0.5 : i / (count - 1), hexToRgba(palette[i]!, 0.65));
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Soft glowing lobes matching palette stops
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const lobes = Math.min(count, 6);
    for (let i = 0; i < lobes; i++) {
      const phase = (i / lobes) * Math.PI * 2 + t * 0.45;
      const lx = cx + Math.cos(phase) * rx * 0.42;
      const ly = cy + Math.sin(phase * 1.15) * ry * 0.42;
      const rad = Math.max(rx, ry) * (0.72 + 0.35 * config.softness);
      const rg = ctx.createRadialGradient(lx, ly, 0, lx, ly, rad);
      rg.addColorStop(0, hexToRgba(palette[i]!, 0.72));
      rg.addColorStop(0.5, hexToRgba(palette[i]!, 0.28));
      rg.addColorStop(1, hexToRgba(palette[i]!, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  return {
    maxSize: 4096,
    isSoftware: true,
    ready: Promise.resolve(true),
    render,
    flush() {},
    async waitFrameDone() {},
    resize(width, height) {
      const nextWidth = Math.max(1, Math.round(width));
      const nextHeight = Math.max(1, Math.round(height));
      if (canvas.width !== nextWidth) canvas.width = nextWidth;
      if (canvas.height !== nextHeight) canvas.height = nextHeight;
    },
    dispose() {
      disposed = true;
    },
  };
}
