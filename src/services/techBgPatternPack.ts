// Seamless Hand-Drawn, Line, Memphis, Minimal & Geometric Tile Patterns (104 individual styles)
// Crisp resolution-independent Canvas2D vector renderers for 1080p, 4K & 8K with zero watermarks.

export type SignaturePatternStyleId =
  // Sheet 1 (10)
  | 'pat-vertical-pinstripes'
  | 'pat-vertical-chevron-zigzags'
  | 'pat-horizontal-pinstripes'
  | 'pat-horizontal-chevron-zigzags'
  | 'pat-diagonal-pinstripes'
  | 'pat-sketch-diagonal-scribble'
  | 'pat-sketch-hatch-tufts'
  | 'pat-diamond-crosshatch-grid'
  | 'pat-handdrawn-grass-tufts'
  | 'pat-organic-flowing-ribbons'
  // Sheet 2 (16)
  | 'pat-diagonal-sketch-dashes'
  | 'pat-fine-diamond-lattice'
  | 'pat-tilted-short-grain-dashes'
  | 'pat-dense-angled-broken-lines'
  | 'pat-horizontal-organic-dashes'
  | 'pat-vertical-organic-dashes'
  | 'pat-horizontal-sine-squiggles'
  | 'pat-diagonal-parallel-strokes'
  | 'pat-dense-stipple-confetti'
  | 'pat-sparse-stipple-dots'
  | 'pat-dense-mini-squiggles'
  | 'pat-micro-hex-mesh-screen'
  | 'pat-vertical-wiggle-worms'
  | 'pat-basketweave-striped-tiles'
  | 'pat-steep-rain-ticks'
  | 'pat-confetti-ticks-and-dots'
  // Sheet 3 (9)
  | 'pat-memphis-dense-arcs'
  | 'pat-memphis-loose-snakes'
  | 'pat-memphis-bold-worms'
  | 'pat-memphis-angle-brackets'
  | 'pat-memphis-confetti-sticks'
  | 'pat-memphis-plus-crosses'
  | 'pat-memphis-chunky-tangle'
  | 'pat-memphis-c-crescents'
  | 'pat-memphis-micro-worms'
  // Sheet 4 (21)
  | 'pat-handdrawn-vertical-lines'
  | 'pat-horizontal-tight-squiggles'
  | 'pat-wide-vertical-sketch-lines'
  | 'pat-sketch-fine-square-grid'
  | 'pat-bold-diamond-trellis'
  | 'pat-solid-starry-sky'
  | 'pat-organic-bean-leopard-spots'
  | 'pat-handdrawn-polka-speckles'
  | 'pat-tall-vertical-chevrons'
  | 'pat-outline-starry-sky'
  | 'pat-wide-vertical-sine-waves'
  | 'pat-clean-square-graph-grid'
  | 'pat-diagonal-lattice-clean'
  | 'pat-bold-irregular-grid'
  | 'pat-wavy-warped-net-mesh'
  | 'pat-wide-horizontal-zigwaves'
  | 'pat-bold-wide-diamond-lattice'
  | 'pat-oval-pebbles-with-shadow'
  | 'pat-outline-layered-blobs'
  | 'pat-chevron-ribbon-weave'
  | 'pat-scattered-black-polygons'
  // Sheet 5 (16)
  | 'pat-bold-honeycomb-cells'
  | 'pat-bold-diagonal-stripes'
  | 'pat-halfmoon-dome-spots'
  | 'pat-handdrawn-herringbone-knit'
  | 'pat-horizontal-arrow-chevrons'
  | 'pat-varied-ink-polka-dots'
  | 'pat-dandelion-umbel-sprays'
  | 'pat-diagonal-streams-and-dots'
  | 'pat-vertical-flame-wisps'
  | 'pat-double-exclamation-ticks'
  | 'pat-tilted-ink-raindrops'
  | 'pat-diamond-lozenge-tiles'
  | 'pat-striped-geometric-collage'
  | 'pat-bold-pill-confetti'
  | 'pat-handdrawn-cloud-scales'
  | 'pat-rustic-diagonal-windowpane'
  // Sheet 6 (20)
  | 'pat-geo-basketweave-line'
  | 'pat-geo-isometric-cubes'
  | 'pat-geo-overlapping-rings'
  | 'pat-geo-seigaiha-scales'
  | 'pat-geo-octagram-cross-star'
  | 'pat-geo-dumbbell-spool-grid'
  | 'pat-geo-dense-herringbone'
  | 'pat-geo-clean-hex-wireframe'
  | 'pat-geo-offset-hex-circles'
  | 'pat-geo-greek-key-meander'
  | 'pat-geo-hex-star-tumbling'
  | 'pat-geo-wavy-tile-distortion'
  | 'pat-geo-diagonal-brick-herring'
  | 'pat-geo-architectural-truss'
  | 'pat-geo-stepped-brick-weave'
  | 'pat-geo-zig-band-ribbons'
  | 'pat-geo-running-brick-bond'
  | 'pat-geo-offset-vertical-blocks'
  | 'pat-geo-vertical-chevron-columns'
  | 'pat-geo-interlocking-plus-maze'
  // Sheet 7 (12)
  | 'pat-matte-neutral-slate'
  | 'pat-tartan-triple-plaid-grid'
  | 'pat-textured-rough-windowpane'
  | 'pat-clean-fine-square-mesh'
  | 'pat-vertical-flowing-waves'
  | 'pat-voronoi-delaunay-facets'
  | 'pat-sketch-diagonal-shading'
  | 'pat-crisp-horizontal-chevrons'
  | 'pat-chaotic-pickup-sticks'
  | 'pat-horizontal-flowing-waves'
  | 'pat-warped-lens-diamond-mesh'
  | 'pat-op-art-twisted-checkerboard';

export interface PatternStyleMeta {
  id: SignaturePatternStyleId;
  name: string;
  description: string;
  creamDefault?: boolean;
  matteGrayDefault?: boolean;
}

