import type { BadgeShapeId } from './techBgBadgeShapes';
import { SIGNATURE_PATTERN_METAS } from './techBgPatternPack';
import { SIGNATURE_MOSAIC_METAS } from './techBgMosaicPack';
import { SIGNATURE_BAUHAUS_METAS } from './techBgBauhausPack';
import { SIGNATURE_CYBER_METAS } from './techBgCyberMeshPack';

export interface BgStyleDefinition {
  id: string;
  name: string;
  description: string;
  preferredRenderMode: 'glsl' | 'canvas' | 'hybrid';
  supportsTransparency: boolean;
}

export interface BgCategoryDefinition {
  id: string;
  name: string;
  marketFocus: string;
  styles: BgStyleDefinition[];
}

export const BG_TAXONOMY: BgCategoryDefinition[] = [
  {
    id: 'tech-digital-cyber',
    name: 'Technology, Digital & Cyber',
    marketFocus: 'SaaS landing pages, AI/ML startups, cybersecurity decks, fintech hero sections',
    styles: [
      {
        id: 'circuit-board-microchip',
        name: 'Circuit Board & Microchip Patterns',
        description: 'Precision 45° PCB traces, microchip IC packages, vias, and solder pads',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'digital-networks-nodes',
        name: 'Digital Networks & Connected Nodes',
        description: 'Network graphs, constellation node connections, and data routes',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'futuristic-grids-horizons',
        name: 'Futuristic Grids & Perspective Horizons',
        description: 'Vanishing-point grids, horizon lines, and digital spatial depth',
        preferredRenderMode: 'hybrid',
        supportsTransparency: true,
      },
      {
        id: 'data-flows-particle-streams',
        name: 'Data Flows & Particle Streams',
        description: 'High-speed optical fiber data streams and luminous particle trails',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'wireframes-holographic',
        name: 'Wireframes & Holographic Layouts',
        description: 'Wireframe meshes, telemetry scanlines, and holographic grids',
        preferredRenderMode: 'hybrid',
        supportsTransparency: true,
      },
      {
        id: 'cyber-security-matrix',
        name: 'Cyber Security & Matrix Streams',
        description: 'Code matrices, cryptographic shield structures, and digital signals',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'ai-neural-topology',
        name: 'AI & Neural Topology',
        description: 'Neural layer topologies, synaptic pulses, and computational graphs',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'tech-product-pedestal',
        name: 'Glowing Tech Stage & Product Pedestal',
        description: 'Circular holographic platform stage with subtle vertical data beams',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'global-network-globe',
        name: 'Global Wireframe Network Globe',
        description: 'Fine wireframe globe and constellation nodes balanced with copy space',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'dotted-globe-wave-plexus',
        name: 'Dotted Continent Globe & Ribbon Wave',
        description: 'Dotted world globe with glowing coastlines, triangulation plexus, dotted ribbon wave, and clean right copy space',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'closeup-matrix-globe-cage',
        name: 'Macro Dotted Globe & Geodesic Cage',
        description: 'Zoomed-in dotted Earth matrix with shallow optical depth, outer geodesic cage, and upper-right copy space',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'bottom-horizon-digital-globe',
        name: 'Bottom Horizon Tech Globe & Copy Space',
        description: 'Centered rising dotted globe horizon with wireframe mesh, subtle circuit wings, and clean top copy space',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'dof-macro-wireframe-horizon',
        name: 'Macro Wireframe Horizon & Bokeh Nodes',
        description: 'Shallow depth-of-field curved planetary wireframe mesh with sharp focal plane and glowing optical bokeh orbs',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'right-cut-mesh-globe-plexus',
        name: 'Side-Cut Illuminating Mesh Globe',
        description: 'Royal blue cyber field with illuminated low-poly wireframe continent globe and delicate left plexus copy space',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'source-code-depth-layer',
        name: 'Perspective 3D Source Code Layer',
        description: 'Slanted 3D depth-of-field code planes on deep obsidian ground',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'holographic-hud-rings',
        name: 'Holographic HUD Rings & Wireframes',
        description: 'Foreshortened telemetry arcs with anamorphic optical flare',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'quantum-computing-lattice',
        name: 'Quantum Computing Lattice & Qubits',
        description: 'Coherent quantum entanglement rings, qubit nodes, and phase interference',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'dotted-magenta-wave-surface',
        name: 'Dotted 3D Wave Surface',
        description: 'Vivid violet-to-magenta gradient with undulating 3D perspective dotted particle waves',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'twisted-helix-dot-ribbon',
        name: 'Twisted Helix Dot Ribbon',
        description: 'Deep navy backdrop with sweeping twisted multi-lane dotted particle ribbon surface',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'wavy-cyan-pixel-matrix',
        name: 'Wavy Cyan Pixel Square Matrix',
        description: 'Midnight royal blue matrix of undulating glowing cyan pixel squares with clean copy space',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'cobalt-mosaic-square-grid',
        name: 'Cobalt & White Mosaic Pixel Grid',
        description: 'Royal cobalt square mosaic tile pattern modulated by flowing white and ice-blue waves',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'curved-hex-dot-wave',
        name: 'Curved 3D Hex Dot Surface',
        description: 'Deep ocean navy backdrop with flowing 3D curved hexagonal-dot ribbon folds',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'vertical-binary-code-rain',
        name: 'Electric Blue Binary Code Rain',
        description: 'Luminous cobalt binary 0/1 columns with vertical optical beams and radiant star nodes',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'binary-laser-pulse-matrix',
        name: 'Binary Audio Wave & Laser Streaks',
        description: 'Midnight audio-spectrum columns of binary code intersected by bright horizontal laser flares',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'dotted-audio-equalizer-wave',
        name: 'Dotted Soundwave Equalizer',
        description: 'Deep teal-navy horizon featuring a symmetrical multi-band dotted audio equalizer wave',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'cobalt-micro-square-mesh',
        name: 'Micro-Square Embossed Tech Mesh',
        description: 'Illuminated royal blue vignette textured with an embossed architectural micro-square mesh',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'precision-flare-tech-grid',
        name: 'Glowing Node & Laser Tech Grid',
        description: 'Deep midnight blueprint grid with glowing intersection flares, subtle tiles, and beam glints',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'crimson-binary-vignette-matrix',
        name: 'Crimson Binary Matrix Spotlight',
        description: 'Pitch-black vignette framing a glowing red binary 0/1 spotlight matrix with pulse cells',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'cobalt-radial-glow-grid',
        name: 'Radial Glow Wireframe Square Grid',
        description: 'Deep navy borders melting into a glowing cobalt center illuminated square wireframe grid',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'neon-speed-warp-rays',
        name: 'Neon Hyperspace Speed Rays',
        description: 'Pitch-black cyber portal framed by sharp neon laser speed beams converging toward center',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      ...SIGNATURE_CYBER_METAS.map((m) => ({
        id: m.id,
        name: m.name,
        description: m.description,
        preferredRenderMode: 'canvas' as const,
        supportsTransparency: true,
      })),
    ],
  },
  {
    id: '3d-procedural-shader',
    name: '3D Procedural & Shader Art',
    marketFocus: 'Luxury branding, product launch visuals, modern UI backdrops, poster art',
    styles: [
      {
        id: 'liquid-chrome-metallic',
        name: 'Liquid Chrome & Metallic Surfaces',
        description: 'Liquid metal ripples, studio chrome reflections, and specular highlights',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: '3d-spheres-torus-forms',
        name: '3D Spheres, Torus & Geometric Forms',
        description: 'Sculptural metallic spheres, ribbed torus rings, and geometric volumes',
        preferredRenderMode: 'glsl',
        supportsTransparency: true,
      },
      {
        id: 'frosted-glass-refraction',
        name: 'Frosted Glass & Refraction Effects',
        description: 'Frosted fluted glass panels, optical refraction, dispersion, and shadows',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: '3d-isometric-architectural',
        name: '3D Isometric & Architectural Blocks',
        description: 'Isometric cubes, extruded block clusters, and sunlit architectural monoliths',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'volumetric-lighting-rays',
        name: 'Volumetric Lighting & Light Rays',
        description: 'God-rays, volumetric beams, prism shafts, and atmospheric light scattering',
        preferredRenderMode: 'glsl',
        supportsTransparency: true,
      },
      {
        id: '3d-terrain-elevation-mesh',
        name: '3D Terrain & Elevation Mesh',
        description: 'Perspective topographical terrain wireframes and shaded ridge landscapes',
        preferredRenderMode: 'hybrid',
        supportsTransparency: true,
      },
      {
        id: '3d-studio-podiums',
        name: '3D Studio Podiums, Cylinders & Cubes',
        description: 'Smooth cylindrical product podiums, studio blocks, and soft warm shadows',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'sculpted-velvet-silk-3d',
        name: '3D Sculpted Velvet & Satin Folds',
        description: 'Normal-lit draped velvet ribbons and deep sculptural fabric folds',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'chrome-mercury-metaballs',
        name: 'Chrome Mercury & Smooth Metaballs',
        description: 'Blended liquid mercury blobs with crisp HDRI studio softbox reflections',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
    ],
  },
  {
    id: 'glassmorphism-ui-saas',
    name: 'Glassmorphism, UI & SaaS Mesh',
    marketFocus: 'SaaS hero sections, app onboarding screens, pitch decks, modern UI',
    styles: [
      {
        id: 'mesh-gradients-aurora',
        name: 'Mesh Gradients & Aurora Blends',
        description: 'Multi-pole luminous color meshes and silky northern aurora blends',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'bento-glass-panels',
        name: 'Frosted Bento Glass UI Panels',
        description: 'Translucent glassmorphism cards floating over luminous mesh orbs',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'soft-grain-gradient-ui',
        name: 'Soft Grain Gradient UI Backdrop',
        description: 'Smooth multi-pole gradient diffusion with subtle archival tactile grain',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'dichroic-glass-cards',
        name: 'Dichroic & Iridescent Glass Planes',
        description: 'Refractive crystal glass layers with spectral edge dispersion',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'clean-saas-hero-wave',
        name: 'Clean SaaS Hero Glow & Horizon',
        description: 'Minimal studio gradient sweep tailored for crisp headline legibility',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
    ],
  },
  {
    id: 'abstract-geometric',
    name: 'Abstract & Geometric Art',
    marketFocus: 'Editorial covers, conference banners, modern corporate packaging, posters',
    styles: [
      {
        id: 'low-poly-polygon',
        name: 'Low-Poly & Polygon Compositions',
        description: 'Triangulated faceted meshes, crystalline planes, and angular geometry',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'voronoi-cellular',
        name: 'Voronoi & Cellular Patterns',
        description: 'Crisp Voronoi tessellations, organic cells, and crystal fissures',
        preferredRenderMode: 'glsl',
        supportsTransparency: true,
      },
      {
        id: 'tessellations-repeating',
        name: 'Tessellations & Repeating Geometry',
        description: 'Interlocking hexagons, diamond tiles, and rhythmic symmetry',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'moire-interference',
        name: 'Moiré Interference & Optical Illusions',
        description: 'Overlapping wave interference lattices and hypnotic optical depth',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'minimalist-bauhaus',
        name: 'Minimalist Bauhaus & Modern Shapes',
        description: 'Crisp geometric arcs, balanced blocks, hatching, and negative space',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'abstract-ribbons-swirls',
        name: 'Abstract Ribbons & Layered Swirls',
        description: 'Sculpted flowing ribbons, layered silk folds, and overlapping curves',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'retro-groovy-swirls',
        name: 'Retro Groovy Swirls & Organic Blobs',
        description: 'Bold graphic multi-color liquid contours and groovy blobs',
        preferredRenderMode: 'hybrid',
        supportsTransparency: false,
      },
      {
        id: 'groovy-twisted-sunburst-rays',
        name: '70s Groovy Twisted Sunburst Rays',
        description: 'Warm 1970s retro undulating wavy sunburst rays radiating from an optical vortex',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'groovy-psychedelic-marble-waves',
        name: '70s Psychedelic Wave Stripes',
        description: 'Organic 1970s flowing contour bands and psychedelic groovy wavy stripes',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'memphis-pop-geometry',
        name: 'Memphis Pop & Geometric Confetti',
        description: 'Playful zigzags, floating pills, dot grids, and graphic Memphis shapes',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'op-art-checkerboard-warp',
        name: 'Op-Art Kinetic Checkerboard & Warp',
        description: 'Warped optical illusion grids, radial checkerboards, and vortex contrast',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
    ],
  },
  {
    id: 'mathematical-algorithmic',
    name: 'Mathematical & Algorithmic Generative Art',
    marketFocus: 'Fine art prints, creative tech branding, album covers, generative exhibitions',
    styles: [
      {
        id: 'fractals-self-similar',
        name: 'Fractals & Self-Similar Structures',
        description: 'Julia/Mandelbrot zooms with smooth orbit-trap luminescence',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'perlin-simplex-noise',
        name: 'Perlin & Simplex Noise Fields',
        description: 'Smooth harmonic noise fields, ridge turbulence, and flow strata',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'domain-warping-marble',
        name: 'Domain Warping & Fluid Marble',
        description: 'Iterative noise-within-noise marble veining and silk smoke',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'parametric-harmonic-curves',
        name: 'Parametric & Harmonic Curves',
        description: 'Lissajous figures, harmonic sweeps, and mathematical curve families',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'strange-attractors',
        name: 'Strange Attractors & Chaotic Systems',
        description: 'Clifford, de Jong, Lorenz, and Halvorsen chaotic trajectory clouds',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'phyllotaxis-sacred-geometry',
        name: 'Phyllotaxis & Sacred Geometry',
        description: 'Fibonacci golden-angle spirals, polar mandalas, and harmonic symmetry',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'sine-soundwaves-equalizers',
        name: 'Sine Waves, Soundwaves & Equalizers',
        description: 'Acoustic frequency waveforms, phase ribbons, and spectrum harmonics',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'delaunay-constellation-mesh',
        name: 'Delaunay Mesh & Vector Triangulation',
        description: 'Crisp triangulated mathematical meshes with vertex glow nodes',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
    ],
  },
  {
    id: 'patterns-textures',
    name: 'Patterns, Textures & Surface Overlays',
    marketFocus: 'UI backgrounds, stationery mockups, print overlays, packaging textures',
    styles: [
      {
        id: 'topographic-contour-lines',
        name: 'Topographic Contour Lines',
        description: 'Precision cartographic elevation isolines and minimal ridge contours',
        preferredRenderMode: 'glsl',
        supportsTransparency: true,
      },
      {
        id: 'halftone-dots-print',
        name: 'Halftone Dots & Print Patterns',
        description: 'Modulated dot screens, stochastic print gradients, and graphic matrices',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'crimson-side-halftone-waves',
        name: 'Side-Framed Halftone Dot Waves',
        description: 'Clean dark center copy space framed by bold S-curved halftone dot-matrix wave borders',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'film-grain-paper-texture',
        name: 'Film Grain, Noise & Paper Texture',
        description: 'Organic cotton paper fibers, archival tactile grain, and tonal gradients',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'stripes-chevrons-rhythms',
        name: 'Stripes, Chevrons & Linear Rhythms',
        description: 'Architectural fluted stripes, crisp chevrons, and kinetic line rhythms',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'organic-botanical-patterns',
        name: 'Organic & Botanical-Inspired Patterns',
        description: 'Clean flat vector leaves, botanical borders, and floral motifs',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'seamless-line-patterns',
        name: 'Seamless Art Deco & Crystal Line Patterns',
        description: 'Fine gold, copper, or palette-tinted Art Deco and rosette weaves',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'surface-textures-materials',
        name: 'Concrete, Linen, Scratches & Dust Surfaces',
        description: 'Tactile linen weave, cast concrete, plaster, and subtle scratch overlays',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'ribbed-gradient-bars',
        name: 'Ribbed & Fluted Gradient Light Bars',
        description: 'High-contrast vertical fluted glass ribs refracting luminous glow',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'brushed-anodized-metal',
        name: 'Brushed Metal & Anodized Titanium',
        description: 'Anisotropic brushed titanium, champagne foil, and satin lathe sheen',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'terrazzo-mineral-speckle',
        name: 'Terrazzo Stone & Mineral Speckle',
        description: 'Artisanal terrazzo stone flecks scattered cleanly across matte plaster',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'badge-burst-shape-patterns',
        name: 'Sticker, Burst & Geo Shape Patterns',
        description: 'Distinctive graphic patterns crafted individually from 415+ burst, Bauhaus, pyramid, Swiss grid, tech, Y2K, Acid & Liquid Marble shapes',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
    ],
  },
  {
    id: 'handdrawn-line-tile-patterns',
    name: 'Hand-Drawn, Line & Tile Patterns',
    marketFocus: 'Seamless line art tiles, stationery papers, Memphis confetti, textile weaves & minimal print surfaces',
    styles: SIGNATURE_PATTERN_METAS.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      preferredRenderMode: 'canvas' as const,
      supportsTransparency: true,
    })),
  },
  {
    id: 'geometric-moroccan-mosaic',
    name: 'Geometric & Moroccan Mosaic Tiles',
    marketFocus: 'Seamless decorative tile patterns, Moroccan lattice repeats, monochrome minimal prints & woven motifs',
    styles: SIGNATURE_MOSAIC_METAS.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      preferredRenderMode: 'canvas' as const,
      supportsTransparency: true,
    })),
  },
  {
    id: 'colorful-bauhaus-isometric-opart',
    name: 'Bauhaus, 3D Isometric & Op-Art',
    marketFocus: 'Mid-Century modern prisms, 3D isometric tumbling cubes, Neo-Bauhaus collages & monochrome optical weaves',
    styles: SIGNATURE_BAUHAUS_METAS.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      preferredRenderMode: 'canvas' as const,
      supportsTransparency: true,
    })),
  },
  {
    id: 'commercial-minimal-editorial',
    name: 'Commercial, Minimal & Editorial Backgrounds',
    marketFocus: 'Keynote decks, SaaS hero banners, luxury cosmetics, lifestyle web headers',
    styles: [
      {
        id: 'minimal-corporate-backdrops',
        name: 'Minimal Corporate & Presentation Backdrops',
        description: 'Clean executive surfaces, subtle architectural depth, generous copy space',
        preferredRenderMode: 'hybrid',
        supportsTransparency: false,
      },
      {
        id: 'pastel-soft-calm',
        name: 'Pastel, Soft & Calm Aesthetic Backgrounds',
        description: 'Airy diffused pastel blends, serene soft shapes, wellness editorial feel',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'luxury-dark-gold-editorial',
        name: 'Luxury, Dark & Gold Editorial Backgrounds',
        description: 'Obsidian velvet depth, brushed champagne gold accents, dramatic key light',
        preferredRenderMode: 'hybrid',
        supportsTransparency: false,
      },
      {
        id: 'retro-synthwave-vintage',
        name: 'Retro, Synthwave & Vintage Backgrounds',
        description: '80s solar horizons, analog scanlines, mid-century palettes, vintage grain',
        preferredRenderMode: 'hybrid',
        supportsTransparency: false,
      },
      {
        id: 'nature-sky-water-abstracts',
        name: 'Nature, Sky, Water & Atmospheric Abstracts',
        description: 'Procedural cloudscapes, calm ocean horizons, warm sunbeams, horizon haze',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'flat-mountain-lake',
        name: 'Minimal Mountain & Lake Landscape',
        description: 'Clean flat vector sky, clouds, layered mountains, and lake reflections',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'warm-travertine-plaster',
        name: 'Warm Travertine & Architectural Plaster',
        description: 'Sunlit limestone warmth, soft natural shadows, minimalist interior mood',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
    ],
  },
  {
    id: 'typography-graphic-editorial',
    name: 'Typography, Graphic & Editorial Systems',
    marketFocus: 'Design agency portfolios, art book covers, exhibition posters, print templates',
    styles: [
      {
        id: 'swiss-grid-editorial',
        name: 'Swiss Grid & Editorial Posters',
        description: 'International typographic style grids, asymmetric balance, crisp blocks',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'minimalist-line-art-posters',
        name: 'Minimalist Line Art & Contour Posters',
        description: 'Continuous single-line contour rhythms and gallery composition',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'halftone-pop-graphic',
        name: 'Halftone Pop & Graphic Halftone',
        description: 'Bold graphic dot screens, duotone contrast planes, and pop poster rhythm',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'editorial-crosshair-grid',
        name: 'Kinetic Crosshair & Magazine Grid',
        description: 'Precision editorial registration marks, margins, and modular frames',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
    ],
  },
  {
    id: 'atmospheric-light-optical',
    name: 'Atmospheric, Light & Optical Phenomena',
    marketFocus: 'Beauty/skincare campaigns, audio brands, futuristic UX, stage backdrops',
    styles: [
      {
        id: 'caustics-water-light',
        name: 'Caustics & Water Light Patterns',
        description: 'Refracted underwater caustic networks and shimmering focal filaments',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'bokeh-light-orbs',
        name: 'Bokeh, Light Orbs & Depth Blur',
        description: 'Optical aperture bokeh discs, layered depth blur, warm ambient glow',
        preferredRenderMode: 'glsl',
        supportsTransparency: true,
      },
      {
        id: 'prism-dispersion-iridescent',
        name: 'Prism, Dispersion & Iridescent Sheen',
        description: 'Spectral glass dispersion, thin-film iridescence, holographic foil sheen',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'light-leaks-string-lights',
        name: 'Light Leaks, Lens Flares & String Lights',
        description: 'Warm film burns, anamorphic lens flares, prism ribbons, and bokeh',
        preferredRenderMode: 'glsl',
        supportsTransparency: true,
      },
      {
        id: 'aurora-polar-curtains',
        name: 'Aurora Borealis & Polar Light Veils',
        description: 'Vertical geomagnetic light curtains shimmering across night skies',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'cyan-cobalt-bokeh-leak',
        name: 'Cobalt & Cyan Soft Bokeh Light Leak',
        description: 'Deep black canvas blurred with electric cyan oval glow and out-of-focus cobalt bokeh',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'triple-cyan-anamorphic-bars',
        name: 'Triple Cyan Anamorphic Lens Flares',
        description: 'Three crisp horizontal electric-cyan anamorphic light beams over deep midnight indigo',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'golden-corner-prism-leak',
        name: 'Golden Corner Prism Arc Refraction',
        description: 'Deep umber ground illuminated by sweeping curved amber-gold optical corner refraction arcs',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'vertical-amber-beam-flare',
        name: 'Vertical Amber Anamorphic Beam',
        description: 'Centered vertical golden-amber optical laser beam with luminous warm hotspot on pitch black',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'crimson-amber-film-burn',
        name: 'Crimson & Amber Top-Right Film Burn',
        description: 'Analog 35mm film edge burn transitioning from pitch black into rich scarlet and golden amber',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'solar-top-left-film-leak',
        name: 'Solar Top-Left Warm Film Leak',
        description: 'Radiant pale cream-gold sun flare blooming from top-left through burnt orange into pitch black',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'golden-diagonal-silk-leak',
        name: 'Golden Diagonal Silk Light Leak',
        description: 'Flowing canary-gold and burnt-amber optical ribbon sweeping diagonally across deep black',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'crimson-amber-bokeh-orbs',
        name: 'Crimson & Amber Optical Bokeh Orbs',
        description: 'Layered shallow depth-of-field scarlet and warm orange optical bokeh circles on deep burgundy',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'mono-grain-arch-leak',
        name: 'Monochrome Grainy Arched Light Leak',
        description: 'Silver-white S-curved analog light leak ribbon over fine charcoal monochrome film grain',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'mono-grain-prism-bloom',
        name: 'Monochrome Grainy Diagonal Prism Bloom',
        description: 'Soft silver-white multi-finger prism light rays blooming diagonally over textured film grain',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'silver-diagonal-god-rays',
        name: 'Diagonal Silver Volumetric God Rays',
        description: 'Crisp diagonal silver-white volumetric spotlight shafts with subtle floating dust specks on black',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'golden-volumetric-dust-cone',
        name: 'Golden Volumetric Spotlight Cone & Dust',
        description: 'Warm cathedral spotlight cone streaming down with shimmering golden dust motes on pitch black',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'tricolor-prism-grain-leak',
        name: 'Tri-Color Prism Analog Grain Leak',
        description: 'Golden amber, coral crimson, and electric cyan-blue sweeping prism band over black film grain',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
    ],
  },
  {
    id: 'abstract-flow-fluids',
    name: 'Abstract Flow, Fluids & Physical Dynamics',
    marketFocus: 'Creative studio reels, music artwork, kinetic branding, wellness visuals',
    styles: [
      {
        id: 'curl-noise-smoke-ink',
        name: 'Curl Noise & Smoke/Ink Diffusion',
        description: 'Divergence-free curl velocity trails, ink-in-water wisps, silky diffusion',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'reaction-diffusion-turing',
        name: 'Reaction-Diffusion & Turing Patterns',
        description: 'Organic labyrinthine ridges, coral spots, and biological morphogenesis',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'pendulum-spirograph-harmonograph',
        name: 'Pendulum, Spirograph & Harmonograph',
        description: 'Damped multi-axis pendulum orbits and precision guilloché rosettes',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'cloth-wave-mesh-deformation',
        name: 'Cloth, Wave & Mesh Deformation',
        description: 'Draped silk wave lattices, ripple displacement surfaces, kinetic folds',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'paper-cut-waves',
        name: 'Layered Paper-Cut Waves & Relief',
        description: 'Sculpted multi-layer paper-cut wave strata with directional drop shadows',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'magnetic-ferrofluid-spikes',
        name: 'Magnetic Ferrofluid & Field Lines',
        description: 'Dipole magnetic field flux lines and polarized particle attractors',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
    ],
  },
  {
    id: 'architectural-structural-spatial',
    name: 'Architectural, Structural & Spatial Layouts',
    marketFocus: 'Real estate tech, industrial design, SaaS enterprise, editorial minimalism',
    styles: [
      {
        id: 'brutalist-concrete-monolithic',
        name: 'Brutalist Concrete & Monolithic Blocks',
        description: 'Cast concrete shadow geometry, sunlit brutalist planes, stone grain',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'grid-systems-blueprints-cad',
        name: 'Grid Systems, Blueprints & Technical CAD',
        description: 'Precision drafting hairlines, crosshairs, dimension callouts, plans',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'perspective-tunnels-portals',
        name: 'Perspective Tunnels, Portals & Corridors',
        description: 'Infinite recursive architectural portals, vanishing light corridors',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'arched-alcoves-louver-shadows',
        name: 'Arched Alcoves & Louvered Sunlight',
        description: 'Mediterranean plaster archways, venetian louver shadows, warm light',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
    ],
  },
  {
    id: 'space-cosmos-astronomy',
    name: 'Space, Cosmos & Astronomy',
    marketFocus: 'Sci-fi media, music covers, tech keynotes, gaming & astronomy visuals',
    styles: [
      {
        id: 'deep-nebula-starfield',
        name: 'Deep Nebula & Multi-Scale Starfield',
        description: 'Luminous cosmic dust clouds, stardust clusters, and deep-space glow',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'planetary-eclipse-rings',
        name: 'Planetary Eclipse & Corona Rings',
        description: 'Solar eclipse halo, dark planetary silhouette, and orbital dust arcs',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'constellation-astrolabe',
        name: 'Constellation Star Map & Astrolabe',
        description: 'Celestial navigation rings, degree ticks, and star constellation lines',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
    ],
  },
  {
    id: 'heritage-sacred-cultural',
    name: 'Islamic, Heritage & Sacred Patterns',
    marketFocus: 'Luxury packaging, cultural events, Ramadan/Eid media, textile & print',
    styles: [
      {
        id: 'islamic-girih-star-lattice',
        name: 'Islamic Girih & 8-Point Star Lattice',
        description: 'Interlaced 8-point and 12-point Islamic geometric star tessellations',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'japanese-seigaiha-asanoha',
        name: 'Japanese Seigaiha Wave & Asanoha',
        description: 'Traditional layered ocean wave scallops and hemp-leaf star geometry',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
      {
        id: 'sacred-mandala-symmetry',
        name: 'Sacred Mandala & Lotus Symmetry',
        description: 'Radial lotus petals, concentric sacred rings, and balanced ornaments',
        preferredRenderMode: 'canvas',
        supportsTransparency: true,
      },
    ],
  },
  {
    id: 'ecommerce-product-stage',
    name: 'E-Commerce, Product Stage & Packaging',
    marketFocus: 'Product photography mockups, skincare banners, luxury ads, hero stages',
    styles: [
      {
        id: 'cosmetic-pastel-pedestal',
        name: 'Pastel Cosmetic Studio Stage',
        description: 'Soft studio cylinder podiums with pastel gradient ambient lighting',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'luxury-velvet-spotlight',
        name: 'Luxury Velvet & Spotlight Stage',
        description: 'Dramatic key spotlight over dark obsidian podium and velvet drape',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
      {
        id: 'sunlit-plaster-corner',
        name: 'Sunlit Plaster & Window Shadow Stage',
        description: 'Warm daylight window shadows across architectural studio plinths',
        preferredRenderMode: 'glsl',
        supportsTransparency: false,
      },
    ],
  },
  {
    id: 'papercraft-origami-relief',
    name: 'Paper Craft, Origami & Tactile Relief',
    marketFocus: 'Editorial illustrations, book covers, craft branding, architectural posters',
    styles: [
      {
        id: 'origami-folded-relief',
        name: 'Origami Folded Geometric Relief',
        description: 'Crisp folded paper facets with directional studio highlights & shadows',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'embossed-paper-contours',
        name: 'Embossed Paper Contour Strata',
        description: 'Stacked die-cut elevation contours with tactile rim shadows',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'minimal-layered-arches',
        name: 'Minimalist Layered Archway Cutouts',
        description: 'Receding architectural paper-cut arches with warm depth gradients',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
    ],
  },
  {
    id: 'neon-synthwave-cyberpunk',
    name: 'Neon, Synthwave & Cyberpunk',
    marketFocus: 'Esports, synth music artwork, gaming streams, retro-futuristic posters',
    styles: [
      {
        id: 'outrun-sun-perspective-grid',
        name: '80s Outrun Sun & Perspective Grid',
        description: 'Segmented retro sunset disc, starlit sky, and neon horizon grid',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'cyberpunk-neon-rain',
        name: 'Cyberpunk Neon Rain & Scan Streaks',
        description: 'High-contrast chromatic light streaks, HUD scanlines, and dark haze',
        preferredRenderMode: 'canvas',
        supportsTransparency: false,
      },
      {
        id: 'vaporwave-pastel-grid',
        name: 'Vaporwave Pastel Horizon & Chrome',
        description: 'Dreamy magenta-cyan twilight grid with glossy chrome reflections',
        preferredRenderMode: 'hybrid',
        supportsTransparency: false,
      },
    ],
  },
];

export const CORE_BG_CATEGORIES = BG_TAXONOMY.map((c) => c.name);
export type CoreBgCategory = string;

export const CATEGORY_OPTIONS = [
  'Auto / Procedural Random',
  ...CORE_BG_CATEGORIES,
] as const;

export type BgCategoryOption = string;

// Procedural canvas algorithm IDs
export type BgAlgorithmId =
  | 'circuit-board'
  | 'network-nodes'
  | 'digital-grid'
  | 'data-matrix'
  | 'geometric-patterns'
  | 'low-poly'
  | 'voronoi-patterns'
  | 'concentric-patterns'
  | '3d-spheres'
  | '3d-torus'
  | 'liquid-chrome'
  | '3d-structures'
  | 'fractal-art'
  | 'parametric-curves'
  | 'noise-patterns'
  | 'moire-patterns'
  | 'particle-field'
  | 'light-rays'
  | 'flow-waves'
  | 'light-trails'
  | 'topographic-elevation'
  | 'halftone-matrix'
  | 'isometric-architecture'
  | 'seamless-patterns'
  | 'paper-cut-waves'
  | 'flat-landscape'
  | 'sacred-islamic'
  | 'space-cosmos'
  | 'memphis-pop'
  | 'terrazzo-stone'
  | 'bento-glass'
  | 'origami-relief'
  | 'quantum-ferrofluid'
  | 'synthwave-outrun'
  | 'badge-shape-patterns';

export const ALL_ALGORITHMS: BgAlgorithmId[] = [
  'circuit-board',
  'network-nodes',
  'digital-grid',
  'data-matrix',
  'geometric-patterns',
  'low-poly',
  'voronoi-patterns',
  'concentric-patterns',
  '3d-spheres',
  '3d-torus',
  'liquid-chrome',
  '3d-structures',
  'fractal-art',
  'parametric-curves',
  'noise-patterns',
  'moire-patterns',
  'particle-field',
  'light-rays',
  'flow-waves',
  'light-trails',
  'topographic-elevation',
  'halftone-matrix',
  'isometric-architecture',
  'seamless-patterns',
  'paper-cut-waves',
  'flat-landscape',
  'sacred-islamic',
  'space-cosmos',
  'memphis-pop',
  'terrazzo-stone',
  'bento-glass',
  'origami-relief',
  'quantum-ferrofluid',
  'synthwave-outrun',
  'badge-shape-patterns',
];

export type BgShaderStyle =
  | 'mesh-atmospheric'
  | 'raymarch-spheres'
  | 'raymarch-chrome'
  | 'raymarch-torus'
  | 'voronoi-caustic'
  | 'fractal-julia'
  | 'noise-ridge'
  | 'studio-minimal'
  | 'frosted-refraction'
  | 'caustics-prism'
  | 'volumetric-rays'
  | 'turing-monolith'
  | 'curl-aurora'
  | 'brushed-anodized'
  | 'iridescent-glass'
  | 'architectural-editorial'
  | 'terrain-ridge'
  | 'volumetric-depth-fog'
  | 'studio-podium'
  | 'surface-textures'
  | 'optical-flares-lights';

export type CompositionMode =
  | 'auto'
  | 'diagonal-flow'
  | 'rule-of-thirds'
  | 'corner-light-burst'
  | 'minimal-negative-space'
  | 'macro-closeup'
  | 'low-angle-perspective';

export type SymmetryMode = 'none' | 'mirror-x' | 'mirror-y' | 'kaleido-4';

export const ASPECT_RATIOS = [
  '16:9',
  '9:16',
  '1:1',
  '4:3',
  '3:2',
  '2:3',
  '21:9',
  'Custom',
] as const;

export type AspectRatioOption = (typeof ASPECT_RATIOS)[number];

export type ResolutionPreset = '4K' | '8K' | 'Custom';

export const COLOR_STYLES = [
  'Random / Procedural',
  'Blue & Cyan',
  'Midnight Navy & Electric Blue',
  'Purple & Violet',
  'Royal Indigo & Gold',
  'Black & Gold',
  'Obsidian & Champagne',
  'Emerald & Forest Jade',
  'Ocean Teal & Deep Abyss',
  'Rose Gold & Blush',
  'Sunset Coral & Amber',
  'Crimson & Obsidian',
  'Cyberpunk Magenta & Cyan',
  'Neon',
  'Warm Travertine & Sand',
  'Sage & Botanical Olive',
  'Terracotta & Cream',
  'Pastel Lavender & Mint',
  'Nordic Ice & Silver',
  'Copper, Bronze & Espresso',
  'Iridescent Holographic',
  'Monochrome',
  'Dark',
  'Light',
  'Custom Palette',
] as const;

export type ColorStyleOption = (typeof COLOR_STYLES)[number];

export const COLOR_STYLE_SWATCHES: Record<ColorStyleOption, [string, string, string]> = {
  'Random / Procedural': ['#0f172a', '#2563eb', '#38bdf8'],
  'Blue & Cyan': ['#07142b', '#1d6fa5', '#00d2ff'],
  'Midnight Navy & Electric Blue': ['#050b1c', '#1338be', '#4ea8ff'],
  'Purple & Violet': ['#120826', '#6d28d9', '#c084fc'],
  'Royal Indigo & Gold': ['#0c1230', '#3730a3', '#eab308'],
  'Black & Gold': ['#0b0b0c', '#4a3a18', '#e5b84b'],
  'Obsidian & Champagne': ['#101014', '#5c4d3c', '#f3e1c0'],
  'Emerald & Forest Jade': ['#041913', '#0f766e', '#34d399'],
  'Ocean Teal & Deep Abyss': ['#03151d', '#0e7490', '#2dd4bf'],
  'Rose Gold & Blush': ['#fdf2f4', '#d48b99', '#e2a38a'],
  'Sunset Coral & Amber': ['#1b0b12', '#e11d48', '#fb923c'],
  'Crimson & Obsidian': ['#0d0608', '#991b1b', '#f43f5e'],
  'Cyberpunk Magenta & Cyan': ['#09061a', '#e81cff', '#00f5d4'],
  'Neon': ['#070919', '#00f0ff', '#ff2a85'],
  'Warm Travertine & Sand': ['#f3ede2', '#cbbba3', '#8c785c'],
  'Sage & Botanical Olive': ['#f2f4ee', '#6b8064', '#3f4f3a'],
  'Terracotta & Cream': ['#fbf4ec', '#c2593f', '#e08b67'],
  'Pastel Lavender & Mint': ['#f5f3ff', '#c4b5fd', '#99f6e4'],
  'Nordic Ice & Silver': ['#eef4f9', '#94a3b8', '#cbd5e1'],
  'Copper, Bronze & Espresso': ['#140c08', '#7c3f23', '#d98a5f'],
  'Iridescent Holographic': ['#111326', '#60a5fa', '#f472b6'],
  'Monochrome': ['#111827', '#6b7280', '#f3f4f6'],
  'Dark': ['#060911', '#1e293b', '#64748b'],
  'Light': ['#f8fafc', '#cbd5e1', '#64748b'],
  'Custom Palette': ['#0f3460', '#00d2ff', '#e6f9ff'],
};

export const COMPLEXITY_LEVELS = [
  'Minimal',
  'Balanced',
  'Detailed',
  'Ultra Detailed',
] as const;

export type ComplexityLevel = (typeof COMPLEXITY_LEVELS)[number];

export type ExportFormat = 'png' | 'jpeg' | 'webp';

export interface CustomColorPalette {
  primary: string;
  secondary: string;
  accent: string;
  highlight: string;
}

export interface LayerOpacityConfig {
  atmosphere: number; // 0 - 100
  structure: number;  // 0 - 100
  lighting: number;   // 0 - 100
  texture: number;    // 0 - 100
}

export type ClearZonePreset = 'none' | 'left' | 'right' | 'center' | 'top' | 'bottom';

export interface ClearZoneConfig {
  preset: ClearZonePreset;
  strength: number; // 0 - 100
  feather: number;  // 10 - 90
}

export type MaskActionMode = 'erase' | 'patch-color' | 'patch-blur';

export interface EraseMaskRegion {
  id: string;
  kind: 'brush' | 'rect';
  mode?: MaskActionMode;
  patchColor?: string;
  patchOpacity?: number; // 0..100
  points?: Array<{ x: number; y: number }>; // normalized 0..1
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  radius: number; // normalized fraction of minDim (e.g. 0.04)
  feather: number; // 0..100
  enabled: boolean;
}

export type CustomElementType =
  | 'glow-orb'
  | 'glass-panel'
  | 'ring'
  | 'circle'
  | 'pill'
  | 'light-beam'
  | 'starburst'
  | 'grid-frame'
  | 'badge-shape';

export interface CustomOverlayElement {
  id: string;
  type: CustomElementType;
  shapeId?: BadgeShapeId;
  label: string;
  x: number; // 0..1
  y: number; // 0..1
  size: number; // 0.04..0.8 (fraction of minDim)
  aspect: number; // width/height ratio 0.3..3.0
  rotation: number; // -180..180 deg
  color: string;
  opacity: number; // 0..100
  blur: number; // 0..100
  flipX?: boolean;
  flipY?: boolean;
  enabled: boolean;
}

export interface TechBgParams {
  category: BgCategoryOption;
  styleSelection: 'procedural-auto' | string;
  algorithmOverride: 'auto' | BgAlgorithmId;
  aspectRatio: AspectRatioOption;
  customRatioW: number;
  customRatioH: number;
  resolutionPreset: ResolutionPreset;
  customWidth: number;
  customHeight: number;
  colorStyle: ColorStyleOption;
  customPalette: CustomColorPalette;
  baseColor: string;
  useCustomBaseColor: boolean;
  complexity: ComplexityLevel;
  seed: string;
  seedLocked: boolean;
  density: number;       // 10 - 100
  scale: number;         // 40 - 200 (%)
  rotation: number;      // 0 - 360 (deg)
  offsetX: number;       // -100 - +100 (%)
  offsetY: number;       // -100 - +100 (%)
  warp: number;          // 0 - 100 (%)
  lineWeight: number;    // 40 - 220 (%)
  symmetry: SymmetryMode;
  glowIntensity: number; // 0 - 100
  depth: number;         // 0 - 100
  saturation: number;    // 0 - 200 (%)
  hueShift: number;      // -180 - +180 (deg)
  contrast: number;      // 50 - 160 (%)
  brightness: number;    // 60 - 140 (%)
  grain: number;         // 0 - 100 (%)
  vignette: number;      // 0 - 100 (%)
  transparentBackground: boolean;
  customPrompt: string;
  compositionMode?: CompositionMode;
  badgeShapeId?: 'auto' | BadgeShapeId;
  // Advanced Non-Destructive Editing Controls
  flipX?: boolean;
  flipY?: boolean;
  warmth?: number;       // -50 - +50
  invertColors?: boolean;
  layerConfig?: LayerOpacityConfig;
  clearZone?: ClearZoneConfig;
  eraseMasks?: EraseMaskRegion[];
  customElements?: CustomOverlayElement[];
}

export interface ExportSettings {
  format: ExportFormat;
  quality: number;
  filenamePrefix: string;
  colorProfile: 'sRGB';
}

export interface StockQualityCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'review' | 'warn';
  value: string;
  guidance: string;
}

export interface StockQualityReport {
  overallTier: 'Strong Technical Fit' | 'Good with Minor Adjustments' | 'Needs Review';
  checkedAt: number;
  dimensionsLabel: string;
  megapixels: number;
  checks: StockQualityCheckItem[];
  disclaimer: string;
}

export interface GeneratedBackground {
  id: string;
  createdAt: number;
  previewUrl: string;
  params: TechBgParams;
  width: number;
  height: number;
  aspectLabel: string;
  favorite: boolean;
  resolvedCategory: string;
  styleName?: string;
  conceptTitle: string;
  qualityReport?: StockQualityReport;
}

export const STANDARD_RESOLUTION_TABLE: Record<
  Exclude<AspectRatioOption, 'Custom'>,
  { '4K': [number, number]; '8K': [number, number] }
> = {
  '16:9': { '4K': [3840, 2160], '8K': [7680, 4320] },
  '9:16': { '4K': [2160, 3840], '8K': [4320, 7680] },
  '1:1': { '4K': [3840, 3840], '8K': [7680, 7680] },
  '4:3': { '4K': [3840, 2880], '8K': [7680, 5760] },
  '3:2': { '4K': [3840, 2560], '8K': [7680, 5120] },
  '2:3': { '4K': [2560, 3840], '8K': [5120, 7680] },
  '21:9': { '4K': [5040, 2160], '8K': [10080, 4320] },
};

export function resolveTargetDimensions(params: TechBgParams): {
  width: number;
  height: number;
  aspectLabel: string;
} {
  if (params.resolutionPreset === 'Custom') {
    const w = Math.max(320, Math.min(12000, Math.round(params.customWidth || 3840)));
    const h = Math.max(320, Math.min(12000, Math.round(params.customHeight || 2160)));
    const aspectLabel =
      params.aspectRatio === 'Custom'
        ? `${Math.max(1, Math.round(params.customRatioW))}:${Math.max(1, Math.round(params.customRatioH))}`
        : params.aspectRatio;
    return { width: w, height: h, aspectLabel };
  }

  if (params.aspectRatio !== 'Custom') {
    const [width, height] = STANDARD_RESOLUTION_TABLE[params.aspectRatio][params.resolutionPreset];
    return { width, height, aspectLabel: params.aspectRatio };
  }

  const rw = Math.max(1, params.customRatioW || 16);
  const rh = Math.max(1, params.customRatioH || 9);
  const longEdge = params.resolutionPreset === '8K' ? 7680 : 3840;
  let width: number;
  let height: number;
  if (rw >= rh) {
    width = longEdge;
    height = Math.max(320, Math.round((longEdge * rh) / rw));
  } else {
    height = longEdge;
    width = Math.max(320, Math.round((longEdge * rw) / rh));
  }
  return {
    width: Math.min(12000, width),
    height: Math.min(12000, height),
    aspectLabel: `${Math.round(rw)}:${Math.round(rh)}`,
  };
}

export function findStyleById(styleId: string): { category: BgCategoryDefinition; style: BgStyleDefinition } | null {
  for (const cat of BG_TAXONOMY) {
    const found = cat.styles.find((s) => s.id === styleId);
    if (found) return { category: cat, style: found };
  }
  return null;
}

export const DEFAULT_LAYER_CONFIG: LayerOpacityConfig = {
  atmosphere: 100,
  structure: 100,
  lighting: 100,
  texture: 100,
};

export const DEFAULT_CLEAR_ZONE: ClearZoneConfig = {
  preset: 'none',
  strength: 88,
  feather: 45,
};

export const DEFAULT_TECH_BG_PARAMS: TechBgParams = {
  category: 'Auto / Procedural Random',
  styleSelection: 'procedural-auto',
  algorithmOverride: 'auto',
  aspectRatio: '16:9',
  customRatioW: 16,
  customRatioH: 9,
  resolutionPreset: '4K',
  customWidth: 3840,
  customHeight: 2160,
  colorStyle: 'Random / Procedural',
  customPalette: {
    primary: '#0f3460',
    secondary: '#1d6fa5',
    accent: '#00d2ff',
    highlight: '#e6f9ff',
  },
  baseColor: '#040812',
  useCustomBaseColor: false,
  complexity: 'Balanced',
  seed: 'BG-749102-K9',
  seedLocked: false,
  density: 58,
  scale: 100,
  rotation: 35,
  offsetX: 0,
  offsetY: 0,
  warp: 45,
  lineWeight: 100,
  symmetry: 'none',
  glowIntensity: 60,
  depth: 70,
  saturation: 100,
  hueShift: 0,
  contrast: 100,
  brightness: 100,
  grain: 8,
  vignette: 14,
  transparentBackground: false,
  customPrompt: '',
  compositionMode: 'auto',
  badgeShapeId: 'auto',
  flipX: false,
  flipY: false,
  warmth: 0,
  invertColors: false,
  layerConfig: { ...DEFAULT_LAYER_CONFIG },
  clearZone: { ...DEFAULT_CLEAR_ZONE },
  eraseMasks: [],
  customElements: [],
};
