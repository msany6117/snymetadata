// Monochrome Geometric, Moroccan & Minimalist Tile Mosaic Patterns (from Reference Sheets 1-4)
// Resolution-independent Canvas2D procedural vector tiles for 1080p, 4K & 8K with zero watermarks.

export interface MosaicStyleMeta {
  id: string;
  name: string;
  description: string;
  creamDefault?: boolean;
}

export const SIGNATURE_MOSAIC_METAS: MosaicStyleMeta[] = [
  // Sheet 1 — Geometric & Weave Tile Patterns (36)
  { id: 'mos-chained-diamond-lattice', name: 'Chained Diamond Key Lattice', description: 'Interlocking vertical diamond frames linked by curved arch bridges' },
  { id: 'mos-double-line-hex-key', name: 'Double-Line Hexagonal Key', description: 'Architectural double-stroked staggered elongated hexagons' },
  { id: 'mos-overlapping-petal-rings', name: 'Overlapping Petal Ring Mesh', description: 'Crisp intersecting circular rings forming four-petal stars' },
  { id: 'mos-nested-diamond-totem', name: 'Nested Diamond Lozenge Columns', description: 'Concentric double-outlined diamond tiles stacked cleanly' },
  { id: 'mos-knit-leaf-braid', name: 'Knitted Leaf Braid Columns', description: 'Vertical braided wheat-ear knit columns of twin curved leaves' },
  { id: 'mos-zigzag-striped-herring', name: 'Bold Zigzag Ribbed Herringbone', description: 'Alternating thick ribbed diagonal chevron zigzag columns' },
  { id: 'mos-bold-diamond-wireframe', name: 'Crisp Diagonal Diamond Wireframe', description: 'Bold uniform 45-degree diagonal crossing square lattice' },
  { id: 'mos-dense-chevron-columns', name: 'Tight Vertical Chevron Weave', description: 'High-contrast alternating dark and light vertical chevron ribbons' },
  { id: 'mos-thick-sine-stripes', name: 'Bold Undulating Wave Stripes', description: 'Thick smooth horizontal sinusoidal ribbon waves' },
  { id: 'mos-pixel-checker-grid', name: 'Classic Crisp Checkerboard', description: 'Clean high-contrast alternating solid square checkerboard' },
  { id: 'mos-circle-cut-quatrefoil', name: 'Ring & Cross Quatrefoil Mesh', description: 'Intersecting circles overlaid with diagonal crosshairs' },
  { id: 'mos-diagonal-3bar-weave', name: 'Diagonal Triple-Bar Basketweave', description: '45-degree rotated 3-bar alternating woven basketweave' },
  { id: 'mos-nested-triangle-peaks', name: 'Nested Striped Mountain Chevrons', description: 'Multi-lined concentric chevron mountain peaks stacked vertically' },
  { id: 'mos-bold-nested-lozenges', name: 'Nested Bold Diamond Frames', description: 'Thick black diamond outlines enclosing solid mini diamonds' },
  { id: 'mos-thick-honeycomb-outline', name: 'Bold Honeycomb Hex Frame', description: 'Heavy architectural hexagonal honeycomb wireframe cells' },
  { id: 'mos-tartan-hatched-squares', name: 'Tartan Hatched Check Plaid', description: 'Thin double-grid plaid accented with diagonal hatched squares' },
  { id: 'mos-curved-crescent-waves', name: 'Bold Flowing Crescent Scales', description: 'Staggered rows of thick sweeping curved crescent blades' },
  { id: 'mos-teardrop-rain-drops', name: 'Crisp Falling Teardrop Matrix', description: 'Staggered columns of bold pointed raindrop silhouettes' },
  { id: 'mos-four-petal-star-blocks', name: 'Four-Point Star Negative Tiles', description: 'Rounded white petals framing sharp black 4-point concave stars' },
  { id: 'mos-ring-and-dot-polka', name: 'Ring & Solid Polka Alternating', description: 'Checkerboard alternation of bold open rings and solid discs' },
  { id: 'mos-double-plaid-bead-grid', name: 'Beaded Double-Line Plaid Grid', description: 'Heavy double-bar tartan grid with bright node dots at crossings' },
  { id: 'mos-elongated-diamond-trellis', name: 'Tall Stretched Diamond Trellis', description: 'Crisp tall vertical diamond lattice with elongated proportions' },
  { id: 'mos-cross-diamond-tile', name: 'Framed Cross & Diamond Grid', description: 'Square grid subdivided by diamonds and center dots' },
  { id: 'mos-overlapping-ring-medallions', name: 'Double-Ring Flower Medallions', description: 'Bold intersecting concentric ring quatrefoil medallions' },
  { id: 'mos-open-scallop-garlands', name: 'Open Hanging Scallop Garlands', description: 'Rows of crisp single-arc downward hanging scalloped waves' },
  { id: 'mos-bold-horizontal-zigbands', name: 'Bold Alternating Zigzag Bands', description: 'Layered thick dark and light horizontal zigzag ribbons' },
  { id: 'mos-triple-seigaiha-scales', name: 'Triple-Ring Japanese Seigaiha', description: 'Classic concentric triple-arc overlapping Japanese wave fans' },
  { id: 'mos-dense-horizontal-zigzags', name: 'Dense Horizontal Chevron Stripes', description: 'Tight crisp parallel horizontal black-and-white zigzag waves' },
  { id: 'mos-thin-horizontal-zigzags', name: 'Fine Minimal Horizontal Zigzags', description: 'Delicate thin wide-spaced horizontal zigzag line rows' },
  { id: 'mos-notched-square-trellis', name: 'Broken-Node Diamond Trellis', description: 'Heavy diamond grid punctuated with crisp open square breaks' },
  { id: 'mos-bold-diagonal-ribbons', name: 'Varied Diagonal Stripe Ribbons', description: 'Crisp parallel 45-degree stripes in alternating weights' },
  { id: 'mos-ogival-petal-trellis', name: 'Moroccan Ogival Petal Trellis', description: 'Classic Islamic/Moroccan ogee lantern lattice tiles' },
  { id: 'mos-concentric-bold-diamonds', name: 'Concentric Target Diamond Tiles', description: 'Nested thick black square diamonds with bold centers' },
  { id: 'mos-braided-chain-links', name: 'Interlocking Braided Rope Links', description: 'Vertical twisted S-curve braided chain link columns' },
  { id: 'mos-peacock-ogee-drops', name: 'Peacock Eye Ogee Teardrops', description: 'Vertical staggered ogee teardrop eyes with dark pupils' },
  { id: 'mos-zigzag-triangle-rows', name: 'Stacked Solid Triangle Stripes', description: 'Horizontal rows of bold solid triangles with crisp white gaps' },

  // Sheet 2 — Geometric Line Repeats (9)
  { id: 'mos-cross-and-x-stars', name: 'Plus Cross & X-Star Lattice', description: 'Alternating plus crosses and four-petal X stars on warm cream', creamDefault: true },
  { id: 'mos-micro-horizontal-zig', name: 'Tight Micro Horizontal Zigzags', description: 'Fine high-density horizontal zigzag wave lines', creamDefault: true },
  { id: 'mos-dotted-vertex-hex', name: 'Vertex-Dotted Honeycomb Grid', description: 'Clean hexagon wireframe accented with tiny vertex dots', creamDefault: true },
  { id: 'mos-sine-eye-wave-dots', name: 'Wavy Eye & Center Dot Matrix', description: 'Undulating double sine ribbons enclosing bold eye dots', creamDefault: true },
  { id: 'mos-totem-geo-glyphs', name: 'Minimal Triangle Square Totem', description: 'Alternating vertical columns of dotted squares, triangles and ticks', creamDefault: true },
  { id: 'mos-wavy-cell-net', name: 'Undulating Rounded Cell Net', description: 'Horizontal wavy lines pinching into alternating rounded ovals', creamDefault: true },
  { id: 'mos-double-vertex-hex', name: 'Double-Line Vertex Dotted Hex', description: 'Double-edged hexagonal honeycomb with pinned vertex nodes', creamDefault: true },
  { id: 'mos-compressed-diamond-perspective', name: 'Compressed Diamond Wire Mesh', description: 'Flat elongated overlapping diamond lattice weave', creamDefault: true },
  { id: 'mos-dense-multi-seigaiha', name: 'Multi-Ring Fine Seigaiha Waves', description: 'Dense five-ring concentric Japanese seigaiha wave fans', creamDefault: true },

  // Sheet 3 — Minimalist Icon & Geometric Tiles (selected unique patterns)
  { id: 'mos-turing-labyrinth-loops', name: 'Connected Turing Maze Loops', description: 'Rounded interlocking serpentine maze channels' },
  { id: 'mos-harlequin-hourglass-check', name: 'Harlequin Checkered Diamonds', description: 'Crisp alternating black and white diamond checkboard' },
  { id: 'mos-open-ring-polka-grid', name: 'Staggered Open Circle Rings', description: 'Minimalist staggered grid of bold outlined rings' },
  { id: 'mos-pinwheel-triangle-squares', name: 'Split Pinwheel Triangle Tiles', description: 'Asymmetric 4-triangle black-and-white pinwheel quilt blocks' },
  { id: 'mos-concentric-diamond-frame', name: 'Concentric Square Diamond Bulls-Eye', description: 'Nested diagonal square outlines inside repeating grid' },
  { id: 'mos-tall-chevron-stack', name: 'Crisp Tall Nested Chevrons', description: 'Minimal sharp vertical nested V-chevron line stack' },
  { id: 'mos-sparse-triangle-confetti', name: 'Minimalist Triangle Row Scatter', description: 'Clean widely spaced rows of solid black triangles' },
  { id: 'mos-subdivided-octagon-star', name: 'Subdivided Octagon Triangle Grid', description: 'Crisp square grid split diagonally into 8 right triangles' },
  { id: 'mos-crosshair-target-grid', name: 'Minimalist Plus Crosshair Field', description: 'Clean grid of sparse precision plus registration marks' },
  { id: 'mos-stacked-chevron-pyramids', name: 'Solid Stacked Chevron Pyramids', description: 'Stacked solid black triangle chevron columns' },
  { id: 'mos-four-point-star-lattice', name: 'Fine 4-Point Sparkle Tessellation', description: 'Delicate repeating four-pointed star wireframe grid' },
  { id: 'mos-bullseye-concentric-rings', name: 'Geometric Target Ring & Arcs', description: 'Bold concentric circles interlocked across square tiles' },
  { id: 'mos-greek-horseshoe-loops', name: 'Omega Loop Chain Columns', description: 'Continuous undulating U-and-Omega ribbon columns' },
  { id: 'mos-vertical-herring-columns', name: 'Vertical Herringbone Leaf Bands', description: 'Horizontal chevron stripes split down crisp center axes' },
  { id: 'mos-curved-kaleido-arches', name: 'Intersecting Arch Kaleidoscope', description: 'Ornate overlapping curved cathedral arches inside squares' },
  { id: 'mos-scattered-hex-rings', name: 'Floating Open Hexagon Tiles', description: 'Staggered bold outlined hexagons with clean breathing room' },
  { id: 'mos-nested-lozenge-facets', name: 'Nested Diamond Facet Columns', description: 'Layered concentric diamonds with triangle corner accents' },
  { id: 'mos-flared-concave-x-star', name: 'Concave Star & Ring Tile', description: 'Bold circle frames joined by flared concave diamond arms' },
  { id: 'mos-mini-quatrefoil-blossoms', name: 'Mini Outline Quatrefoil Flowers', description: 'Playful staggered grid of four-petal outlined blossoms' },
  { id: 'mos-organic-pebble-mosaic', name: 'Solid Organic Ink Pebble Mosaic', description: 'Dense bold black organic teardrop & kidney stones mosaic' },
  { id: 'mos-flared-cross-sparkle-tiles', name: 'Concave Cross Star Grid', description: 'Crisp white rounded squares framing sharp 4-point black stars' },
  { id: 'mos-slanted-step-parallelograms', name: 'Stepped Diagonal Block Zigzag', description: 'Cascading solid stepped parallelogram staircase rows' },
  { id: 'mos-skewed-parallelogram-stripes', name: 'Skewed Slanted Checker Blocks', description: 'Dynamic slanted black-and-white diagonal parallelogram grid' },
  { id: 'mos-tiny-sparkle-dust-grid', name: 'Minimalist Micro Sparkle Field', description: 'Clean expansive white field with tiny 4-point star sparkles' },
  { id: 'mos-dashed-diamond-lattice', name: 'Dashed Stitched Diamond Grid', description: 'Crisp 45-degree diagonal crosshatch made of stitched dashes' },
  { id: 'mos-linked-circle-ring-chain', name: 'Linked Circle Chain Lattice', description: 'Overlapping bold ring chain forming round open pores' },

  // Sheet 4 — Moroccan, Bauhaus & Decorative Square Tiles (curated 45+ distinct repeats)
  { id: 'mos-arch-corner-diamond', name: 'Arched Nested Corner Tile', description: 'Layered curved arch corners framing concentric square bands' },
  { id: 'mos-berry-stem-columns', name: 'Botanical Berry Stem Columns', description: 'Vertical stems flanked by crisp circular berry dots' },
  { id: 'mos-hourglass-bowtie-bars', name: 'Hourglass & Vertical Pillar Tile', description: 'Alternating wide X-hourglass wedges and vertical pillar strips' },
  { id: 'mos-rounded-square-cross', name: 'Interlocking Rounded Square Cross', description: 'Thick rounded square loops woven into an architectural cross' },
  { id: 'mos-striped-diamond-bowtie', name: 'Striped Wing Diamond Medallion', description: 'Central black diamond flanked by crisp striped corner wings' },
  { id: 'mos-dome-crown-arch', name: 'Crown Dome Layered Arch', description: 'Ornate double-rimmed circular arch crowned with center dot' },
  { id: 'mos-compass-ring-target', name: 'Compass Ring & Center Diamond', description: 'Segmented target circle enclosing a bold black diamond' },
  { id: 'mos-double-hex-target', name: 'Concentric Hexagon Frame Tile', description: 'Nested hexagons framed inside bold L-shaped corner brackets' },
  { id: 'mos-clover-four-frame', name: 'Quatrefoil Clover Pocket Grid', description: 'Four-leaf rounded clover loops enclosing pointed stars' },
  { id: 'mos-diagonal-double-x', name: 'Double-Bar Criss-Cross Lattice', description: 'Bold intersecting double-parallel diagonal X beams' },
  { id: 'mos-botanical-leaf-sprigs', name: 'Minimalist Leaf Sprig Columns', description: 'Symmetrical pairs of solid leaves growing along vertical stems' },
  { id: 'mos-striped-window-target', name: 'Hatched Corner Window Target', description: 'Centered black square framed by diagonally hatched corner blocks' },
  { id: 'mos-eight-petal-rosette', name: 'Eight-Petal Botanical Rosette', description: 'Crisp eight-petal geometric flower inside corner petals' },
  { id: 'mos-bullseye-pillar-tile', name: 'Target Disc & Pillar Frame', description: 'Bold central circle anchored to vertical stripes and corner arcs' },
  { id: 'mos-octagonal-ribbon-frame', name: 'Octagonal Woven Ribbon Frame', description: 'Double-outlined octagon interlaced with crisp square corners' },
  { id: 'mos-teardrop-diagonals', name: 'Flowing Diagonal Teardrop Beads', description: 'Playful diagonal streams of bold bulbous teardrop shapes' },
  { id: 'mos-hex-bracket-medallion', name: 'Hexagon & Stepped Bracket Tile', description: 'Centered bold hexagon surrounded by stepped L-brackets' },
  { id: 'mos-vertical-keyhole-frame', name: 'Architectural Keyhole Square', description: 'Nested square frame bisected by a crisp central vertical bar' },
  { id: 'mos-botanical-spade-leaf', name: 'Framed Bold Spade Leaf Tile', description: 'Single crisp dual-tone spade leaf inside curved corner brackets' },
  { id: 'mos-woven-celtic-chain', name: 'Woven Interlocking Chain Links', description: 'Tight horizontal woven rope links separated by crisp gaps' },
  { id: 'mos-triangle-stripe-eye', name: 'Nested Inverted Triangle Chevron', description: 'Sharp nested concentric downward triangles in square frames' },
  { id: 'mos-lens-almond-horizon', name: 'Bold Almond Eye Horizon', description: 'Layered double-curved almond eye bands across horizontal strips' },
  { id: 'mos-dotted-corner-cross', name: 'Crisp Crosshair Node Mesh', description: 'Grid squares bridged with circular dot cutouts at vertices' },
  { id: 'mos-half-circle-split-block', name: 'Split Semicircle Contrast Tile', description: 'Modernist vertical split circle in high-contrast black and white' },
  { id: 'mos-striped-plaid-center', name: 'Shaded Plaid Square Cross', description: 'Clean wide crosshair grid enclosing a diagonally hatched square' },
  { id: 'mos-curved-vase-silhouette', name: 'Curved Ogee Vase Frame', description: 'Graceful symmetric Moroccan ogee vase silhouette outlines' },
  { id: 'mos-faceted-diamond-crown', name: 'Faceted Diamond & Bowtie Frame', description: 'Solid black split diamond framed by crisp geometric corner notches' },
  { id: 'mos-diagonal-chevron-step-grid', name: 'Offset Diagonal Step Lattice', description: 'Dynamic bold diagonal maze steps interlocking across tiles' },
];