export const SIGNATURE_PATTERN_METAS: PatternStyleMeta[] = [
  // Sheet 1
  { id: 'pat-vertical-pinstripes', name: 'Vertical Fine Pinstripes', description: 'Crisp uniform vertical parallel pinstripe lines' },
  { id: 'pat-vertical-chevron-zigzags', name: 'Vertical Chevron Zigzags', description: 'Bold vertical zigzag chevron line columns' },
  { id: 'pat-horizontal-pinstripes', name: 'Horizontal Fine Pinstripes', description: 'Crisp uniform horizontal parallel pinstripe lines' },
  { id: 'pat-horizontal-chevron-zigzags', name: 'Horizontal Chevron Zigzags', description: 'Bold horizontal zigzag chevron line rows' },
  { id: 'pat-diagonal-pinstripes', name: 'Diagonal Fine Pinstripes', description: 'Crisp 45-degree diagonal parallel pinstripe lines' },
  { id: 'pat-sketch-diagonal-scribble', name: 'Sketch Diagonal Scribble Hatch', description: 'Expressive hand-drawn back-and-forth diagonal pencil shading' },
  { id: 'pat-sketch-hatch-tufts', name: 'Scattered Hatch Stroke Clusters', description: 'Minimalist scattered groups of short diagonal sketch lines' },
  { id: 'pat-diamond-crosshatch-grid', name: 'Diamond Crosshatch Lattice', description: 'Clean 45-degree diagonal intersecting diamond line grid' },
  { id: 'pat-handdrawn-grass-tufts', name: 'Hand-Drawn Grass Tufts', description: 'Scattered organic ink illustration grass blade clusters' },
  { id: 'pat-organic-flowing-ribbons', name: 'Organic Flowing Wave Streams', description: 'Smooth hand-drawn undulating parallel contour streams' },

  // Sheet 2
  { id: 'pat-diagonal-sketch-dashes', name: 'Diagonal Sketch Dashes', description: 'Hand-drawn 45-degree broken dashed stroke matrix' },
  { id: 'pat-fine-diamond-lattice', name: 'Fine Wide Diamond Lattice', description: 'Delicate thin wide-spaced diagonal diamond grid' },
  { id: 'pat-tilted-short-grain-dashes', name: 'Tilted Micro Grain Dashes', description: 'Dense aligned diagonal short ink pebble ticks' },
  { id: 'pat-dense-angled-broken-lines', name: 'Dense Angled Broken Hatch', description: 'Tightly layered tilted segmented dash lines' },
  { id: 'pat-horizontal-organic-dashes', name: 'Horizontal Organic Ink Dashes', description: 'Irregular hand-drawn horizontal dashed brush lines' },
  { id: 'pat-vertical-organic-dashes', name: 'Vertical Organic Ink Dashes', description: 'Irregular hand-drawn vertical rain-stroke dashes' },
  { id: 'pat-horizontal-sine-squiggles', name: 'Horizontal Rippling Squiggles', description: 'Stacked hand-drawn wavy horizontal stream lines' },
  { id: 'pat-diagonal-parallel-strokes', name: 'Diagonal Hand-Drawn Strokes', description: 'Medium-weight diagonal broken parallel ink strokes' },
  { id: 'pat-dense-stipple-confetti', name: 'Dense Micro Stipple Grain', description: 'Tightly scattered fine ink pebble & confetti dots' },
  { id: 'pat-sparse-stipple-dots', name: 'Sparse Minimal Stipple Dots', description: 'Airy minimalist scattered micro ink stipple points' },
  { id: 'pat-dense-mini-squiggles', name: 'Dense Curly Mini Squiggles', description: 'Tightly packed hand-drawn C/U-shaped curly dashes' },
  { id: 'pat-micro-hex-mesh-screen', name: 'Micro Honeycomb Mesh Screen', description: 'Ultra-fine woven hexagonal dot-matrix screen texture' },
  { id: 'pat-vertical-wiggle-worms', name: 'Vertical Squiggle Noodle Lines', description: 'Vertical undulating squiggly hand-drawn ink lines' },
  { id: 'pat-basketweave-striped-tiles', name: 'Diagonal Striped Basketweave', description: 'Alternating angled woven blocks filled with parallel stripes' },
  { id: 'pat-steep-rain-ticks', name: 'Steep Falling Rain Ticks', description: 'Dense steep nearly-vertical falling short dash marks' },
  { id: 'pat-confetti-ticks-and-dots', name: 'Delicate Ticks & Speckle Mix', description: 'Light scattered fine needle ticks paired with micro dots' },

  // Sheet 3 (Memphis Cream & Charcoal)
  { id: 'pat-memphis-dense-arcs', name: 'Memphis Dense Curved Arcs', description: 'Dense organic curved macaroni arcs on warm cream paper', creamDefault: true },
  { id: 'pat-memphis-loose-snakes', name: 'Memphis Loose Wiggle Snakes', description: 'Playful medium-spaced wavy snake squiggles on cream', creamDefault: true },
  { id: 'pat-memphis-bold-worms', name: 'Memphis Bold Chunky Worms', description: 'Chunky round-cap twisted worm loops on warm cream', creamDefault: true },
  { id: 'pat-memphis-angle-brackets', name: 'Memphis Angle Bracket Confetti', description: 'Scattered geometric L and V angle corners on cream', creamDefault: true },
  { id: 'pat-memphis-confetti-sticks', name: 'Memphis Scattered Stick Dashes', description: 'Dense randomly angled straight ink sticks on warm cream', creamDefault: true },
  { id: 'pat-memphis-plus-crosses', name: 'Memphis Tilted Plus Crosses', description: 'Bold randomly rotated plus cross confetti on warm cream', creamDefault: true },
  { id: 'pat-memphis-chunky-tangle', name: 'Memphis Tight Chunky Noodles', description: 'Tightly packed thick rounded Memphis squiggle loops', creamDefault: true },
  { id: 'pat-memphis-c-crescents', name: 'Memphis Crescent Arc Scatter', description: 'Crisp bold C-shaped semi-circle confetti arcs on cream', creamDefault: true },
  { id: 'pat-memphis-micro-worms', name: 'Memphis Micro Worm Stipple', description: 'Ultra-dense fine black curved micro-worm texture on cream', creamDefault: true },

  // Sheet 4
  { id: 'pat-handdrawn-vertical-lines', name: 'Hand-Drawn Fine Vertical Lines', description: 'Organic slightly uneven vertical ink pinstripes' },
  { id: 'pat-horizontal-tight-squiggles', name: 'Horizontal Tight Zigzag Waves', description: 'Uneven closely stacked horizontal undulating waves' },
  { id: 'pat-wide-vertical-sketch-lines', name: 'Wide Vertical Sketch Lines', description: 'Spacious minimalist hand-drawn vertical ink lines' },
  { id: 'pat-sketch-fine-square-grid', name: 'Sketch Fine Square Graph Grid', description: 'Fine hand-drawn uneven orthogonal square grid' },
  { id: 'pat-bold-diamond-trellis', name: 'Bold Hand-Drawn Diamond Trellis', description: 'Medium-bold diagonal lattice with rustic line crossings' },
  { id: 'pat-solid-starry-sky', name: 'Solid Starry Night Scatter', description: 'Varied solid 5-point stars scattered with tiny sparkle dots' },
  { id: 'pat-organic-bean-leopard-spots', name: 'Organic Bean & Leopard Spots', description: 'Bold irregular kidney-bean and pebble Dalmatian spots' },
  { id: 'pat-handdrawn-polka-speckles', name: 'Hand-Drawn Polka Dot Scatter', description: 'Organic varied-size black ink polka dots & speckles' },
  { id: 'pat-tall-vertical-chevrons', name: 'Wide Tall Vertical Chevrons', description: 'Spacious clean tall vertical zigzag columns' },
  { id: 'pat-outline-starry-sky', name: 'Outlined Starry Sky Scatter', description: 'Clean outlined 5-point stars in layered sizes' },
  { id: 'pat-wide-vertical-sine-waves', name: 'Wide Vertical Sine Waves', description: 'Spacious gentle vertical undulating sinusoidal lines' },
  { id: 'pat-clean-square-graph-grid', name: 'Clean Square Graph Grid', description: 'Crisp uniform architectural square graph paper lines' },
  { id: 'pat-diagonal-lattice-clean', name: 'Clean Medium Diamond Lattice', description: 'Balanced medium-weight 45-degree diagonal square grid' },
  { id: 'pat-bold-irregular-grid', name: 'Bold Rustic Windowpane Grid', description: 'Heavy hand-drawn slightly irregular square windowpane lines' },
  { id: 'pat-wavy-warped-net-mesh', name: 'Wavy Warped Netting Mesh', description: 'Intersecting sinusoidal curved net lines with optical depth' },
  { id: 'pat-wide-horizontal-zigwaves', name: 'Wide Horizontal Wave Zigzags', description: 'Spacious smooth horizontal zig-wave contour lines' },
  { id: 'pat-bold-wide-diamond-lattice', name: 'Bold Wide Diamond Lattice', description: 'Heavy wide-spaced crisp 45-degree diamond trellis' },
  { id: 'pat-oval-pebbles-with-shadow', name: 'Oval Ink Pebbles with Shadow', description: 'Horizontal oval pebbles accented with subtle crescent shadow' },
  { id: 'pat-outline-layered-blobs', name: 'Outlined Layered Bean Rings', description: 'Double-ringed organic peanut and bean contour outlines' },
  { id: 'pat-chevron-ribbon-weave', name: 'Interlocking Chevron Ribbon Mesh', description: 'Layered geometric zigzag chevron ribbon tessellation' },
  { id: 'pat-scattered-black-polygons', name: 'Scattered Geometric Polygons', description: 'Solid black multi-scale hexagons and heptagons scatter' },

  // Sheet 5
  { id: 'pat-bold-honeycomb-cells', name: 'Bold Solid Honeycomb Tiles', description: 'Heavy solid black hexagons separated by crisp thin seams' },
  { id: 'pat-bold-diagonal-stripes', name: 'Bold Diagonal 45° Stripes', description: 'Bold crisp evenly spaced diagonal parallel stripes' },
  { id: 'pat-halfmoon-dome-spots', name: 'Half-Moon Dome Blobs', description: 'Staggered rows of hand-drawn solid half-circle dome spots' },
  { id: 'pat-handdrawn-herringbone-knit', name: 'Hand-Drawn Herringbone Knit', description: 'Vertical stitched chevron knit columns with ink character' },
  { id: 'pat-horizontal-arrow-chevrons', name: 'Alternating Arrow Chevrons', description: 'Rows of hand-drawn left and right chevron arrows' },
  { id: 'pat-varied-ink-polka-dots', name: 'Playful Varied Polka Dots', description: 'Hand-drawn bold and tiny organic round ink dots' },
  { id: 'pat-dandelion-umbel-sprays', name: 'Minimal Dandelion Umbel Motifs', description: 'Repeating botanical fan-umbel stem sprigs with dot tips' },
  { id: 'pat-diagonal-streams-and-dots', name: 'Diagonal Streams & Polka Dots', description: 'Flowing diagonal hand-drawn lines mixed with varied dots' },
  { id: 'pat-vertical-flame-wisps', name: 'Vertical Organic Bark Wisps', description: 'Vertical undulating brush-drawn organic flame/bark streaks' },
  { id: 'pat-double-exclamation-ticks', name: 'Double Brush Tick Pairs', description: 'Scattered twin vertical hand-drawn ink dashes' },
  { id: 'pat-tilted-ink-raindrops', name: 'Tilted Brush Raindrop Blobs', description: 'Bold slanted teardrop and oval ink brush strokes' },
  { id: 'pat-diamond-lozenge-tiles', name: 'Solid Diamond Lozenge Matrix', description: 'Staggered rows of crisp tilted solid black diamonds' },
  { id: 'pat-striped-geometric-collage', name: 'Striped Geometric Patchwork', description: 'Bold asymmetric collage of solid wedges and lined ribbons' },
  { id: 'pat-bold-pill-confetti', name: 'Bold Rounded Pill Confetti', description: 'Playful randomly rotated solid rounded capsule confetti' },
  { id: 'pat-handdrawn-cloud-scales', name: 'Hand-Drawn Scallop Cloud Waves', description: 'Overlapping layered hand-drawn scalloped cloud arcs' },
  { id: 'pat-rustic-diagonal-windowpane', name: 'Rustic Brush Diamond Lattice', description: 'Bold organic hand-brushed wide diagonal crosshatch' },

  // Sheet 6
  { id: 'pat-geo-basketweave-line', name: 'Geometric 3-Bar Basketweave', description: 'Classic fine orthogonal triple-bar basketweave linework' },
  { id: 'pat-geo-isometric-cubes', name: 'Isometric Cube Lattice', description: 'Precision thin isometric hexagonal Y-cube tessellation' },
  { id: 'pat-geo-overlapping-rings', name: 'Overlapping Quatrefoil Circles', description: 'Intersecting geometric circle flower-of-life ring grid' },
  { id: 'pat-geo-seigaiha-scales', name: 'Clean Scallop Fish Scales', description: 'Crisp single-line Japanese scalloped wave scale grid' },
  { id: 'pat-geo-octagram-cross-star', name: 'Octagram & Diamond Star Tile', description: 'Interlocking octagonal cross and star geometric tessellation' },
  { id: 'pat-geo-dumbbell-spool-grid', name: 'Interlocking Spool & Hourglass Grid', description: 'Repeating architectural dumbbell and hourglass line tile' },
  { id: 'pat-geo-dense-herringbone', name: 'Dense Stepped Herringbone Lines', description: 'Tight continuous diagonal chevron herringbone linework' },
  { id: 'pat-geo-clean-hex-wireframe', name: 'Clean Honeycomb Hexagon Grid', description: 'Precision thin uniform regular hexagon wireframe' },
  { id: 'pat-geo-offset-hex-circles', name: 'Linked Honeycomb Chain Grid', description: 'Hexagonal lattice joined by crisp vertical seam ticks' },
  { id: 'pat-geo-greek-key-meander', name: 'Stepped Greek Key Maze Grid', description: 'Interlocking orthogonal L-meander geometric line pattern' },
  { id: 'pat-geo-hex-star-tumbling', name: 'Faceted Hex Star Tumbling Grid', description: 'Subdivided isometric triangle-star cube tessellation' },
  { id: 'pat-geo-wavy-tile-distortion', name: 'Sinusoidal Wavy Tile Grid', description: 'Fine orthogonal grid gently warped in repeating waves' },
  { id: 'pat-geo-diagonal-brick-herring', name: 'Slanted Zigzag Brick Lattice', description: 'Stepped diagonal interlocking brick chevron lines' },
  { id: 'pat-geo-architectural-truss', name: 'Architectural Cross-Truss Lattice', description: 'Dense vertical and diagonal triangulated wireframe mesh' },
  { id: 'pat-geo-stepped-brick-weave', name: 'Parquet L-Brick Herringbone', description: 'Crisp interlocking L-shaped parquet brick tile lines' },
  { id: 'pat-geo-zig-band-ribbons', name: 'Stacked Zigzag Ribbon Bands', description: 'Layered angled parallelogram ribbon weave stripes' },
  { id: 'pat-geo-running-brick-bond', name: 'Running-Bond Brick Wall Lines', description: 'Clean staggered horizontal masonry brick line grid' },
  { id: 'pat-geo-offset-vertical-blocks', name: 'Vertical Offset Block Grid', description: 'Staggered vertical rectangular subway-tile line pattern' },
  { id: 'pat-geo-vertical-chevron-columns', name: 'Vertical Herringbone Columns', description: 'Crisp vertical parallel chevron bands with center seams' },
  { id: 'pat-geo-interlocking-plus-maze', name: 'Stepped Plus-Maze Tile Grid', description: 'Orthogonal stepped cross-meander architectural line grid' },

  // Sheet 7
  { id: 'pat-matte-neutral-slate', name: 'Minimalist Matte Slate Solid', description: 'Clean solid neutral architectural slate matte surface', matteGrayDefault: true },
  { id: 'pat-tartan-triple-plaid-grid', name: 'Triple-Line Tartan Plaid Grid', description: 'Overlapping groups of 3 vertical and horizontal plaid lines' },
  { id: 'pat-textured-rough-windowpane', name: 'Distressed Rough Waffle Grid', description: 'Bold textured fuzzy-edge square windowpane grid' },
  { id: 'pat-clean-fine-square-mesh', name: 'Precision Fine Square Mesh', description: 'Minimal crisp uniform thin square coordinate grid' },
  { id: 'pat-vertical-flowing-waves', name: 'Vertical Flowing Contour Waves', description: 'Graceful alternating vertical undulating wave lines' },
  { id: 'pat-voronoi-delaunay-facets', name: 'Delaunay Triangulated Polygon Net', description: 'Irregular crisp geometric triangular polygon wireframe' },
  { id: 'pat-sketch-diagonal-shading', name: 'Expressive Pencil Cross-Hatch', description: 'Dynamic loose diagonal graphite hatching strokes' },
  { id: 'pat-crisp-horizontal-chevrons', name: 'Crisp Horizontal Zigzag Chevrons', description: 'Clean sharp horizontal stacked zigzag chevrons' },
  { id: 'pat-chaotic-pickup-sticks', name: 'Chaotic Pick-Up Sticks Lines', description: 'Randomly intersecting crisp geometric straight lines' },
  { id: 'pat-horizontal-flowing-waves', name: 'Horizontal Flowing Contour Waves', description: 'Smooth parallel horizontal undulating wave lines' },
  { id: 'pat-warped-lens-diamond-mesh', name: 'Pinched Lens Diamond Mesh', description: 'Diagonal diamond lattice warped organically across center' },
  { id: 'pat-op-art-twisted-checkerboard', name: 'Op-Art Warped Ripple Checkerboard', description: 'Kinetic optical-illusion distorted square checkerboard' },
];

