import { MAX_MESH_POINTS, type MeshPoint } from "./config";
import { toHex, type RGB } from "./color";

export interface PhotoMeshResult {
  mesh: MeshPoint[];
  palette: string[];
  background: string;
}

interface SamplePixel {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  lum: number;
  sat: number;
}

function rgbDistSq(a: RGB, b: RGB): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export async function extractMeshFromPhoto(
  file: File,
  pointCount = 8
): Promise<PhotoMeshResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (PNG, JPG, WebP, etc.).");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        el.onload = null;
        el.onerror = null;
        reject(new Error("Timed out reading that image."));
      }, 8000);
      el.onload = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        el.onload = null;
        el.onerror = null;
        resolve(el);
      };
      el.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        el.onload = null;
        el.onerror = null;
        reject(new Error("Could not read that image."));
      };
      el.src = bitmapUrl;
    });

    const sampleW = 48;
    const sampleH = 48;
    const canvas = document.createElement("canvas");
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

    const samples: SamplePixel[] = [];
    for (let y = 0; y < sampleH; y++) {
      for (let x = 0; x < sampleW; x++) {
        const idx = (y * sampleW + x) * 4;
        const a = data[idx + 3] / 255;
        if (a < 0.15) continue;
        const r = data[idx] / 255;
        const g = data[idx + 1] / 255;
        const b = data[idx + 2] / 255;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        samples.push({
          x: (x + 0.5) / sampleW,
          y: (y + 0.5) / sampleH,
          r,
          g,
          b,
          lum,
          sat,
        });
      }
    }

    if (samples.length < 4) {
      throw new Error("The photo appears empty or transparent.");
    }

    // Divide image into spatial grid cells matching desired pointCount (up to 16)
    const count = Math.min(MAX_MESH_POINTS, Math.max(4, Math.round(pointCount)));
    const cols = Math.max(2, Math.round(Math.sqrt(count)));
    const rows = Math.max(2, Math.ceil(count / cols));

    const mesh: MeshPoint[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (mesh.length >= count) break;
        const x0 = c / cols;
        const x1 = (c + 1) / cols;
        const y0 = r / rows;
        const y1 = (r + 1) / rows;
        const cell = samples.filter(
          (s) => s.x >= x0 && s.x < x1 && s.y >= y0 && s.y < y1
        );
        if (cell.length === 0) continue;

        // Weighted average emphasizing vivid & midtone colors in each region
        let wr = 0;
        let wg = 0;
        let wb = 0;
        let wx = 0;
        let wy = 0;
        let totalW = 0;
        for (const s of cell) {
          const weight = 0.4 + s.sat * 1.4 + (1 - Math.abs(s.lum - 0.55)) * 0.4;
          wr += s.r * weight;
          wg += s.g * weight;
          wb += s.b * weight;
          wx += s.x * weight;
          wy += s.y * weight;
          totalW += weight;
        }
        const hex = toHex([wr / totalW, wg / totalW, wb / totalW]);
        mesh.push([round3(wx / totalW), round3(wy / totalW), hex]);
      }
    }

    // Darkest / edge-most sample cluster becomes background
    const sortedByLum = [...samples].sort((a, b) => a.lum - b.lum);
    const darkCount = Math.max(1, Math.floor(sortedByLum.length * 0.12));
    let br = 0;
    let bg = 0;
    let bb = 0;
    for (let i = 0; i < darkCount; i++) {
      br += sortedByLum[i]!.r;
      bg += sortedByLum[i]!.g;
      bb += sortedByLum[i]!.b;
    }
    const background = toHex([br / darkCount, bg / darkCount, bb / darkCount]);

    // Extract 6 distinct palette stops via greedy farthest-color selection
    const paletteCandidates = [...samples]
      .sort((a, b) => b.sat - a.sat)
      .slice(0, 120);
    const chosen: RGB[] = [];
    if (paletteCandidates.length > 0) {
      const first = paletteCandidates[0]!;
      chosen.push([first.r, first.g, first.b]);
      while (chosen.length < 6 && chosen.length < paletteCandidates.length) {
        let bestSample = paletteCandidates[0]!;
        let bestDist = -1;
        for (const s of paletteCandidates) {
          const rgb: RGB = [s.r, s.g, s.b];
          const minDist = Math.min(...chosen.map((c) => rgbDistSq(rgb, c)));
          if (minDist > bestDist) {
            bestDist = minDist;
            bestSample = s;
          }
        }
        chosen.push([bestSample.r, bestSample.g, bestSample.b]);
      }
    }

    const palette =
      chosen.length >= 2
        ? chosen.map((c) => toHex(c))
        : mesh.slice(0, 6).map((p) => p[2]);

    canvas.width = 0;
    canvas.height = 0;

    return {
      mesh: mesh.slice(0, MAX_MESH_POINTS),
      palette: palette.slice(0, 6),
      background,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