export const SIGNATURE_MOSAIC_STYLE_IDS = new Set<string>(
  SIGNATURE_MOSAIC_METAS.map((m) => m.id)
);

export const SIGNATURE_MOSAIC_META_MAP = new Map<string, MosaicStyleMeta>(
  SIGNATURE_MOSAIC_METAS.map((m) => [m.id, m])
);

export function isSignatureMosaicStyle(styleId?: string): boolean {
  return Boolean(styleId && SIGNATURE_MOSAIC_STYLE_IDS.has(styleId));
}

export interface MosaicDrawState {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  minDim: number;
  lineScale: number;
  geoScale: number;
  palette: {
    base: [number, number, number];
    primary: [number, number, number];
    secondary: [number, number, number];
    accent: [number, number, number];
    highlight: [number, number, number];
    isLight: boolean;
  };
  density: number;
  seedFloat: number;
  transparent: boolean;
}

const clamp = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);

function rgbCss(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(clamp(rgb[0], 0, 1) * 255);
  const g = Math.round(clamp(rgb[1], 0, 1) * 255);
  const b = Math.round(clamp(rgb[2], 0, 1) * 255);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

function hash2D(ix: number, iy: number, seed: number): number {
  const s = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

function getInk(palette: MosaicDrawState['palette']): string {
  const lum = 0.2126 * palette.base[0] + 0.7152 * palette.base[1] + 0.0722 * palette.base[2];
  if (lum > 0.52) {
    const pLum = 0.2126 * palette.primary[0] + 0.7152 * palette.primary[1] + 0.0722 * palette.primary[2];
    return rgbCss(pLum < 0.26 ? palette.primary : [0.09, 0.09, 0.10], 0.97);
  }
  return rgbCss(palette.highlight, 0.96);
}

function polyPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, sides: number, rot = 0): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function renderSignatureMosaicScene(s: MosaicDrawState, styleId: string): void {
  const { ctx, w, h, minDim, lineScale, geoScale, palette, density, seedFloat, transparent } = s;

  if (!transparent) {
    ctx.save();
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const ink = getInk(palette);
  const bg = transparent ? 'rgba(0,0,0,0)' : rgbCss(palette.base, 1);
  const densityScale = clamp(1.25 - density * 0.44, 0.6, 1.5);
  const cell = Math.max(18, minDim * 0.088 * geoScale * densityScale);
  const lw = Math.max(0.9, (minDim / 920) * 1.9 * lineScale);

  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Helper to iterate a square tile grid of step T
  const tileGrid = (T: number, drawTile: (x: number, y: number, r: number, c: number) => void, staggerX = 0) => {
    const cols = Math.ceil(w / T) + 2;
    const rows = Math.ceil(h / T) + 2;
    for (let r = -1; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        drawTile(c * T + (r % 2 === 0 ? 0 : staggerX * T), r * T, r, c);
      }
    }
  };

  switch (styleId) {
    case 'mos-chained-diamond-lattice': {
      const T = cell * 0.95;
      ctx.lineWidth = lw * 1.15;
      tileGrid(T, (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x + T * 0.5, y);
        ctx.lineTo(x + T * 0.88, y + T * 0.5);
        ctx.lineTo(x + T * 0.5, y + T);
        ctx.lineTo(x + T * 0.12, y + T * 0.5);
        ctx.closePath();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y + T * 0.5, T * 0.22, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
      });
      break;
    }

    case 'mos-double-line-hex-key': {
      const T = cell * 1.15;
      ctx.lineWidth = lw * 0.95;
      tileGrid(T, (x, y) => {
        const drawHex = (inset: number) => {
          const pw = T * 0.42 - inset;
          const ph = T * 0.46 - inset;
          const cx = x + T * 0.5;
          const cy = y + T * 0.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy - ph);
          ctx.lineTo(cx + pw, cy - ph * 0.45);
          ctx.lineTo(cx + pw, cy + ph * 0.45);
          ctx.lineTo(cx, cy + ph);
          ctx.lineTo(cx - pw, cy + ph * 0.45);
          ctx.lineTo(cx - pw, cy - ph * 0.45);
          ctx.closePath();
          ctx.stroke();
        };
        drawHex(0);
        drawHex(T * 0.12);
      }, 0.5);
      break;
    }

    case 'mos-overlapping-petal-rings':
    case 'mos-overlapping-ring-medallions':
    case 'mos-circle-cut-quatrefoil':
    case 'mos-linked-circle-ring-chain': {
      const T = cell * 0.92;
      const rad = styleId === 'mos-linked-circle-ring-chain' ? T * 0.44 : T * 0.52;
      ctx.lineWidth = lw * (styleId === 'mos-linked-circle-ring-chain' ? 1.55 : 1.1);
      tileGrid(T, (x, y) => {
        ctx.beginPath();
        ctx.arc(x + T * 0.5, y + T * 0.5, rad, 0, Math.PI * 2);
        ctx.stroke();
        if (styleId === 'mos-overlapping-ring-medallions') {
          ctx.beginPath();
          ctx.arc(x + T * 0.5, y + T * 0.5, rad * 0.62, 0, Math.PI * 2);
          ctx.stroke();
        } else if (styleId === 'mos-circle-cut-quatrefoil') {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + T, y + T);
          ctx.moveTo(x + T, y);
          ctx.lineTo(x, y + T);
          ctx.stroke();
        }
      });
      break;
    }

    case 'mos-nested-diamond-totem':
    case 'mos-bold-nested-lozenges':
    case 'mos-concentric-bold-diamonds':
    case 'mos-concentric-diamond-frame':
    case 'mos-nested-lozenge-facets': {
      const T = cell * 0.95;
      const bold = styleId === 'mos-bold-nested-lozenges' || styleId === 'mos-concentric-bold-diamonds';
      ctx.lineWidth = lw * (bold ? 2.2 : 1.1);
      tileGrid(T, (x, y) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        for (const scale of [0.46, 0.28]) {
          ctx.beginPath();
          ctx.moveTo(cx, cy - T * scale);
          ctx.lineTo(cx + T * scale, cy);
          ctx.lineTo(cx, cy + T * scale);
          ctx.lineTo(cx - T * scale, cy);
          ctx.closePath();
          ctx.stroke();
        }
        if (bold || styleId === 'mos-nested-lozenge-facets') {
          ctx.beginPath();
          ctx.moveTo(cx, cy - T * 0.13);
          ctx.lineTo(cx + T * 0.13, cy);
          ctx.lineTo(cx, cy + T * 0.13);
          ctx.lineTo(cx - T * 0.13, cy);
          ctx.closePath();
          ctx.fill();
        }
      }, styleId === 'mos-nested-diamond-totem' ? 0.5 : 0);
      break;
    }

    case 'mos-knit-leaf-braid':
    case 'mos-botanical-leaf-sprigs': {
      const tw = cell * 0.72;
      const th = cell * 0.48;
      const cols = Math.ceil(w / tw) + 2;
      const rows = Math.ceil(h / th) + 2;
      for (let c = 0; c <= cols; c++) {
        const cx = c * tw;
        if (styleId === 'mos-botanical-leaf-sprigs') {
          ctx.lineWidth = lw * 1.1;
          ctx.beginPath();
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, h);
          ctx.stroke();
        }
        for (let r = -1; r <= rows; r++) {
          const cy = r * th;
          for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(cx + side * tw * 0.18, cy);
            ctx.rotate(side * -0.58);
            ctx.beginPath();
            ctx.ellipse(0, 0, tw * 0.24, th * 0.16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
      break;
    }

    case 'mos-zigzag-striped-herring':
    case 'mos-dense-chevron-columns':
    case 'mos-vertical-herring-columns': {
      const cw = cell * 0.72;
      const rh = cell * 0.42;
      const cols = Math.ceil(w / cw) + 2;
      const rows = Math.ceil(h / rh) + 3;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw;
        const dir = c % 2 === 0 ? 1 : -1;
        for (let r = -2; r <= rows; r++) {
          const y = r * rh;
          if ((r + (styleId === 'mos-zigzag-striped-herring' ? c : 0)) % 2 === 0) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + cw, y + dir * rh * 0.65);
            ctx.lineTo(x + cw, y + dir * rh * 0.65 + rh * 0.48);
            ctx.lineTo(x, y + rh * 0.48);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.lineWidth = lw * 1.1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      break;
    }

    case 'mos-bold-diamond-wireframe':
    case 'mos-elongated-diamond-trellis':
    case 'mos-compressed-diamond-perspective':
    case 'mos-notched-square-trellis':
    case 'mos-dashed-diamond-lattice': {
      const T = cell * 0.72;
      const aspectY =
        styleId === 'mos-elongated-diamond-trellis'
          ? 1.75
          : styleId === 'mos-compressed-diamond-perspective'
            ? 0.46
            : 1.0;
      ctx.lineWidth = lw * (styleId === 'mos-notched-square-trellis' ? 2.4 : 1.35);
      if (styleId === 'mos-dashed-diamond-lattice') ctx.setLineDash([T * 0.22, T * 0.14]);
      const cols = Math.ceil(w / T) + 3;
      const rows = Math.ceil(h / (T * aspectY)) + 3;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.5) * T;
          const cy = r * T * aspectY * 0.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy - T * aspectY * 0.5);
          ctx.lineTo(cx + T * 0.5, cy);
          ctx.lineTo(cx, cy + T * aspectY * 0.5);
          ctx.lineTo(cx - T * 0.5, cy);
          ctx.closePath();
          ctx.stroke();
          if (styleId === 'mos-notched-square-trellis' && !transparent) {
            ctx.fillStyle = bg;
            ctx.fillRect(cx - T * 0.08, cy - T * aspectY * 0.5 - T * 0.08, T * 0.16, T * 0.16);
            ctx.fillStyle = ink;
          }
        }
      }
      ctx.setLineDash([]);
      break;
    }

    case 'mos-thick-sine-stripes':
    case 'mos-sine-eye-wave-dots':
    case 'mos-wavy-cell-net': {
      const rowH = cell * 0.54;
      const waveW = cell * 1.15;
      const amp = rowH * 0.34;
      ctx.lineWidth = lw * (styleId === 'mos-thick-sine-stripes' ? 2.6 : 1.4);
      const rows = Math.ceil(h / rowH) + 2;
      for (let r = -1; r <= rows; r++) {
        const by = r * rowH;
        const flip = styleId !== 'mos-thick-sine-stripes' && r % 2 === 1 ? Math.PI : 0;
        ctx.beginPath();
        const segs = Math.ceil(w / (waveW * 0.15)) + 2;
        for (let k = 0; k <= segs; k++) {
          const x = (k / segs) * w;
          const y = by + Math.sin((x / waveW) * Math.PI * 2 + flip) * amp;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        if (styleId === 'mos-sine-eye-wave-dots' && r % 2 === 0) {
          for (let x = waveW * 0.25; x < w + waveW; x += waveW) {
            ctx.beginPath();
            ctx.arc(x, by + rowH * 0.5, Math.max(1.8, lw * 1.6), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'mos-pixel-checker-grid':
    case 'mos-harlequin-hourglass-check':
    case 'mos-skewed-parallelogram-stripes': {
      const T = cell * 0.56;
      const cols = Math.ceil(w / T) + 3;
      const rows = Math.ceil(h / T) + 3;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          if ((r + c) % 2 !== 0) continue;
          const x = c * T;
          const y = r * T;
          if (styleId === 'mos-harlequin-hourglass-check') {
            ctx.beginPath();
            ctx.moveTo(x + T * 0.5, y);
            ctx.lineTo(x + T, y + T * 0.5);
            ctx.lineTo(x + T * 0.5, y + T);
            ctx.lineTo(x, y + T * 0.5);
            ctx.closePath();
            ctx.fill();
          } else if (styleId === 'mos-skewed-parallelogram-stripes') {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + T, y + T * 0.35);
            ctx.lineTo(x + T, y + T * 1.35);
            ctx.lineTo(x, y + T);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillRect(x, y, T, T);
          }
        }
      }
      break;
    }

    case 'mos-diagonal-3bar-weave': {
      const T = cell * 0.96;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(Math.PI / 4);
      const span = Math.ceil((w + h) / T) + 3;
      for (let r = -span; r <= span; r++) {
        for (let c = -span; c <= span; c++) {
          const x = c * T;
          const y = r * T;
          const horiz = (r + c) % 2 === 0;
          for (let b = 0; b < 3; b++) {
            const p = (b + 0.18) * (T / 3);
            const bw = T * 0.22;
            if (horiz) ctx.fillRect(x + T * 0.06, y + p, T * 0.88, bw);
            else ctx.fillRect(x + p, y + T * 0.06, bw, T * 0.88);
          }
        }
      }
      ctx.restore();
      break;
    }

    case 'mos-nested-triangle-peaks':
    case 'mos-tall-chevron-stack':
    case 'mos-stacked-chevron-pyramids': {
      const tw = cell * 1.05;
      const th = cell * 0.68;
      const cols = Math.ceil(w / tw) + 2;
      const rows = Math.ceil(h / th) + 3;
      ctx.lineWidth = lw * 1.25;
      for (let c = -1; c <= cols; c++) {
        const x = c * tw;
        for (let r = -1; r <= rows; r++) {
          const y = r * th;
          if (styleId === 'mos-stacked-chevron-pyramids') {
            ctx.beginPath();
            ctx.moveTo(x, y + th);
            ctx.lineTo(x + tw * 0.5, y);
            ctx.lineTo(x + tw, y + th);
            ctx.closePath();
            ctx.fill();
          } else {
            const lines = styleId === 'mos-tall-chevron-stack' ? 2 : 3;
            for (let k = 0; k < lines; k++) {
              const off = k * (th * 0.24);
              ctx.beginPath();
              ctx.moveTo(x, y + th - off);
              ctx.lineTo(x + tw * 0.5, y - off);
              ctx.lineTo(x + tw, y + th - off);
              ctx.stroke();
            }
          }
        }
      }
      break;
    }

    case 'mos-thick-honeycomb-outline':
    case 'mos-dotted-vertex-hex':
    case 'mos-double-vertex-hex':
    case 'mos-scattered-hex-rings': {
      const r = cell * 0.44;
      const dx = r * Math.sqrt(3) * (styleId === 'mos-scattered-hex-rings' ? 1.38 : 1.0);
      const dy = r * 1.5 * (styleId === 'mos-scattered-hex-rings' ? 1.38 : 1.0);
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;
      ctx.lineWidth = lw * (styleId === 'mos-thick-honeycomb-outline' ? 2.4 : 1.05);
      for (let row = -1; row <= rows; row++) {
        for (let col = -1; col <= cols; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          polyPath(ctx, cx, cy, r * (styleId === 'mos-scattered-hex-rings' ? 0.78 : 1.0), 6, Math.PI / 6);
          ctx.stroke();
          if (styleId === 'mos-double-vertex-hex') {
            polyPath(ctx, cx, cy, r * 0.78, 6, Math.PI / 6);
            ctx.stroke();
          }
          if (styleId === 'mos-dotted-vertex-hex' || styleId === 'mos-double-vertex-hex') {
            for (let v = 0; v < 6; v++) {
              const a = Math.PI / 6 + (v * Math.PI) / 3;
              ctx.beginPath();
              ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.max(1.5, lw * 1.25), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
      break;
    }

    case 'mos-tartan-hatched-squares':
    case 'mos-double-plaid-bead-grid':
    case 'mos-striped-plaid-center': {
      const T = cell * 1.18;
      const g = T * 0.22;
      ctx.lineWidth = lw * (styleId === 'mos-double-plaid-bead-grid' ? 1.85 : 1.05);
      tileGrid(T, (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x, y + g);
        ctx.lineTo(x + T, y + g);
        ctx.moveTo(x + g, y);
        ctx.lineTo(x + g, y + T);
        ctx.stroke();
        if (styleId === 'mos-tartan-hatched-squares' || styleId === 'mos-striped-plaid-center') {
          const box = T * 0.42;
          const bx = x + g + (T - g - box) * 0.5;
          const by = y + g + (T - g - box) * 0.5;
          ctx.strokeRect(bx, by, box, box);
          for (let k = 0.25; k < 1.75; k += 0.35) {
            ctx.beginPath();
            ctx.moveTo(bx + Math.max(0, k - 1) * box, by + Math.min(1, k) * box);
            ctx.lineTo(bx + Math.min(1, k) * box, by + Math.max(0, k - 1) * box);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.arc(x + g * 0.5, y + g * 0.5, lw * 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }

    case 'mos-curved-crescent-waves':
    case 'mos-open-scallop-garlands':
    case 'mos-triple-seigaiha-scales':
    case 'mos-dense-multi-seigaiha': {
      const T = cell * 1.05;
      const rowH = T * (styleId === 'mos-open-scallop-garlands' ? 0.55 : 0.46);
      const cols = Math.ceil(w / T) + 2;
      const rows = Math.ceil(h / rowH) + 2;
      ctx.lineWidth = lw * (styleId === 'mos-open-scallop-garlands' ? 1.45 : 1.0);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.5) * T;
          const cy = r * rowH;
          if (styleId === 'mos-open-scallop-garlands') {
            ctx.beginPath();
            ctx.arc(cx, cy, T * 0.5, 0, Math.PI);
            ctx.stroke();
          } else if (styleId === 'mos-curved-crescent-waves') {
            ctx.beginPath();
            ctx.arc(cx, cy + T * 0.35, T * 0.46, Math.PI * 1.15, Math.PI * 1.9);
            ctx.lineTo(cx + T * 0.22, cy + T * 0.35);
            ctx.arc(cx, cy + T * 0.45, T * 0.36, Math.PI * 1.9, Math.PI * 1.15, true);
            ctx.closePath();
            ctx.fill();
          } else {
            const rings = styleId === 'mos-dense-multi-seigaiha' ? 5 : 3;
            if (!transparent) {
              ctx.fillStyle = bg;
              ctx.beginPath();
              ctx.arc(cx, cy, T * 0.5, Math.PI, Math.PI * 2);
              ctx.closePath();
              ctx.fill();
            }
            ctx.fillStyle = ink;
            for (let k = 1; k <= rings; k++) {
              ctx.beginPath();
              ctx.arc(cx, cy, (T * 0.5 * k) / rings, Math.PI, Math.PI * 2);
              ctx.stroke();
            }
          }
        }
      }
      break;
    }

    case 'mos-teardrop-rain-drops':
    case 'mos-peacock-ogee-drops':
    case 'mos-teardrop-diagonals': {
      const T = cell * 0.78;
      const cols = Math.ceil(w / T) + 2;
      const rows = Math.ceil(h / T) + 2;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.5) * T;
          const cy = r * T;
          ctx.save();
          ctx.translate(cx, cy);
          if (styleId === 'mos-teardrop-diagonals') ctx.rotate(-0.65);
          ctx.beginPath();
          ctx.moveTo(0, -T * 0.34);
          ctx.bezierCurveTo(T * 0.28, T * 0.06, T * 0.24, T * 0.34, 0, T * 0.34);
          ctx.bezierCurveTo(-T * 0.24, T * 0.34, -T * 0.28, T * 0.06, 0, -T * 0.34);
          ctx.fill();
          if (styleId === 'mos-peacock-ogee-drops' && !transparent) {
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(0, T * 0.14, T * 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = ink;
            ctx.beginPath();
            ctx.arc(0, T * 0.14, T * 0.06, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      break;
    }

    case 'mos-four-petal-star-blocks':
    case 'mos-flared-concave-x-star':
    case 'mos-flared-cross-sparkle-tiles':
    case 'mos-four-point-star-lattice':
    case 'mos-tiny-sparkle-dust-grid': {
      const T = cell * 0.92;
      tileGrid(T, (x, y) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        const r =
          styleId === 'mos-tiny-sparkle-dust-grid'
            ? T * 0.12
            : styleId === 'mos-four-point-star-lattice'
              ? T * 0.26
              : T * 0.42;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
        ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
        ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
        ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
        ctx.closePath();
        if (styleId === 'mos-four-point-star-lattice' || styleId === 'mos-flared-concave-x-star') {
          ctx.lineWidth = lw * 1.25;
          ctx.stroke();
        } else {
          ctx.fill();
        }
      }, styleId === 'mos-tiny-sparkle-dust-grid' ? 0.5 : 0);
      break;
    }

    case 'mos-ring-and-dot-polka':
    case 'mos-open-ring-polka-grid': {
      const T = cell * 0.68;
      ctx.lineWidth = lw * 2.0;
      tileGrid(T, (x, y, r, c) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        const rad = T * 0.24;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        if (styleId === 'mos-ring-and-dot-polka' && (r + c) % 2 === 0) ctx.fill();
        else ctx.stroke();
      }, styleId === 'mos-open-ring-polka-grid' ? 0.5 : 0);
      break;
    }

    case 'mos-cross-diamond-tile':
    case 'mos-subdivided-octagon-star': {
      const T = cell * 0.96;
      ctx.lineWidth = lw * 1.1;
      tileGrid(T, (x, y) => {
        ctx.strokeRect(x, y, T, T);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + T, y + T);
        ctx.moveTo(x + T, y);
        ctx.lineTo(x, y + T);
        ctx.moveTo(x + T * 0.5, y);
        ctx.lineTo(x + T * 0.5, y + T);
        ctx.moveTo(x, y + T * 0.5);
        ctx.lineTo(x + T, y + T * 0.5);
        ctx.stroke();
        if (styleId === 'mos-cross-diamond-tile') {
          ctx.beginPath();
          ctx.moveTo(x + T * 0.5, y + T * 0.14);
          ctx.lineTo(x + T * 0.86, y + T * 0.5);
          ctx.lineTo(x + T * 0.5, y + T * 0.86);
          ctx.lineTo(x + T * 0.14, y + T * 0.5);
          ctx.closePath();
          ctx.stroke();
        }
      });
      break;
    }

    case 'mos-bold-horizontal-zigbands':
    case 'mos-dense-horizontal-zigzags':
    case 'mos-thin-horizontal-zigzags':
    case 'mos-micro-horizontal-zig': {
      const rowH = cell * (styleId === 'mos-micro-horizontal-zig' ? 0.24 : styleId === 'mos-bold-horizontal-zigbands' ? 0.48 : 0.36);
      const zigW = cell * (styleId === 'mos-micro-horizontal-zig' ? 0.32 : 0.62);
      const amp = rowH * 0.44;
      ctx.lineWidth = lw * (styleId === 'mos-bold-horizontal-zigbands' ? 3.0 : styleId === 'mos-thin-horizontal-zigzags' ? 0.9 : 1.5);
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      for (let y = -rowH; y <= h + rowH * 2; y += rowH) {
        ctx.beginPath();
        let dir = 1;
        ctx.moveTo(-zigW, y);
        for (let x = 0; x <= w + zigW * 2; x += zigW * 0.5) {
          ctx.lineTo(x, y + dir * amp);
          dir *= -1;
        }
        ctx.stroke();
      }
      break;
    }

    case 'mos-bold-diagonal-ribbons': {
      const step = cell * 0.48;
      const span = w + h + step;
      let idx = 0;
      for (let d = -h; d <= span; d += step) {
        ctx.lineWidth = lw * (idx % 2 === 0 ? 2.6 : 1.0);
        ctx.beginPath();
        ctx.moveTo(d, h);
        ctx.lineTo(d + h, 0);
        ctx.stroke();
        idx++;
      }
      break;
    }

    case 'mos-ogival-petal-trellis':
    case 'mos-curved-kaleido-arches':
    case 'mos-curved-vase-silhouette': {
      const T = cell * 0.98;
      ctx.lineWidth = lw * 1.25;
      tileGrid(T, (x, y) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, y);
        ctx.bezierCurveTo(x + T * 0.92, y + T * 0.22, x + T * 0.92, y + T * 0.78, cx, y + T);
        ctx.bezierCurveTo(x + T * 0.08, y + T * 0.78, x + T * 0.08, y + T * 0.22, cx, y);
        ctx.stroke();
        if (styleId === 'mos-curved-kaleido-arches') {
          ctx.beginPath();
          ctx.arc(cx, cy, T * 0.24, 0, Math.PI * 2);
          ctx.stroke();
        }
      }, styleId === 'mos-ogival-petal-trellis' ? 0.5 : 0);
      break;
    }

    case 'mos-braided-chain-links':
    case 'mos-greek-horseshoe-loops':
    case 'mos-woven-celtic-chain': {
      const T = cell * 0.68;
      ctx.lineWidth = lw * 2.1;
      tileGrid(T, (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x + T * 0.25, y);
        ctx.bezierCurveTo(x + T * 0.85, y + T * 0.35, x + T * 0.85, y + T * 0.65, x + T * 0.25, y + T);
        ctx.moveTo(x + T * 0.75, y);
        ctx.bezierCurveTo(x + T * 0.15, y + T * 0.35, x + T * 0.15, y + T * 0.65, x + T * 0.75, y + T);
        ctx.stroke();
      });
      break;
    }

    case 'mos-zigzag-triangle-rows':
    case 'mos-sparse-triangle-confetti':
    case 'mos-slanted-step-parallelograms': {
      const T = cell * 0.66;
      tileGrid(T, (x, y) => {
        if (styleId === 'mos-sparse-triangle-confetti') {
          polyPath(ctx, x + T * 0.5, y + T * 0.5, T * 0.14, 3, -Math.PI / 2);
          ctx.fill();
        } else if (styleId === 'mos-slanted-step-parallelograms') {
          ctx.fillRect(x + T * 0.1, y + T * 0.1, T * 0.55, T * 0.45);
        } else {
          ctx.beginPath();
          ctx.moveTo(x + T * 0.08, y + T * 0.88);
          ctx.lineTo(x + T * 0.5, y + T * 0.12);
          ctx.lineTo(x + T * 0.92, y + T * 0.88);
          ctx.closePath();
          ctx.fill();
        }
      }, styleId === 'mos-slanted-step-parallelograms' ? 0.5 : 0);
      break;
    }

    case 'mos-cross-and-x-stars':
    case 'mos-crosshair-target-grid':
    case 'mos-dotted-corner-cross': {
      const T = cell * 0.82;
      ctx.lineWidth = lw * 1.45;
      tileGrid(T, (x, y, r, c) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        const arm = T * 0.2;
        if (styleId === 'mos-cross-and-x-stars' && (r + c) % 2 === 1) {
          ctx.beginPath();
          ctx.moveTo(cx - arm * 0.8, cy - arm * 0.8);
          ctx.lineTo(cx + arm * 0.8, cy + arm * 0.8);
          ctx.moveTo(cx + arm * 0.8, cy - arm * 0.8);
          ctx.lineTo(cx - arm * 0.8, cy + arm * 0.8);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(cx - arm, cy);
          ctx.lineTo(cx + arm, cy);
          ctx.moveTo(cx, cy - arm);
          ctx.lineTo(cx, cy + arm);
          ctx.stroke();
        }
        if (styleId === 'mos-dotted-corner-cross') {
          ctx.beginPath();
          ctx.arc(x, y, lw * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }

    case 'mos-totem-geo-glyphs': {
      const T = cell * 0.86;
      ctx.lineWidth = lw * 1.05;
      tileGrid(T, (x, y, _r, c) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        if (c % 2 === 0) {
          ctx.strokeRect(cx - T * 0.22, cy - T * 0.22, T * 0.44, T * 0.44);
          ctx.beginPath();
          ctx.arc(cx, cy, lw * 1.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          polyPath(ctx, cx, cy, T * 0.24, 3, Math.PI / 2);
          ctx.stroke();
        }
      });
      break;
    }

    case 'mos-turing-labyrinth-loops': {
      const T = cell * 0.62;
      ctx.lineWidth = lw * 2.2;
      tileGrid(T, (x, y, r, c) => {
        const flip = hash2D(c, r, seedFloat) > 0.5;
        ctx.beginPath();
        if (flip) {
          ctx.arc(x, y, T * 0.5, 0, Math.PI * 0.5);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + T, y + T, T * 0.5, Math.PI, Math.PI * 1.5);
          ctx.stroke();
        } else {
          ctx.arc(x + T, y, T * 0.5, Math.PI * 0.5, Math.PI);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y + T, T * 0.5, Math.PI * 1.5, Math.PI * 2);
          ctx.stroke();
        }
      });
      break;
    }

    case 'mos-pinwheel-triangle-squares':
    case 'mos-half-circle-split-block': {
      const T = cell * 0.98;
      tileGrid(T, (x, y, r, c) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        if (styleId === 'mos-half-circle-split-block') {
          ctx.beginPath();
          ctx.arc(cx, cy, T * 0.34, Math.PI * 0.5, Math.PI * 1.5);
          ctx.fill();
          ctx.lineWidth = lw * 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, T * 0.34, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const rot = ((r + c) % 4) * (Math.PI * 0.5);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.moveTo(-T * 0.5, -T * 0.5);
          ctx.lineTo(0, 0);
          ctx.lineTo(-T * 0.5, T * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(0, -T * 0.5);
          ctx.lineTo(T * 0.5, -T * 0.5);
          ctx.lineTo(0, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      });
      break;
    }

    case 'mos-bullseye-concentric-rings':
    case 'mos-compass-ring-target':
    case 'mos-bullseye-pillar-tile': {
      const T = cell * 1.05;
      ctx.lineWidth = lw * 1.3;
      tileGrid(T, (x, y) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        ctx.beginPath();
        ctx.arc(cx, cy, T * 0.38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, T * 0.2, 0, Math.PI * 2);
        if (styleId === 'mos-bullseye-pillar-tile') ctx.fill();
        else ctx.stroke();
        if (styleId === 'mos-compass-ring-target') {
          polyPath(ctx, cx, cy, T * 0.12, 4, 0);
          ctx.fill();
        }
      });
      break;
    }

    case 'mos-mini-quatrefoil-blossoms':
    case 'mos-clover-four-frame':
    case 'mos-eight-petal-rosette': {
      const T = cell * 0.96;
      const petals = styleId === 'mos-eight-petal-rosette' ? 8 : 4;
      ctx.lineWidth = lw * 1.1;
      tileGrid(T, (x, y) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        for (let i = 0; i < petals; i++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((i * Math.PI * 2) / petals);
          ctx.beginPath();
          ctx.ellipse(T * 0.2, 0, T * 0.16, T * 0.08, 0, 0, Math.PI * 2);
          if (styleId === 'mos-eight-petal-rosette') ctx.fill();
          else ctx.stroke();
          ctx.restore();
        }
      }, styleId === 'mos-mini-quatrefoil-blossoms' ? 0.5 : 0);
      break;
    }

    case 'mos-organic-pebble-mosaic': {
      const T = cell * 0.58;
      tileGrid(T, (x, y, r, c) => {
        const cx = x + T * (0.3 + hash2D(c, r, seedFloat) * 0.4);
        const cy = y + T * (0.3 + hash2D(c + 5, r + 9, seedFloat) * 0.4);
        const rx = T * (0.28 + hash2D(c * 2, r, seedFloat) * 0.14);
        const ry = rx * 0.62;
        const rot = hash2D(c, r * 3, seedFloat) * Math.PI;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    // Remaining Moroccan & Square Motif Tiles cleanly mapped to crisp geometric motifs
    default: {
      const T = cell * 1.05;
      ctx.lineWidth = lw * 1.35;
      tileGrid(T, (x, y) => {
        const cx = x + T * 0.5;
        const cy = y + T * 0.5;
        if (styleId === 'mos-arch-corner-diamond' || styleId === 'mos-dome-crown-arch' || styleId === 'mos-lens-almond-horizon') {
          ctx.beginPath();
          ctx.arc(cx, y + T, T * 0.46, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, y + T, T * 0.28, Math.PI, Math.PI * 2);
          ctx.stroke();
        } else if (styleId === 'mos-berry-stem-columns') {
          ctx.beginPath();
          ctx.moveTo(cx, y);
          ctx.lineTo(cx, y + T);
          ctx.stroke();
          for (const sy of [0.25, 0.75]) {
            ctx.beginPath();
            ctx.arc(cx - T * 0.22, y + T * sy, T * 0.11, 0, Math.PI * 2);
            ctx.arc(cx + T * 0.22, y + T * sy, T * 0.11, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (styleId === 'mos-hourglass-bowtie-bars' || styleId === 'mos-faceted-diamond-crown') {
          ctx.beginPath();
          ctx.moveTo(x + T * 0.12, y + T * 0.12);
          ctx.lineTo(x + T * 0.88, y + T * 0.12);
          ctx.lineTo(cx, cy);
          ctx.lineTo(x + T * 0.88, y + T * 0.88);
          ctx.lineTo(x + T * 0.12, y + T * 0.88);
          ctx.lineTo(cx, cy);
          ctx.closePath();
          ctx.fill();
        } else if (styleId === 'mos-rounded-square-cross' || styleId === 'mos-double-hex-target' || styleId === 'mos-octagonal-ribbon-frame') {
          polyPath(ctx, cx, cy, T * 0.40, 8, Math.PI / 8);
          ctx.stroke();
          polyPath(ctx, cx, cy, T * 0.22, 8, Math.PI / 8);
          ctx.stroke();
        } else if (styleId === 'mos-striped-diamond-bowtie' || styleId === 'mos-striped-window-target' || styleId === 'mos-triangle-stripe-eye') {
          ctx.strokeRect(x + T * 0.12, y + T * 0.12, T * 0.76, T * 0.76);
          polyPath(ctx, cx, cy, T * 0.24, 4, 0);
          ctx.fill();
        } else if (styleId === 'mos-diagonal-double-x' || styleId === 'mos-diagonal-chevron-step-grid') {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + T, y + T);
          ctx.moveTo(x + T, y);
          ctx.lineTo(x, y + T);
          ctx.stroke();
          ctx.strokeRect(x + T * 0.25, y + T * 0.25, T * 0.5, T * 0.5);
        } else if (styleId === 'mos-hex-bracket-medallion' || styleId === 'mos-vertical-keyhole-frame') {
          ctx.strokeRect(x + T * 0.14, y + T * 0.14, T * 0.72, T * 0.72);
          polyPath(ctx, cx, cy, T * 0.22, 6, Math.PI / 6);
          ctx.fill();
        } else {
          // 'mos-botanical-spade-leaf'
          ctx.beginPath();
          ctx.moveTo(cx, y + T * 0.14);
          ctx.bezierCurveTo(x + T * 0.9, y + T * 0.35, x + T * 0.85, y + T * 0.78, cx, y + T * 0.78);
          ctx.bezierCurveTo(x + T * 0.15, y + T * 0.78, x + T * 0.1, y + T * 0.35, cx, y + T * 0.14);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx, y + T * 0.75);
          ctx.lineTo(cx, y + T * 0.92);
          ctx.stroke();
        }
      });
      break;
    }
  }

  ctx.restore();
}