export const SIGNATURE_PATTERN_STYLE_IDS = new Set<string>(
  SIGNATURE_PATTERN_METAS.map((m) => m.id)
);

export const SIGNATURE_PATTERN_META_MAP = new Map<string, PatternStyleMeta>(
  SIGNATURE_PATTERN_METAS.map((m) => [m.id, m])
);

export function isSignaturePatternStyle(styleId?: string): styleId is SignaturePatternStyleId {
  return Boolean(styleId && SIGNATURE_PATTERN_STYLE_IDS.has(styleId));
}

export interface PatternScenePalette {
  base: [number, number, number];
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  highlight: [number, number, number];
  isLight: boolean;
}

export interface PatternSceneDrawState {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  minDim: number;
  scale: number;
  lineScale: number;
  geoScale: number;
  rng: () => number;
  palette: PatternScenePalette;
  density: number;
  glow: number;
  depth: number;
  warp: number;
  compMult: number;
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

function getInkColor(palette: PatternScenePalette): [number, number, number] {
  const lum = 0.2126 * palette.base[0] + 0.7152 * palette.base[1] + 0.0722 * palette.base[2];
  if (lum > 0.55) {
    // Light paper ground -> deep rich ink or dark palette tone
    const pLum = 0.2126 * palette.primary[0] + 0.7152 * palette.primary[1] + 0.0722 * palette.primary[2];
    return pLum < 0.25 ? palette.primary : [0.09, 0.095, 0.105];
  }
  // Dark ground -> crisp bright highlight / accent ink
  return palette.highlight;
}

function fillPaperGround(s: PatternSceneDrawState): void {
  if (s.transparent) return;
  s.ctx.save();
  s.ctx.globalCompositeOperation = 'source-over';
  s.ctx.fillStyle = rgbCss(s.palette.base, 1);
  s.ctx.fillRect(0, 0, s.w, s.h);
  s.ctx.restore();
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rot: number
): void {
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

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rot: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function renderSignaturePatternScene(
  s: PatternSceneDrawState,
  styleId: SignaturePatternStyleId
): void {
  const { ctx, w, h, minDim, lineScale, geoScale, palette, density, warp, seedFloat } = s;

  fillPaperGround(s);

  const inkRgb = getInkColor(palette);
  const inkCss = rgbCss(inkRgb, 0.96);
  const softInkCss = rgbCss(inkRgb, 0.72);
  const thinInkCss = rgbCss(inkRgb, 0.85);
  const bgCss = s.transparent ? 'rgba(0,0,0,0)' : rgbCss(palette.base, 1);

  const densityScale = clamp(1.28 - density * 0.48, 0.58, 1.55);
  const cell = Math.max(12, minDim * 0.068 * geoScale * densityScale);
  const baseLw = Math.max(0.8, (minDim / 900) * 1.65 * lineScale);
  const jitterAmt = warp * 0.25;

  ctx.save();
  ctx.strokeStyle = inkCss;
  ctx.fillStyle = inkCss;
  ctx.lineWidth = baseLw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (styleId) {
    // ------------------------------------------------------------------------
    // SHEET 1
    // ------------------------------------------------------------------------
    case 'pat-vertical-pinstripes': {
      const step = Math.max(4, cell * 0.32);
      ctx.lineWidth = Math.max(0.8, baseLw * 0.9);
      ctx.beginPath();
      for (let x = step * 0.5; x <= w + step; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      ctx.stroke();
      break;
    }

    case 'pat-vertical-chevron-zigzags': {
      const colStep = Math.max(10, cell * 0.58);
      const zigH = Math.max(8, cell * 0.42);
      const amp = colStep * 0.42;
      ctx.lineWidth = baseLw * 1.45;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      for (let x = -colStep; x <= w + colStep * 2; x += colStep) {
        let dir = 1;
        ctx.moveTo(x, -zigH);
        for (let y = 0; y <= h + zigH * 2; y += zigH) {
          ctx.lineTo(x + dir * amp, y);
          dir *= -1;
        }
      }
      ctx.stroke();
      break;
    }

    case 'pat-horizontal-pinstripes': {
      const step = Math.max(4, cell * 0.32);
      ctx.lineWidth = Math.max(0.8, baseLw * 0.9);
      ctx.beginPath();
      for (let y = step * 0.5; y <= h + step; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      break;
    }

    case 'pat-horizontal-chevron-zigzags': {
      const rowStep = Math.max(10, cell * 0.58);
      const zigW = Math.max(8, cell * 0.42);
      const amp = rowStep * 0.42;
      ctx.lineWidth = baseLw * 1.45;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      for (let y = -rowStep; y <= h + rowStep * 2; y += rowStep) {
        let dir = 1;
        ctx.moveTo(-zigW, y);
        for (let x = 0; x <= w + zigW * 2; x += zigW) {
          ctx.lineTo(x, y + dir * amp);
          dir *= -1;
        }
      }
      ctx.stroke();
      break;
    }

    case 'pat-diagonal-pinstripes': {
      const step = Math.max(5, cell * 0.36);
      const span = w + h;
      ctx.lineWidth = Math.max(0.8, baseLw * 0.92);
      ctx.beginPath();
      for (let d = -h; d <= span; d += step) {
        ctx.moveTo(d, 0);
        ctx.lineTo(d + h, h);
      }
      ctx.stroke();
      break;
    }

    case 'pat-sketch-diagonal-scribble':
    case 'pat-sketch-diagonal-shading': {
      const dense = styleId === 'pat-sketch-diagonal-shading';
      const step = Math.max(5, cell * (dense ? 0.36 : 0.44));
      ctx.lineWidth = Math.max(0.8, baseLw * (dense ? 1.05 : 1.12));
      const bandCols = Math.ceil(w / (cell * 2.2)) + 2;
      const bandRows = Math.ceil(h / (cell * 2.2)) + 2;
      for (let r = -1; r < bandRows; r++) {
        for (let c = -1; c < bandCols; c++) {
          const bx = c * cell * 2.2;
          const by = r * cell * 2.2;
          const count = dense ? 9 : 7;
          ctx.beginPath();
          for (let k = 0; k < count; k++) {
            const j1 = (hash2D(c * 13 + k, r * 17, seedFloat) - 0.5) * cell * 0.36;
            const j2 = (hash2D(c * 29, r * 31 + k, seedFloat + 3) - 0.5) * cell * 0.36;
            const x0 = bx + k * step * 0.65 + j1;
            const y0 = by + cell * 2.3 + j2;
            const x1 = x0 + cell * 2.1 + j2 * 0.6;
            const y1 = by - cell * 0.2 + j1 * 0.6;
            ctx.moveTo(x0, y0);
            ctx.quadraticCurveTo((x0 + x1) * 0.5 + j1 * 0.4, (y0 + y1) * 0.5 - j2 * 0.4, x1, y1);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-sketch-hatch-tufts': {
      const step = cell * 1.45;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.85);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.25 + hash2D(c, r, seedFloat) * 0.55) * step;
          const cy = (r + 0.25 + hash2D(c + 7, r + 3, seedFloat) * 0.55) * step;
          const lines = 3 + Math.floor(hash2D(c * 3, r * 5, seedFloat) * 3);
          const ang = 0.68 + (hash2D(c, r * 2, seedFloat + 1) - 0.5) * 0.5;
          const dx = Math.cos(ang);
          const dy = Math.sin(ang);
          const nx = -dy;
          const ny = dx;
          ctx.beginPath();
          for (let i = 0; i < lines; i++) {
            const off = (i - (lines - 1) * 0.5) * (baseLw * 2.6);
            const len = cell * (0.28 + hash2D(c + i, r + i, seedFloat) * 0.34);
            ctx.moveTo(cx + nx * off - dx * len * 0.5, cy + ny * off - dy * len * 0.5);
            ctx.lineTo(cx + nx * off + dx * len * 0.5, cy + ny * off + dy * len * 0.5);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-diamond-crosshatch-grid':
    case 'pat-fine-diamond-lattice':
    case 'pat-diagonal-lattice-clean':
    case 'pat-bold-diamond-trellis':
    case 'pat-bold-wide-diamond-lattice':
    case 'pat-rustic-diagonal-windowpane': {
      const mult =
        styleId === 'pat-fine-diamond-lattice'
          ? 0.92
          : styleId === 'pat-bold-wide-diamond-lattice' || styleId === 'pat-rustic-diagonal-windowpane'
            ? 1.45
            : 0.72;
      const step = Math.max(10, cell * mult);
      ctx.lineWidth =
        styleId === 'pat-fine-diamond-lattice'
          ? Math.max(0.65, baseLw * 0.75)
          : styleId === 'pat-bold-wide-diamond-lattice' || styleId === 'pat-rustic-diagonal-windowpane'
            ? baseLw * 2.0
            : styleId === 'pat-bold-diamond-trellis'
              ? baseLw * 1.4
              : baseLw;
      const rustic = styleId === 'pat-bold-diamond-trellis' || styleId === 'pat-rustic-diagonal-windowpane';
      const maxSpan = w + h + step * 2;
      for (let d = -h - step; d <= maxSpan; d += step) {
        ctx.beginPath();
        if (!rustic && jitterAmt < 0.02) {
          ctx.moveTo(d, 0);
          ctx.lineTo(d + h, h);
        } else {
          const segs = 12;
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            const jx = (hash2D(d, i, seedFloat) - 0.5) * baseLw * (rustic ? 2.2 : 4 * jitterAmt);
            const x = d + h * t + jx;
            const y = h * t;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();

        ctx.beginPath();
        if (!rustic && jitterAmt < 0.02) {
          ctx.moveTo(d, h);
          ctx.lineTo(d + h, 0);
        } else {
          const segs = 12;
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            const jx = (hash2D(d + 9, i, seedFloat + 2) - 0.5) * baseLw * (rustic ? 2.2 : 4 * jitterAmt);
            const x = d + h * t + jx;
            const y = h * (1 - t);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-handdrawn-grass-tufts': {
      const step = cell * 1.55;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.85, baseLw * 0.95);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.15 + hash2D(c, r, seedFloat) * 0.7) * step;
          const cy = (r + 0.25 + hash2D(c + 5, r + 11, seedFloat) * 0.65) * step;
          const blades = 5 + Math.floor(hash2D(c * 2, r * 7, seedFloat) * 4);
          const spread = cell * 0.62;
          ctx.beginPath();
          for (let b = 0; b < blades; b++) {
            const frac = (b / Math.max(1, blades - 1)) - 0.5;
            const bx = cx + frac * spread * 0.55;
            const tipX = cx + frac * spread + (hash2D(c + b, r, seedFloat) - 0.5) * cell * 0.15;
            const tipY = cy - cell * (0.28 + (1 - Math.abs(frac)) * 0.22 + hash2D(c, r + b, seedFloat) * 0.16);
            ctx.moveTo(bx, cy);
            ctx.quadraticCurveTo(bx + frac * spread * 0.15, (cy + tipY) * 0.52, tipX, tipY);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-organic-flowing-ribbons': {
      const step = cell * 0.72;
      ctx.lineWidth = Math.max(0.85, baseLw * 0.95);
      const count = Math.ceil((w + h) / step) + 4;
      for (let i = -3; i < count; i++) {
        const yOff = i * step;
        ctx.beginPath();
        const pts = 28;
        for (let k = 0; k <= pts; k++) {
          const t = k / pts;
          const x = t * w;
          const wave = Math.sin(t * Math.PI * 3.2 + i * 0.72 + seedFloat) * cell * 0.52 +
            Math.cos(t * Math.PI * 1.4 - i * 0.4) * cell * 0.34;
          const y = h - t * h * 0.78 + yOff - h * 0.35 + wave;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }

    // ------------------------------------------------------------------------
    // SHEET 2
    // ------------------------------------------------------------------------
    case 'pat-diagonal-sketch-dashes':
    case 'pat-diagonal-parallel-strokes': {
      const dense = styleId === 'pat-diagonal-parallel-strokes';
      const step = cell * (dense ? 0.38 : 0.62);
      ctx.lineWidth = baseLw * (dense ? 1.35 : 1.25);
      const diagSpan = w + h + step * 4;
      for (let d = -h; d <= diagSpan; d += step) {
        let sPos = (hash2D(d, 1, seedFloat) * 0.6) * step;
        const total = Math.hypot(w, h) * 1.1;
        while (sPos < total) {
          const dashLen = cell * ((dense ? 0.45 : 0.32) + hash2D(d, sPos, seedFloat) * (dense ? 0.95 : 0.55));
          const gapLen = cell * ((dense ? 0.14 : 0.24) + hash2D(d + 3, sPos, seedFloat) * 0.28);
          const x0 = d + sPos * 0.707;
          const y0 = h - sPos * 0.707;
          const x1 = d + (sPos + dashLen) * 0.707;
          const y1 = h - (sPos + dashLen) * 0.707;
          if (x1 >= -20 && x0 <= w + 20 && y0 >= -20 && y1 <= h + 20) {
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }
          sPos += dashLen + gapLen;
        }
      }
      break;
    }

    case 'pat-tilted-short-grain-dashes':
    case 'pat-steep-rain-ticks': {
      const steep = styleId === 'pat-steep-rain-ticks';
      const colStep = cell * (steep ? 0.32 : 0.34);
      const rowStep = cell * (steep ? 0.40 : 0.32);
      const cols = Math.ceil(w / colStep) + 2;
      const rows = Math.ceil(h / rowStep) + 2;
      ctx.lineWidth = baseLw * (steep ? 1.3 : 1.25);
      const ang = steep ? 1.38 : 0.95;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const x = (c + (r % 2) * 0.45 + (hash2D(c, r, seedFloat) - 0.5) * 0.35) * colStep;
          const y = (r + (hash2D(c + 5, r + 9, seedFloat) - 0.5) * 0.35) * rowStep;
          const len = cell * (0.14 + hash2D(c * 2, r * 3, seedFloat) * 0.11);
          const a = ang + (hash2D(c, r * 4, seedFloat) - 0.5) * 0.16;
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(a) * len * 0.5, y - Math.sin(a) * len * 0.5);
          ctx.lineTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-dense-angled-broken-lines': {
      const rowStep = cell * 0.24;
      const rows = Math.ceil((h + w * 0.5) / rowStep) + 4;
      ctx.lineWidth = baseLw * 1.1;
      for (let r = -2; r < rows; r++) {
        const baseY = r * rowStep - w * 0.18;
        let x = -cell + hash2D(r, 1, seedFloat) * cell * 0.4;
        while (x < w + cell) {
          const len = cell * (0.28 + hash2D(r, x, seedFloat) * 0.48);
          const gap = cell * (0.08 + hash2D(r + 7, x, seedFloat) * 0.16);
          const y0 = baseY + x * 0.28;
          const y1 = baseY + (x + len) * 0.28;
          ctx.beginPath();
          ctx.moveTo(x, y0);
          ctx.lineTo(x + len, y1);
          ctx.stroke();
          x += len + gap;
        }
      }
      break;
    }

    case 'pat-horizontal-organic-dashes': {
      const rowStep = cell * 0.34;
      const rows = Math.ceil(h / rowStep) + 2;
      ctx.lineWidth = baseLw * 1.25;
      for (let r = 0; r <= rows; r++) {
        const y = r * rowStep;
        let x = -cell * 0.3 + hash2D(r, 3, seedFloat) * cell * 0.4;
        while (x < w + cell) {
          const len = cell * (0.24 + hash2D(r, x, seedFloat) * 0.68);
          const gap = cell * (0.14 + hash2D(r + 2, x, seedFloat) * 0.26);
          const jy = (hash2D(r + 9, x, seedFloat) - 0.5) * rowStep * 0.34;
          ctx.beginPath();
          ctx.moveTo(x, y + jy);
          ctx.quadraticCurveTo(x + len * 0.5, y + jy + (hash2D(x, r, seedFloat) - 0.5) * 3, x + len, y + jy);
          ctx.stroke();
          x += len + gap;
        }
      }
      break;
    }

    case 'pat-vertical-organic-dashes': {
      const colStep = cell * 0.36;
      const cols = Math.ceil(w / colStep) + 2;
      ctx.lineWidth = baseLw * 1.3;
      for (let c = 0; c <= cols; c++) {
        const x = c * colStep;
        let y = -cell * 0.3 + hash2D(c, 5, seedFloat) * cell * 0.5;
        while (y < h + cell) {
          const len = cell * (0.20 + hash2D(c, y, seedFloat) * 0.65);
          const gap = cell * (0.16 + hash2D(c + 4, y, seedFloat) * 0.32);
          const jx = (hash2D(c + 11, y, seedFloat) - 0.5) * colStep * 0.32;
          ctx.beginPath();
          ctx.moveTo(x + jx, y);
          ctx.lineTo(x + jx, y + len);
          ctx.stroke();
          y += len + gap;
        }
      }
      break;
    }

    case 'pat-horizontal-sine-squiggles':
    case 'pat-horizontal-tight-squiggles':
    case 'pat-wide-horizontal-zigwaves':
    case 'pat-horizontal-flowing-waves': {
      const isTight = styleId === 'pat-horizontal-tight-squiggles';
      const isWide = styleId === 'pat-wide-horizontal-zigwaves' || styleId === 'pat-horizontal-flowing-waves';
      const rowStep = cell * (isTight ? 0.34 : isWide ? 0.72 : 0.42);
      const waveLen = cell * (isWide ? 1.55 : isTight ? 0.95 : 1.05);
      const amp = rowStep * (styleId === 'pat-horizontal-flowing-waves' ? 0.34 : 0.38);
      ctx.lineWidth = Math.max(0.85, baseLw * (styleId === 'pat-horizontal-sine-squiggles' ? 1.25 : 1.0));
      const rows = Math.ceil(h / rowStep) + 2;
      for (let r = -1; r <= rows; r++) {
        const baseY = r * rowStep;
        const phase = (r % 2) * 0.4 + (isTight ? hash2D(r, 1, seedFloat) * 1.2 : 0);
        ctx.beginPath();
        const segs = Math.ceil(w / (waveLen * 0.2)) + 2;
        for (let k = 0; k <= segs; k++) {
          const x = (k / segs) * w;
          const y = baseY + Math.sin((x / waveLen) * Math.PI * 2 + phase) * amp;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-dense-stipple-confetti':
    case 'pat-sparse-stipple-dots': {
      const dense = styleId === 'pat-dense-stipple-confetti';
      const step = cell * (dense ? 0.25 : 0.45);
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const jx = (hash2D(c, r, seedFloat) - 0.5) * step * 0.85;
          const jy = (hash2D(c + 7, r + 3, seedFloat) - 0.5) * step * 0.85;
          const rad = Math.max(0.9, baseLw * (dense ? 0.9 : 0.72) * (0.65 + hash2D(c * 3, r, seedFloat) * 0.7));
          ctx.beginPath();
          ctx.arc(c * step + jx, r * step + jy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-dense-mini-squiggles':
    case 'pat-memphis-c-crescents': {
      const isMemph = styleId === 'pat-memphis-c-crescents';
      const step = cell * (isMemph ? 0.65 : 0.44);
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = baseLw * (isMemph ? 1.95 : 1.3);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.5 + (hash2D(c, r, seedFloat) - 0.5) * 0.42) * step;
          const cy = (r + 0.5 + (hash2D(c + 11, r, seedFloat) - 0.5) * 0.42) * step;
          const rad = step * (isMemph ? 0.26 : 0.24);
          const rot = hash2D(c * 5, r * 7, seedFloat) * Math.PI * 2;
          const span = Math.PI * (0.95 + hash2D(c, r * 3, seedFloat) * 0.35);
          ctx.beginPath();
          ctx.arc(cx, cy, rad, rot, rot + span);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-micro-hex-mesh-screen': {
      const rad = Math.max(2.6, cell * 0.14);
      const dx = rad * Math.sqrt(3);
      const dy = rad * 1.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;
      ctx.lineWidth = Math.max(0.65, baseLw * 0.65);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
          const cy = r * dy;
          drawPolygonPath(ctx, cx, cy, rad, 6, Math.PI / 6);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-vertical-wiggle-worms': {
      const colStep = cell * 0.42;
      const cols = Math.ceil(w / colStep) + 2;
      ctx.lineWidth = baseLw * 1.35;
      for (let c = 0; c <= cols; c++) {
        const bx = c * colStep;
        let y = -cell * 0.3 + hash2D(c, 2, seedFloat) * cell * 0.3;
        while (y < h + cell) {
          const segLen = cell * (0.38 + hash2D(c, y, seedFloat) * 0.46);
          const gap = cell * (0.14 + hash2D(c + 8, y, seedFloat) * 0.24);
          const amp = colStep * 0.26;
          const dir = hash2D(c * 3, y, seedFloat) < 0.5 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(bx, y);
          ctx.bezierCurveTo(
            bx + dir * amp,
            y + segLen * 0.33,
            bx - dir * amp,
            y + segLen * 0.66,
            bx + dir * amp * 0.3,
            y + segLen
          );
          ctx.stroke();
          y += segLen + gap;
        }
      }
      break;
    }

    case 'pat-basketweave-striped-tiles': {
      const tile = cell * 1.1;
      const diagW = Math.ceil((w + h) / tile) + 4;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(-Math.PI / 4);
      ctx.lineWidth = Math.max(0.85, baseLw * 1.05);
      const half = diagW * tile * 0.5;
      const nCols = Math.ceil((w + h) / tile) + 4;
      for (let r = -nCols; r <= nCols; r++) {
        for (let c = -nCols; c <= nCols; c++) {
          const x = c * tile;
          const y = r * tile;
          if (Math.abs(x) > half && Math.abs(y) > half) continue;
          const horiz = (r + c) % 2 === 0;
          const bars = 4;
          const pad = tile * 0.08;
          ctx.beginPath();
          for (let b = 0; b < bars; b++) {
            const frac = (b + 0.5) / bars;
            if (horiz) {
              ctx.moveTo(x + pad, y + frac * tile);
              ctx.lineTo(x + tile - pad, y + frac * tile);
            } else {
              ctx.moveTo(x + frac * tile, y + pad);
              ctx.lineTo(x + frac * tile, y + tile - pad);
            }
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      break;
    }

    case 'pat-confetti-ticks-and-dots': {
      const step = cell * 0.52;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.7, baseLw * 0.75);
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const cx = (c + hash2D(c, r, seedFloat)) * step;
          const cy = (r + hash2D(c + 4, r + 6, seedFloat)) * step;
          if (hash2D(c * 7, r * 3, seedFloat) < 0.45) {
            const ang = hash2D(c, r * 9, seedFloat) * Math.PI * 2;
            const len = cell * (0.14 + hash2D(c + 2, r, seedFloat) * 0.14);
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(ang) * len * 0.5, cy - Math.sin(ang) * len * 0.5);
            ctx.lineTo(cx + Math.cos(ang) * len * 0.5, cy + Math.sin(ang) * len * 0.5);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(0.75, baseLw * 0.65), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    // ------------------------------------------------------------------------
    // SHEET 3 — Memphis Patterns
    // ------------------------------------------------------------------------
    case 'pat-memphis-dense-arcs':
    case 'pat-memphis-loose-snakes':
    case 'pat-memphis-bold-worms':
    case 'pat-memphis-chunky-tangle':
    case 'pat-memphis-micro-worms': {
      const cfg =
        styleId === 'pat-memphis-dense-arcs'
          ? { step: 0.44, lw: 1.5, amp: 0.22, wave: 1 }
          : styleId === 'pat-memphis-loose-snakes'
            ? { step: 0.85, lw: 1.85, amp: 0.36, wave: 2 }
            : styleId === 'pat-memphis-bold-worms'
              ? { step: 0.72, lw: 2.35, amp: 0.32, wave: 1.5 }
              : styleId === 'pat-memphis-chunky-tangle'
                ? { step: 0.56, lw: 2.4, amp: 0.28, wave: 1.2 }
                : { step: 0.28, lw: 1.1, amp: 0.22, wave: 1.2 };

      const step = cell * cfg.step;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(1.0, baseLw * cfg.lw);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.5 + (hash2D(c, r, seedFloat) - 0.5) * 0.45) * step;
          const cy = (r + 0.5 + (hash2D(c + 3, r + 5, seedFloat) - 0.5) * 0.45) * step;
          const rot = hash2D(c * 7, r * 11, seedFloat) * Math.PI * 2;
          const len = step * (0.65 + hash2D(c, r * 3, seedFloat) * 0.45);
          const a = step * cfg.amp;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.moveTo(-len * 0.5, 0);
          if (cfg.wave >= 1.8) {
            ctx.bezierCurveTo(-len * 0.25, -a, 0, a, len * 0.2, -a * 0.7);
            ctx.quadraticCurveTo(len * 0.38, a * 0.9, len * 0.5, 0);
          } else {
            ctx.bezierCurveTo(-len * 0.16, -a, len * 0.16, a, len * 0.5, 0);
          }
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'pat-memphis-angle-brackets': {
      const step = cell * 0.62;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = baseLw * 1.65;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.5 + (hash2D(c, r, seedFloat) - 0.5) * 0.45) * step;
          const cy = (r + 0.5 + (hash2D(c + 5, r + 9, seedFloat) - 0.5) * 0.45) * step;
          const rot = hash2D(c * 3, r * 7, seedFloat) * Math.PI * 2;
          const arm = step * 0.22;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.moveTo(-arm, -arm * 0.5);
          ctx.lineTo(0, arm * 0.5);
          ctx.lineTo(arm, -arm * 0.5);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'pat-memphis-confetti-sticks':
    case 'pat-bold-pill-confetti': {
      const pill = styleId === 'pat-bold-pill-confetti';
      const step = cell * (pill ? 0.66 : 0.48);
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = baseLw * (pill ? 3.2 : 1.5);
      ctx.lineCap = pill ? 'round' : 'butt';
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.5 + (hash2D(c, r, seedFloat) - 0.5) * 0.5) * step;
          const cy = (r + 0.5 + (hash2D(c + 9, r + 2, seedFloat) - 0.5) * 0.5) * step;
          const ang = hash2D(c * 13, r * 5, seedFloat) * Math.PI;
          const len = step * (pill ? 0.34 : 0.44);
          ctx.beginPath();
          ctx.moveTo(cx - Math.cos(ang) * len * 0.5, cy - Math.sin(ang) * len * 0.5);
          ctx.lineTo(cx + Math.cos(ang) * len * 0.5, cy + Math.sin(ang) * len * 0.5);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-memphis-plus-crosses': {
      const step = cell * 0.72;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = baseLw * 1.75;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.5 + (hash2D(c, r, seedFloat) - 0.5) * 0.32) * step;
          const cy = (r + 0.5 + (hash2D(c + 3, r + 8, seedFloat) - 0.5) * 0.32) * step;
          const rot = hash2D(c * 7, r * 3, seedFloat) * Math.PI * 0.5;
          const arm = step * 0.21;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.moveTo(-arm, 0);
          ctx.lineTo(arm, 0);
          ctx.moveTo(0, -arm);
          ctx.lineTo(0, arm);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    // ------------------------------------------------------------------------
    // SHEET 4
    // ------------------------------------------------------------------------
    case 'pat-handdrawn-vertical-lines':
    case 'pat-wide-vertical-sketch-lines': {
      const wide = styleId === 'pat-wide-vertical-sketch-lines';
      const step = cell * (wide ? 0.62 : 0.34);
      ctx.lineWidth = Math.max(0.8, baseLw * 0.92);
      for (let x = step * 0.5; x <= w + step; x += step) {
        ctx.beginPath();
        const segs = 16;
        for (let k = 0; k <= segs; k++) {
          const y = (k / segs) * h;
          const jx = (hash2D(x, k, seedFloat) - 0.5) * baseLw * 1.4;
          if (k === 0) ctx.moveTo(x + jx, y);
          else ctx.lineTo(x + jx, y);
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-sketch-fine-square-grid':
    case 'pat-clean-square-graph-grid':
    case 'pat-bold-irregular-grid':
    case 'pat-clean-fine-square-mesh': {
      const mult =
        styleId === 'pat-sketch-fine-square-grid'
          ? 0.42
          : styleId === 'pat-bold-irregular-grid'
            ? 0.85
            : 0.58;
      const step = Math.max(8, cell * mult);
      const isRustic = styleId === 'pat-sketch-fine-square-grid' || styleId === 'pat-bold-irregular-grid';
      ctx.lineWidth =
        styleId === 'pat-bold-irregular-grid'
          ? baseLw * 1.75
          : styleId === 'pat-sketch-fine-square-grid' || styleId === 'pat-clean-fine-square-mesh'
            ? Math.max(0.75, baseLw * 0.82)
            : baseLw;
      for (let x = 0; x <= w + step; x += step) {
        ctx.beginPath();
        if (!isRustic) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        } else {
          for (let k = 0; k <= 14; k++) {
            const j = (hash2D(x, k, seedFloat) - 0.5) * baseLw * 1.8;
            const y = (k / 14) * h;
            if (k === 0) ctx.moveTo(x + j, y);
            else ctx.lineTo(x + j, y);
          }
        }
        ctx.stroke();
      }
      for (let y = 0; y <= h + step; y += step) {
        ctx.beginPath();
        if (!isRustic) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        } else {
          for (let k = 0; k <= 14; k++) {
            const j = (hash2D(k, y, seedFloat + 2) - 0.5) * baseLw * 1.8;
            const x = (k / 14) * w;
            if (k === 0) ctx.moveTo(x, y + j);
            else ctx.lineTo(x, y + j);
          }
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-solid-starry-sky':
    case 'pat-outline-starry-sky': {
      const outline = styleId === 'pat-outline-starry-sky';
      const step = cell * 0.98;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.85, baseLw * 0.88);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.15 + hash2D(c, r, seedFloat) * 0.7) * step;
          const cy = (r + 0.15 + hash2D(c + 4, r + 9, seedFloat) * 0.7) * step;
          const rad = step * (0.14 + hash2D(c * 3, r * 5, seedFloat) * 0.26);
          const rot = hash2D(c * 7, r, seedFloat) * Math.PI * 2;
          drawFivePointStar(ctx, cx, cy, rad, rad * 0.42, rot);
          if (outline) ctx.stroke();
          else ctx.fill();

          if (!outline && hash2D(c + 12, r + 15, seedFloat) > 0.35) {
            ctx.beginPath();
            ctx.arc(cx + step * 0.35, cy - step * 0.25, Math.max(1.2, baseLw * 0.9), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'pat-organic-bean-leopard-spots':
    case 'pat-outline-layered-blobs': {
      const outline = styleId === 'pat-outline-layered-blobs';
      const step = cell * (outline ? 1.18 : 0.88);
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.8, baseLw * 0.85);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.2 + hash2D(c, r, seedFloat) * 0.65) * step;
          const cy = (r + 0.2 + hash2D(c + 6, r + 13, seedFloat) * 0.65) * step;
          const rot = hash2D(c * 3, r * 9, seedFloat) * Math.PI * 2;
          const rx = step * (0.20 + hash2D(c * 5, r, seedFloat) * 0.14);
          const ry = rx * (0.58 + hash2D(c, r * 4, seedFloat) * 0.26);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          const traceBean = (sx: number, sy: number) => {
            ctx.beginPath();
            ctx.moveTo(-sx, 0);
            ctx.bezierCurveTo(-sx, -sy * 1.15, sx, -sy * 1.15, sx, 0);
            ctx.bezierCurveTo(sx, sy * 0.95, sx * 0.25, sy * 0.35, 0, sy * 0.45);
            ctx.bezierCurveTo(-sx * 0.25, sy * 0.35, -sx, sy * 0.95, -sx, 0);
            ctx.closePath();
          };
          if (outline) {
            ctx.strokeStyle = thinInkCss;
            traceBean(rx, ry);
            ctx.stroke();
            ctx.translate(rx * 0.14, ry * 0.16);
            ctx.strokeStyle = softInkCss;
            traceBean(rx * 0.72, ry * 0.68);
            ctx.stroke();
          } else {
            traceBean(rx, ry);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      break;
    }

    case 'pat-handdrawn-polka-speckles':
    case 'pat-varied-ink-polka-dots': {
      const varied = styleId === 'pat-varied-ink-polka-dots';
      const step = cell * (varied ? 0.72 : 0.56);
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const cx = (c + 0.18 + hash2D(c, r, seedFloat) * 0.68) * step;
          const cy = (r + 0.18 + hash2D(c + 5, r + 11, seedFloat) * 0.68) * step;
          const sizePick = hash2D(c * 9, r * 3, seedFloat);
          const rad = varied
            ? step * (sizePick > 0.72 ? 0.22 : sizePick > 0.35 ? 0.12 : 0.06)
            : step * (0.06 + sizePick * 0.09);
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(1.2, rad), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-tall-vertical-chevrons':
    case 'pat-wide-vertical-sine-waves':
    case 'pat-vertical-flowing-waves': {
      const isZig = styleId === 'pat-tall-vertical-chevrons';
      const colStep = cell * (isZig ? 0.88 : styleId === 'pat-vertical-flowing-waves' ? 0.72 : 0.76);
      const waveH = cell * (isZig ? 1.55 : 1.75);
      const amp = colStep * (isZig ? 0.32 : 0.26);
      ctx.lineWidth = Math.max(0.85, baseLw * 0.95);
      for (let x = -colStep; x <= w + colStep * 2; x += colStep) {
        const colIdx = Math.round(x / colStep);
        const phase = styleId === 'pat-vertical-flowing-waves' ? (colIdx % 2) * Math.PI * 0.35 : 0;
        ctx.beginPath();
        if (isZig) {
          let dir = 1;
          ctx.moveTo(x, -waveH);
          for (let y = 0; y <= h + waveH * 2; y += waveH * 0.5) {
            ctx.lineTo(x + dir * amp, y);
            dir *= -1;
          }
        } else {
          const segs = Math.ceil(h / (waveH * 0.18)) + 2;
          for (let k = 0; k <= segs; k++) {
            const y = (k / segs) * h;
            const wx = x + Math.sin((y / waveH) * Math.PI * 2 + phase) * amp;
            if (k === 0) ctx.moveTo(wx, y);
            else ctx.lineTo(wx, y);
          }
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-wavy-warped-net-mesh':
    case 'pat-geo-wavy-tile-distortion': {
      const isMesh = styleId === 'pat-wavy-warped-net-mesh';
      const step = cell * (isMesh ? 0.62 : 0.42);
      const amp = step * (isMesh ? 0.58 : 0.22);
      const freq = Math.PI * 2 / (cell * 2.8);
      ctx.lineWidth = Math.max(0.75, baseLw * (isMesh ? 0.9 : 0.78));
      const warpPt = (px: number, py: number): [number, number] => [
        px + Math.sin(py * freq + px * freq * 0.45) * amp,
        py + Math.cos(px * freq + py * freq * 0.45) * amp,
      ];
      for (let x = -cell; x <= w + cell * 2; x += step) {
        ctx.beginPath();
        const steps = 40;
        for (let k = 0; k <= steps; k++) {
          const [wx, wy] = warpPt(x, (k / steps) * h);
          if (k === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }
      for (let y = -cell; y <= h + cell * 2; y += step) {
        ctx.beginPath();
        const steps = 40;
        for (let k = 0; k <= steps; k++) {
          const [wx, wy] = warpPt((k / steps) * w, y);
          if (k === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-oval-pebbles-with-shadow': {
      const step = cell * 0.56;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step * 1.45) + 2;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.45 + (hash2D(c, r, seedFloat) - 0.5) * 0.4) * step;
          const cy = (r + (hash2D(c + 3, r + 7, seedFloat) - 0.5) * 0.35) * step * 0.68;
          const rx = step * (0.14 + hash2D(c * 2, r, seedFloat) * 0.10);
          const ry = rx * 0.52;
          ctx.fillStyle = rgbCss(inkRgb, 0.25);
          ctx.beginPath();
          ctx.ellipse(cx + rx * 0.22, cy + ry * 0.52, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = inkCss;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-chevron-ribbon-weave': {
      const colW = cell * 0.78;
      const rowH = cell * 0.52;
      const cols = Math.ceil(w / colW) + 2;
      const rows = Math.ceil(h / rowH) + 3;
      ctx.lineWidth = Math.max(0.85, baseLw * 0.9);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW;
        const dir = c % 2 === 0 ? 1 : -1;
        ctx.beginPath();
        for (let r = -2; r <= rows; r++) {
          const y = r * rowH;
          ctx.moveTo(x, y);
          ctx.lineTo(x + colW, y + dir * rowH);
        }
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      break;
    }

    case 'pat-scattered-black-polygons': {
      const step = cell * 0.85;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const cx = (c + 0.18 + hash2D(c, r, seedFloat) * 0.68) * step;
          const cy = (r + 0.18 + hash2D(c + 5, r + 9, seedFloat) * 0.68) * step;
          const pick = hash2D(c * 7, r * 3, seedFloat);
          const rad = step * (pick > 0.78 ? 0.34 : pick > 0.35 ? 0.17 : 0.085);
          const sides = 5 + Math.floor(hash2D(c, r * 11, seedFloat) * 3);
          const rot = hash2D(c * 3, r, seedFloat) * Math.PI * 2;
          drawPolygonPath(ctx, cx, cy, rad, sides, rot);
          ctx.fill();
        }
      }
      break;
    }

    // ------------------------------------------------------------------------
    // SHEET 5
    // ------------------------------------------------------------------------
    case 'pat-bold-honeycomb-cells': {
      const rad = cell * 0.42;
      const dx = rad * Math.sqrt(3) * 1.12;
      const dy = rad * 1.5 * 1.12;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
          const cy = r * dy;
          drawPolygonPath(ctx, cx, cy, rad * 0.94, 6, Math.PI / 6);
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-bold-diagonal-stripes': {
      const step = cell * 0.66;
      ctx.lineWidth = Math.max(2.0, baseLw * 2.4);
      const span = w + h + step;
      ctx.beginPath();
      for (let d = -h; d <= span; d += step) {
        ctx.moveTo(d, h);
        ctx.lineTo(d + h, 0);
      }
      ctx.stroke();
      break;
    }

    case 'pat-halfmoon-dome-spots': {
      const colStep = cell * 0.74;
      const rowStep = cell * 0.48;
      const cols = Math.ceil(w / colStep) + 2;
      const rows = Math.ceil(h / rowStep) + 2;
      for (let r = 0; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.5 + (hash2D(c, r, seedFloat) - 0.5) * 0.18) * colStep;
          const cy = (r + (hash2D(c + 4, r, seedFloat) - 0.5) * 0.14) * rowStep;
          const rad = colStep * (0.24 + hash2D(c * 3, r, seedFloat) * 0.06);
          ctx.beginPath();
          ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-handdrawn-herringbone-knit': {
      const colW = cell * 0.62;
      const rowH = cell * 0.44;
      const cols = Math.ceil(w / colW) + 2;
      const rows = Math.ceil(h / rowH) + 2;
      ctx.lineWidth = baseLw * 1.2;
      for (let c = 0; c <= cols; c++) {
        const x = c * colW;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
        const dir = c % 2 === 0 ? 1 : -1;
        ctx.beginPath();
        for (let r = -1; r <= rows; r++) {
          const y = r * rowH;
          ctx.moveTo(x, y);
          ctx.lineTo(x + colW, y + dir * rowH * 0.65);
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-horizontal-arrow-chevrons': {
      const rowStep = cell * 0.55;
      const colStep = cell * 0.48;
      const rows = Math.ceil(h / rowStep) + 2;
      const cols = Math.ceil(w / colStep) + 2;
      ctx.lineWidth = baseLw * 1.15;
      for (let r = 0; r <= rows; r++) {
        const dir = r % 2 === 0 ? -1 : 1;
        const cy = r * rowStep;
        for (let c = 0; c <= cols; c++) {
          const cx = c * colStep;
          const arm = rowStep * 0.34;
          ctx.beginPath();
          ctx.moveTo(cx + dir * arm * 0.75, cy - arm);
          ctx.lineTo(cx - dir * arm * 0.45, cy);
          ctx.lineTo(cx + dir * arm * 0.75, cy + arm);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-dandelion-umbel-sprays': {
      const step = cell * 1.55;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.85, baseLw * 0.9);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.5) * step;
          const cy = r * step;
          const stemLen = step * 0.36;
          ctx.beginPath();
          ctx.moveTo(cx - stemLen * 0.45, cy - stemLen * 0.65);
          ctx.lineTo(cx, cy);
          ctx.stroke();
          for (let b = -3; b <= 3; b++) {
            const ang = Math.PI * 0.5 + b * 0.34;
            const rTip = step * 0.30;
            const tx = cx + Math.cos(ang) * rTip;
            const ty = cy + Math.sin(ang) * rTip;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.quadraticCurveTo(cx + Math.cos(ang) * rTip * 0.5, cy + Math.sin(ang) * rTip * 0.35, tx, ty);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(tx, ty, Math.max(1.4, baseLw * 1.35), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'pat-diagonal-streams-and-dots': {
      const step = cell * 1.15;
      ctx.lineWidth = baseLw * 1.15;
      for (let d = -h; d <= w + h; d += step) {
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const t = k / 24;
          const x = d + t * h;
          const y = t * h + Math.sin(t * Math.PI * 3 + d * 0.02) * cell * 0.16;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      const dotStep = cell * 0.72;
      for (let r = 0; r <= Math.ceil(h / dotStep); r++) {
        for (let c = 0; c <= Math.ceil(w / dotStep); c++) {
          const cx = (c + hash2D(c, r, seedFloat)) * dotStep;
          const cy = (r + hash2D(c + 3, r + 9, seedFloat)) * dotStep;
          const rad = dotStep * (0.06 + hash2D(c * 4, r, seedFloat) * 0.13);
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(1.4, rad), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-vertical-flame-wisps': {
      const colStep = cell * 0.34;
      const cols = Math.ceil(w / colStep) + 2;
      ctx.lineWidth = Math.max(0.9, baseLw * 1.05);
      for (let c = 0; c <= cols; c++) {
        const bx = c * colStep;
        let y = hash2D(c, 1, seedFloat) * cell * 0.5;
        while (y < h + cell) {
          const len = cell * (0.65 + hash2D(c, y, seedFloat) * 0.95);
          const gap = cell * (0.24 + hash2D(c + 5, y, seedFloat) * 0.45);
          const sway = colStep * 0.42 * (hash2D(c * 2, y, seedFloat) < 0.5 ? 1 : -1);
          ctx.beginPath();
          ctx.moveTo(bx, y);
          ctx.bezierCurveTo(bx + sway, y + len * 0.35, bx - sway, y + len * 0.7, bx, y + len);
          ctx.stroke();
          y += len + gap;
        }
      }
      break;
    }

    case 'pat-double-exclamation-ticks': {
      const step = cell * 0.78;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = baseLw * 1.35;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const cx = (c + 0.18 + hash2D(c, r, seedFloat) * 0.65) * step;
          const cy = (r + 0.18 + hash2D(c + 7, r + 4, seedFloat) * 0.65) * step;
          const len = step * 0.28;
          const gap = baseLw * 2.2;
          const tilt = (hash2D(c * 3, r, seedFloat) - 0.5) * 0.24;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(tilt);
          ctx.beginPath();
          ctx.moveTo(-gap, -len * 0.5);
          ctx.lineTo(-gap, len * 0.5);
          ctx.moveTo(gap, -len * 0.5);
          ctx.lineTo(gap, len * 0.5);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'pat-tilted-ink-raindrops': {
      const step = cell * 0.76;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.45 + (hash2D(c, r, seedFloat) - 0.5) * 0.35) * step;
          const cy = (r + (hash2D(c + 9, r, seedFloat) - 0.5) * 0.35) * step;
          const rx = step * (0.20 + hash2D(c, r * 3, seedFloat) * 0.09);
          const ry = rx * 0.44;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, -0.78 + (hash2D(c, r, seedFloat) - 0.5) * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-diamond-lozenge-tiles': {
      const colStep = cell * 0.72;
      const rowStep = cell * 0.88;
      const cols = Math.ceil(w / colStep) + 2;
      const rows = Math.ceil(h / rowStep) + 2;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.5) * colStep;
          const cy = r * rowStep;
          const rx = colStep * 0.24;
          const ry = rowStep * 0.30;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-0.18);
          ctx.beginPath();
          ctx.moveTo(0, -ry);
          ctx.lineTo(rx, 0);
          ctx.lineTo(0, ry);
          ctx.lineTo(-rx, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }

    case 'pat-striped-geometric-collage': {
      const block = cell * 3.2;
      const cols = Math.ceil(w / block) + 1;
      const rows = Math.ceil(h / block) + 1;
      ctx.lineWidth = Math.max(1.2, baseLw * 1.15);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const bx = c * block;
          const by = r * block;
          // Bold black triangle corner
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + block * 0.46, by);
          ctx.lineTo(bx, by + block * 0.54);
          ctx.closePath();
          ctx.fill();

          // Diagonal striped band
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(bx + block * 0.46, by);
          ctx.lineTo(bx + block, by);
          ctx.lineTo(bx + block * 0.52, by + block);
          ctx.lineTo(bx, by + block);
          ctx.closePath();
          ctx.clip();
          for (let k = -block; k < block * 2; k += block * 0.14) {
            ctx.beginPath();
            ctx.moveTo(bx + k, by + block);
            ctx.lineTo(bx + k + block * 0.65, by);
            ctx.stroke();
          }
          ctx.restore();

          // Orthogonal right-hand stripes + black wedge
          ctx.beginPath();
          ctx.moveTo(bx + block, by + block * 0.44);
          ctx.lineTo(bx + block, by + block);
          ctx.lineTo(bx + block * 0.46, by + block);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'pat-handdrawn-cloud-scales': {
      const stepX = cell * 1.02;
      const stepY = cell * 0.48;
      const cols = Math.ceil(w / stepX) + 2;
      const rows = Math.ceil(h / stepY) + 2;
      ctx.lineWidth = baseLw * 1.35;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + (r % 2) * 0.5) * stepX;
          const cy = r * stepY;
          const rad = stepX * 0.48;
          if (!s.transparent) {
            ctx.fillStyle = bgCss;
            ctx.beginPath();
            ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = inkCss;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, Math.PI * 1.04, Math.PI * 1.96);
          ctx.stroke();
        }
      }
      break;
    }

    // ------------------------------------------------------------------------
    // SHEET 6 — Precision Geometric Tile Line Patterns
    // ------------------------------------------------------------------------
    case 'pat-geo-basketweave-line': {
      const unit = cell * 0.34;
      const cols = Math.ceil(w / (unit * 3)) + 2;
      const rows = Math.ceil(h / (unit * 3)) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.85);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const bx = c * unit * 3;
          const by = r * unit * 3;
          const horiz = (r + c) % 2 === 0;
          ctx.strokeRect(bx, by, unit * 3, unit * 3);
          ctx.beginPath();
          for (let i = 1; i < 3; i++) {
            if (horiz) {
              ctx.moveTo(bx, by + i * unit);
              ctx.lineTo(bx + unit * 3, by + i * unit);
            } else {
              ctx.moveTo(bx + i * unit, by);
              ctx.lineTo(bx + i * unit, by + unit * 3);
            }
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-isometric-cubes': {
      const r = cell * 0.56;
      const dx = r * Math.sqrt(3);
      const dy = r * 1.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.82);
      for (let row = -1; row <= rows; row++) {
        for (let col = -1; col <= cols; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          drawPolygonPath(ctx, cx, cy, r, 6, Math.PI / 6);
          ctx.stroke();
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const a = Math.PI / 6 + (k * Math.PI * 2) / 3;
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-overlapping-rings': {
      const step = cell * 0.72;
      const rad = step * 0.58;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.8);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          ctx.beginPath();
          ctx.arc(c * step, r * step, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-seigaiha-scales': {
      const stepX = cell * 0.74;
      const stepY = stepX * 0.42;
      const rad = stepX * 0.52;
      const cols = Math.ceil(w / stepX) + 2;
      const rows = Math.ceil(h / stepY) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.82);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = c * stepX + (r % 2 === 0 ? 0 : stepX * 0.5);
          const cy = r * stepY;
          if (!s.transparent) {
            ctx.fillStyle = bgCss;
            ctx.beginPath();
            ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = inkCss;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-octagram-cross-star': {
      const step = cell * 0.78;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.82);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = c * step;
          const cy = r * step;
          drawPolygonPath(ctx, cx, cy, step * 0.44, 8, Math.PI / 8);
          ctx.stroke();
          drawPolygonPath(ctx, cx + step * 0.5, cy + step * 0.5, step * 0.24, 4, 0);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-dumbbell-spool-grid': {
      const stepX = cell * 0.78;
      const stepY = cell * 0.78;
      const cols = Math.ceil(w / stepX) + 2;
      const rows = Math.ceil(h / stepY) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.82);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = c * stepX + (r % 2 === 0 ? 0 : stepX * 0.5);
          const cy = r * stepY;
          const rw = stepX * 0.38;
          const rh = stepY * 0.44;
          ctx.beginPath();
          ctx.moveTo(cx - rw, cy - rh);
          ctx.lineTo(cx + rw, cy - rh);
          ctx.quadraticCurveTo(cx + rw * 0.35, cy, cx + rw, cy + rh);
          ctx.lineTo(cx - rw, cy + rh);
          ctx.quadraticCurveTo(cx - rw * 0.35, cy, cx - rw, cy - rh);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-dense-herringbone':
    case 'pat-geo-vertical-chevron-columns': {
      const colW = cell * (styleId === 'pat-geo-vertical-chevron-columns' ? 0.55 : 0.46);
      const stepY = cell * 0.22;
      const cols = Math.ceil(w / colW) + 2;
      const rows = Math.ceil(h / stepY) + 4;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.82);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW;
        const dir = c % 2 === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        for (let r = -2; r <= rows; r++) {
          const y = r * stepY;
          ctx.moveTo(x, y);
          ctx.lineTo(x + colW, y + dir * colW * 0.52);
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-geo-clean-hex-wireframe':
    case 'pat-geo-offset-hex-circles': {
      const linkTicks = styleId === 'pat-geo-offset-hex-circles';
      const r = cell * 0.46;
      const dx = r * Math.sqrt(3);
      const dy = r * 1.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.82);
      for (let row = -1; row <= rows; row++) {
        for (let col = -1; col <= cols; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          drawPolygonPath(ctx, cx, cy, r, 6, Math.PI / 6);
          ctx.stroke();
          if (linkTicks) {
            ctx.beginPath();
            ctx.moveTo(cx, cy - r);
            ctx.lineTo(cx, cy - r * 0.55);
            ctx.stroke();
          }
        }
      }
      break;
    }

    case 'pat-geo-greek-key-meander':
    case 'pat-geo-interlocking-plus-maze': {
      const u = cell * 0.28;
      const tile = u * 4;
      const cols = Math.ceil(w / tile) + 2;
      const rows = Math.ceil(h / tile) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.84);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const x = c * tile;
          const y = r * tile;
          ctx.beginPath();
          if (styleId === 'pat-geo-greek-key-meander') {
            ctx.moveTo(x, y + u);
            ctx.lineTo(x + u * 2, y + u);
            ctx.lineTo(x + u * 2, y + u * 3);
            ctx.lineTo(x + u, y + u * 3);
            ctx.lineTo(x + u, y + u * 2);
            ctx.moveTo(x + u * 3, y);
            ctx.lineTo(x + u * 3, y + u * 2);
            ctx.lineTo(x + u * 4, y + u * 2);
          } else {
            ctx.moveTo(x + u, y);
            ctx.lineTo(x + u, y + u * 3);
            ctx.lineTo(x + u * 3, y + u * 3);
            ctx.lineTo(x + u * 3, y + u);
            ctx.moveTo(x, y + u * 2);
            ctx.lineTo(x + u * 4, y + u * 2);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-hex-star-tumbling': {
      const r = cell * 0.54;
      const dx = r * Math.sqrt(3);
      const dy = r * 1.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;
      ctx.lineWidth = Math.max(0.7, baseLw * 0.78);
      for (let row = -1; row <= rows; row++) {
        for (let col = -1; col <= cols; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          drawPolygonPath(ctx, cx, cy, r, 6, Math.PI / 6);
          ctx.stroke();
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = Math.PI / 6 + (k * Math.PI) / 3;
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-diagonal-brick-herring':
    case 'pat-geo-zig-band-ribbons': {
      const colW = cell * 0.54;
      const rowH = cell * 0.36;
      const cols = Math.ceil(w / colW) + 2;
      const rows = Math.ceil(h / rowH) + 3;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.84);
      for (let r = -2; r <= rows; r++) {
        ctx.beginPath();
        for (let c = -1; c <= cols; c++) {
          const x = c * colW;
          const y = r * rowH + (c % 2 === 0 ? 0 : rowH * 0.5);
          if (c === -1) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      if (styleId === 'pat-geo-diagonal-brick-herring') {
        for (let c = -1; c <= cols; c++) {
          const x = c * colW;
          ctx.beginPath();
          for (let r = -1; r <= rows; r += 2) {
            const y = r * rowH + (c % 2 === 0 ? 0 : rowH * 0.5);
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + rowH);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-geo-architectural-truss': {
      const colStep = cell * 0.32;
      const rowStep = cell * 0.44;
      ctx.lineWidth = Math.max(0.7, baseLw * 0.78);
      for (let x = 0; x <= w + colStep; x += colStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h + rowStep; y += rowStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const cols = Math.ceil(w / colStep) + 1;
      const rows = Math.ceil(h / rowStep) + 1;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * colStep;
          const y = r * rowStep;
          ctx.moveTo(x, y);
          ctx.lineTo(x + colStep, y + rowStep);
          ctx.moveTo(x + colStep, y);
          ctx.lineTo(x, y + rowStep);
        }
      }
      ctx.stroke();
      break;
    }

    case 'pat-geo-stepped-brick-weave': {
      const u = cell * 0.34;
      const cols = Math.ceil(w / u) + 3;
      const rows = Math.ceil(h / u) + 3;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.84);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          if ((r + c) % 2 !== 0) continue;
          const x = c * u;
          const y = r * u;
          ctx.strokeRect(x, y, u * 2, u);
          ctx.strokeRect(x + u, y + u, u, u * 2);
        }
      }
      break;
    }

    case 'pat-geo-running-brick-bond': {
      const bw = cell * 1.15;
      const bh = cell * 0.44;
      const rows = Math.ceil(h / bh) + 2;
      const cols = Math.ceil(w / bw) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.84);
      for (let r = 0; r <= rows; r++) {
        const y = r * bh;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        const off = (r % 2) * (bw * 0.5);
        ctx.beginPath();
        for (let c = -1; c <= cols; c++) {
          const x = c * bw + off;
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + bh);
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-geo-offset-vertical-blocks': {
      const bw = cell * 0.44;
      const bh = cell * 1.12;
      const cols = Math.ceil(w / bw) + 2;
      const rows = Math.ceil(h / bh) + 2;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.84);
      for (let c = 0; c <= cols; c++) {
        const x = c * bw;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
        const off = (c % 2) * (bh * 0.5);
        ctx.beginPath();
        for (let r = -1; r <= rows; r++) {
          const y = r * bh + off;
          ctx.moveTo(x, y);
          ctx.lineTo(x + bw, y);
        }
        ctx.stroke();
      }
      break;
    }

    // ------------------------------------------------------------------------
    // SHEET 7
    // ------------------------------------------------------------------------
    case 'pat-matte-neutral-slate': {
      if (s.transparent) {
        ctx.fillStyle = rgbCss(inkRgb, 0.22);
        ctx.fillRect(0, 0, w, h);
      }
      // Clean solid neutral slate canvas (ground already painted by fillPaperGround)
      break;
    }

    case 'pat-tartan-triple-plaid-grid': {
      const grpStep = cell * 1.35;
      const subStep = cell * 0.14;
      ctx.lineWidth = Math.max(0.75, baseLw * 0.85);
      for (let x = grpStep * 0.35; x <= w + grpStep; x += grpStep) {
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(x + k * subStep, 0);
          ctx.lineTo(x + k * subStep, h);
          ctx.stroke();
        }
      }
      for (let y = grpStep * 0.35; y <= h + grpStep; y += grpStep) {
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(0, y + k * subStep);
          ctx.lineTo(w, y + k * subStep);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-textured-rough-windowpane': {
      const step = cell * 0.85;
      const thick = Math.max(3.0, baseLw * 3.8);
      ctx.lineWidth = thick;
      for (let x = step * 0.5; x <= w + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step * 0.5; y <= h + step; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Subtle distressed fuzzy edge ticks
      ctx.lineWidth = Math.max(0.8, baseLw * 0.7);
      for (let x = step * 0.5; x <= w + step; x += step) {
        for (let y = 0; y < h; y += thick * 1.6) {
          const j = (hash2D(x, y, seedFloat) - 0.5) * thick * 0.9;
          ctx.beginPath();
          ctx.moveTo(x - thick * 0.7, y);
          ctx.lineTo(x + thick * 0.7 + j, y + 1);
          ctx.stroke();
        }
      }
      break;
    }

    case 'pat-voronoi-delaunay-facets': {
      const step = cell * 0.95;
      const cols = Math.ceil(w / step) + 2;
      const rows = Math.ceil(h / step) + 2;
      const pts: Array<Array<[number, number]>> = [];
      for (let r = -1; r <= rows; r++) {
        const rowPts: Array<[number, number]> = [];
        for (let c = -1; c <= cols; c++) {
          const px = (c + 0.15 + hash2D(c, r, seedFloat) * 0.7) * step;
          const py = (r + 0.15 + hash2D(c + 9, r + 4, seedFloat) * 0.7) * step;
          rowPts.push([px, py]);
        }
        pts.push(rowPts);
      }
      ctx.lineWidth = Math.max(0.8, baseLw * 0.92);
      ctx.beginPath();
      for (let r = 0; r < pts.length - 1; r++) {
        for (let c = 0; c < pts[r].length - 1; c++) {
          const p00 = pts[r][c];
          const p10 = pts[r][c + 1];
          const p01 = pts[r + 1][c];
          const p11 = pts[r + 1][c + 1];
          ctx.moveTo(p00[0], p00[1]);
          ctx.lineTo(p10[0], p10[1]);
          ctx.moveTo(p00[0], p00[1]);
          ctx.lineTo(p01[0], p01[1]);
          if (hash2D(c * 3, r * 5, seedFloat) < 0.5) {
            ctx.moveTo(p00[0], p00[1]);
            ctx.lineTo(p11[0], p11[1]);
          } else {
            ctx.moveTo(p10[0], p10[1]);
            ctx.lineTo(p01[0], p01[1]);
          }
        }
      }
      ctx.stroke();
      break;
    }

    case 'pat-crisp-horizontal-chevrons': {
      const rowStep = cell * 0.58;
      const zigW = cell * 0.72;
      const amp = rowStep * 0.44;
      ctx.lineWidth = baseLw * 1.15;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      for (let y = -rowStep; y <= h + rowStep * 2; y += rowStep) {
        let dir = 1;
        ctx.moveTo(-zigW, y);
        for (let x = 0; x <= w + zigW * 2; x += zigW) {
          ctx.lineTo(x, y + dir * amp);
          dir *= -1;
        }
      }
      ctx.stroke();
      break;
    }

    case 'pat-chaotic-pickup-sticks': {
      const count = Math.round((85 + density * 95) * (1 / clamp(geoScale, 0.55, 1.8)));
      ctx.lineWidth = Math.max(0.85, baseLw * 0.95);
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const cx = hash2D(i, 1, seedFloat) * w;
        const cy = hash2D(i, 2, seedFloat) * h;
        const ang = hash2D(i, 3, seedFloat) * Math.PI;
        const len = minDim * (0.28 + hash2D(i, 4, seedFloat) * 0.75);
        ctx.moveTo(cx - Math.cos(ang) * len * 0.5, cy - Math.sin(ang) * len * 0.5);
        ctx.lineTo(cx + Math.cos(ang) * len * 0.5, cy + Math.sin(ang) * len * 0.5);
      }
      ctx.stroke();
      break;
    }

    case 'pat-warped-lens-diamond-mesh': {
      const step = cell * 0.52;
      ctx.lineWidth = Math.max(0.85, baseLw * 0.95);
      const lensY = h * 0.56;
      const lensRx = w * 0.46;
      const lensRy = h * 0.24;
      const distort = (px: number, py: number): [number, number] => {
        const dx = (px - w * 0.5) / lensRx;
        const dy = (py - lensY) / lensRy;
        const dist = Math.hypot(dx, dy);
        const push = Math.exp(-dist * dist * 1.8) * cell * 0.65;
        return [px, py + (py >= lensY ? push : -push)];
      };
      const span = w + h + step * 2;
      for (let d = -h; d <= span; d += step) {
        ctx.beginPath();
        for (let k = 0; k <= 36; k++) {
          const t = k / 36;
          const [wx, wy] = distort(d + h * t, h * t);
          if (k === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        ctx.beginPath();
        for (let k = 0; k <= 36; k++) {
          const t = k / 36;
          const [wx, wy] = distort(d + h * t, h * (1 - t));
          if (k === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }
      break;
    }

    case 'pat-op-art-twisted-checkerboard': {
      const step = Math.max(12, cell * 0.68);
      const cols = Math.ceil(w / step) + 4;
      const rows = Math.ceil(h / step) + 4;
      const warpPt = (px: number, py: number): [number, number] => {
        const nx = px / w - 0.5;
        const ny = py / h - 0.5;
        const r2 = nx * nx + ny * ny;
        const wave = Math.sin(nx * 9.5 + ny * 6.5 + seedFloat) * step * 0.72;
        const pinch = Math.exp(-r2 * 5.2) * step * 0.95;
        return [px + wave * 0.45 + Math.sin(ny * 8.0) * pinch, py + wave * 0.45 - Math.cos(nx * 8.0) * pinch];
      };
      for (let r = -2; r < rows; r++) {
        for (let c = -2; c < cols; c++) {
          if ((r + c) % 2 !== 0) continue;
          const x0 = c * step;
          const y0 = r * step;
          const x1 = x0 + step;
          const y1 = y0 + step;
          const p00 = warpPt(x0, y0);
          const p10 = warpPt(x1, y0);
          const p11 = warpPt(x1, y1);
          const p01 = warpPt(x0, y1);
          ctx.beginPath();
          ctx.moveTo(p00[0], p00[1]);
          ctx.lineTo(p10[0], p10[1]);
          ctx.lineTo(p11[0], p11[1]);
          ctx.lineTo(p01[0], p01[1]);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }
    default: {
      const _exhaustive: never = styleId;
      void _exhaustive;
      break;
    }
  }

  ctx.restore();
}
