import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Circle,
  CircleDot,
  Contrast,
  Copy,
  Cpu,
  Download,
  Droplet,
  Eraser,
  Eye,
  EyeOff,
  FileImage,
  FlipHorizontal,
  FlipHorizontal2,
  FlipVertical,
  Frame,
  Grid3X3,
  Hash,
  Layers,
  Maximize,
  Monitor,
  Package,
  PaintBucket,
  Palette,
  Plus,
  Proportions,
  RectangleHorizontal,
  Replace,
  RotateCcw,
  Scan,
  Search,
  Shapes,
  SlidersHorizontal,
  Sparkle,
  Sparkles,
  Square,
  SquareDashedMousePointer,
  Star,
  Sun,
  Thermometer,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  BG_TAXONOMY,
  COMPLEXITY_LEVELS,
  ClearZoneConfig,
  ClearZonePreset,
  ColorStyleOption,
  CompositionMode,
  CustomElementType,
  CustomOverlayElement,
  DEFAULT_CLEAR_ZONE,
  DEFAULT_LAYER_CONFIG,
  DEFAULT_TECH_BG_PARAMS,
  EraseMaskRegion,
  ExportFormat,
  ExportSettings,
  LayerOpacityConfig,
  MaskActionMode,
  ResolutionPreset,
  SymmetryMode,
  TechBgParams,
} from '../services/techBgTypes';
import {
  BADGE_SHAPES,
  BadgeShapeDefinition,
  BadgeShapeId,
  getBadgeShapeSvgPath,
} from '../services/techBgBadgeShapes';
import {
  SearchableCategoryPicker,
  SearchableColorPicker,
  SearchableStylePicker,
} from './BgStudioPickers';
import { cn } from '../lib/utils';

export type InspectorTab = 'design' | 'structure' | 'layers' | 'color' | 'export';
export type CanvasEditTool = 'focal' | 'brush' | 'box' | 'element';

interface BgStudioInspectorProps {
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  params: TechBgParams;
  updateParam: <K extends keyof TechBgParams>(key: K, value: TechBgParams[K]) => void;
  commitParamsMutation: (updater: (prev: TechBgParams) => TechBgParams) => void;
  livePalette: {
    base: string;
    primary: string;
    secondary: string;
    accent: string;
    highlight: string;
  };
  onSwatchChange: (
    slot: 'base' | 'primary' | 'secondary' | 'accent' | 'highlight',
    hex: string
  ) => void;
  onResetDefaults: () => void;
  activeTool: CanvasEditTool;
  onToolChange: (tool: CanvasEditTool) => void;
  brushRadius: number;
  onBrushRadiusChange: (r: number) => void;
  brushFeather: number;
  onBrushFeatherChange: (f: number) => void;
  maskMode: MaskActionMode;
  onMaskModeChange: (mode: MaskActionMode) => void;
  maskPatchColor: string;
  onMaskPatchColorChange: (hex: string) => void;
  maskPatchOpacity: number;
  onMaskPatchOpacityChange: (val: number) => void;
  onConvertMaskToElement: (maskId: string, type?: CustomElementType) => void;
  selectedElementId: string | null;
  onSelectElementId: (id: string | null) => void;
  supportsTransparency: boolean;
  targetDims: { width: number; height: number; aspectLabel: string };
  exportSettings: ExportSettings;
  onExportSettingsChange: React.Dispatch<React.SetStateAction<ExportSettings>>;
  customBatchQty: number;
  onCustomBatchQtyChange: (qty: number) => void;
  batchActive: boolean;
  onRunBatch: (qty: number) => void;
  exportActive: boolean;
  onExportFullRes: () => void;
  theme?: 'dark' | 'light';
}

const LAYER_LABELS: Array<{
  key: keyof LayerOpacityConfig;
  label: string;
  icon: React.ReactNode;
}> = [
  { key: 'atmosphere', label: 'Atmosphere & Base', icon: <Droplet className="w-3 h-3" /> },
  { key: 'structure', label: 'Core Geometry / Mesh', icon: <Shapes className="w-3 h-3" /> },
  { key: 'lighting', label: 'Volumetric Lighting', icon: <Sun className="w-3 h-3" /> },
  { key: 'texture', label: 'Film Grain & Vignette', icon: <Sparkle className="w-3 h-3" /> },
];

const CLEAR_ZONE_PRESETS: Array<{ id: ClearZonePreset; label: string }> = [
  { id: 'none', label: 'None (Full Canvas)' },
  { id: 'left', label: 'Left Copy Space' },
  { id: 'right', label: 'Right Copy Space' },
  { id: 'center', label: 'Center Clear Zone' },
  { id: 'top', label: 'Top Header Space' },
  { id: 'bottom', label: 'Bottom Footer Space' },
];

const ELEMENT_TEMPLATES: Array<{
  type: CustomElementType;
  label: string;
  icon: React.ReactNode;
  defaults: Partial<CustomOverlayElement>;
}> = [
  {
    type: 'glow-orb',
    label: 'Glow Orb',
    icon: <Sun className="w-3.5 h-3.5" />,
    defaults: { size: 0.28, aspect: 1, opacity: 70, blur: 36, rotation: 0 },
  },
  {
    type: 'glass-panel',
    label: 'Glass Card',
    icon: <Square className="w-3.5 h-3.5" />,
    defaults: { size: 0.34, aspect: 1.45, opacity: 82, blur: 18, rotation: -6 },
  },
  {
    type: 'ring',
    label: 'Accent Ring',
    icon: <CircleDot className="w-3.5 h-3.5" />,
    defaults: { size: 0.26, aspect: 1, opacity: 75, blur: 0, rotation: 0 },
  },
  {
    type: 'circle',
    label: 'Solid Disc',
    icon: <Circle className="w-3.5 h-3.5" />,
    defaults: { size: 0.2, aspect: 1, opacity: 65, blur: 0, rotation: 0 },
  },
  {
    type: 'pill',
    label: 'Pill Capsule',
    icon: <RectangleHorizontal className="w-3.5 h-3.5" />,
    defaults: { size: 0.16, aspect: 2.2, opacity: 72, blur: 0, rotation: -18 },
  },
  {
    type: 'light-beam',
    label: 'Light Beam',
    icon: <Wand2 className="w-3.5 h-3.5" />,
    defaults: { size: 0.32, aspect: 2.6, opacity: 62, blur: 40, rotation: -28 },
  },
  {
    type: 'starburst',
    label: 'Starburst',
    icon: <Star className="w-3.5 h-3.5" />,
    defaults: { size: 0.28, aspect: 1, opacity: 85, blur: 0, rotation: 15 },
  },
  {
    type: 'grid-frame',
    label: 'Tech Frame',
    icon: <Grid3X3 className="w-3.5 h-3.5" />,
    defaults: { size: 0.36, aspect: 1.4, opacity: 78, blur: 0, rotation: 0 },
  },
];

type ShapeFilterGroup =
  | 'all'
  | 'burst'
  | 'geometric'
  | 'sacred'
  | 'swiss'
  | 'techmark'
  | 'y2k'
  | 'acid'
  | 'marble'
  | 'techwire';

export default function BgStudioInspector({
  activeTab,
  onTabChange,
  params,
  updateParam,
  commitParamsMutation,
  livePalette,
  onSwatchChange,
  onResetDefaults,
  activeTool,
  onToolChange,
  brushRadius,
  onBrushRadiusChange,
  brushFeather,
  onBrushFeatherChange,
  maskMode,
  onMaskModeChange,
  maskPatchColor,
  onMaskPatchColorChange,
  maskPatchOpacity,
  onMaskPatchOpacityChange,
  onConvertMaskToElement,
  selectedElementId,
  onSelectElementId,
  supportsTransparency,
  targetDims,
  exportSettings,
  onExportSettingsChange,
  customBatchQty,
  onCustomBatchQtyChange,
  batchActive,
  onRunBatch,
  exportActive,
  onExportFullRes,
  theme = 'dark',
}: BgStudioInspectorProps) {
  const [showShapeDrawer, setShowShapeDrawer] = useState(false);
  const [shapeFilter, setShapeFilter] = useState<ShapeFilterGroup>('all');
  const [shapeSearch, setShapeSearch] = useState('');

  // Section accordions for clean desktop software organization
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    artworkStyle: true,
    canvasOutput: true,
    framing: true,
    geometry: true,
    optical: true,
    layerStack: true,
    clearZone: true,
    masks: true,
    elements: true,
    swatches: true,
    grading: true,
    batch: true,
    export: true,
  });

  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const filteredBadgeShapes = useMemo(() => {
    const q = shapeSearch.trim().toLowerCase();
    return BADGE_SHAPES.filter((s) => {
      const groupOk =
        shapeFilter === 'all'
          ? true
          : shapeFilter === 'burst'
            ? s.group === 'sunburst' ||
              s.group === 'seal' ||
              s.group === 'cloud' ||
              s.group === 'flare'
            : s.group === shapeFilter;
      if (!groupOk) return false;
      if (!q) return true;
      return s.label.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });
  }, [shapeFilter, shapeSearch]);

  const shapeFilterOptions = useMemo(
    () =>
      [
        { id: 'all', label: `All Shapes (${BADGE_SHAPES.length})` },
        { id: 'techwire', label: 'Tech Wire Vectors' },
        { id: 'marble', label: 'Marble & Liquid Swirl' },
        { id: 'acid', label: 'Y2K / Acid Graphics' },
        { id: 'y2k', label: 'Geometric 120 Pack' },
        { id: 'burst', label: 'Sunbursts & Seals' },
        { id: 'geometric', label: 'Bauhaus Forms' },
        { id: 'sacred', label: 'Sacred Pyramids' },
        { id: 'swiss', label: 'Swiss Grids' },
        { id: 'techmark', label: 'HUD & Tech Marks' },
      ] as const,
    []
  );

  const layers = params.layerConfig || DEFAULT_LAYER_CONFIG;
  const clearZone = params.clearZone || DEFAULT_CLEAR_ZONE;
  const eraseMasks = params.eraseMasks || [];
  const customElements = params.customElements || [];

  const activeElement =
    customElements.find((el) => el.id === selectedElementId) || customElements[0] || null;

  const totalStylesCount = useMemo(
    () => BG_TAXONOMY.reduce((sum, c) => sum + c.styles.length, 0),
    []
  );

  const updateLayer = (key: keyof LayerOpacityConfig, val: number) => {
    commitParamsMutation((prev) => ({
      ...prev,
      layerConfig: {
        ...(prev.layerConfig || DEFAULT_LAYER_CONFIG),
        [key]: Math.max(0, Math.min(100, val)),
      },
    }));
  };

  const updateClearZone = (patch: Partial<ClearZoneConfig>) => {
    commitParamsMutation((prev) => ({
      ...prev,
      clearZone: {
        ...(prev.clearZone || DEFAULT_CLEAR_ZONE),
        ...patch,
      },
    }));
  };

  const addCustomElement = (tpl: (typeof ELEMENT_TEMPLATES)[number]) => {
    const id = `EL-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const color =
      tpl.type === 'glass-panel' || tpl.type === 'light-beam'
        ? livePalette.highlight
        : livePalette.accent;
    const newEl: CustomOverlayElement = {
      id,
      type: tpl.type,
      label: `${tpl.label} ${customElements.length + 1}`,
      x: 0.5 + (Math.random() - 0.5) * 0.2,
      y: 0.5 + (Math.random() - 0.5) * 0.2,
      size: tpl.defaults.size ?? 0.25,
      aspect: tpl.defaults.aspect ?? 1,
      rotation: tpl.defaults.rotation ?? 0,
      color,
      opacity: tpl.defaults.opacity ?? 75,
      blur: tpl.defaults.blur ?? 0,
      enabled: true,
    };
    commitParamsMutation((prev) => ({
      ...prev,
      customElements: [...(prev.customElements || []), newEl],
    }));
    onSelectElementId(id);
    onToolChange('element');
  };

  const addBadgeShapeElement = (shape: BadgeShapeDefinition) => {
    const id = `EL-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newEl: CustomOverlayElement = {
      id,
      type: 'badge-shape',
      shapeId: shape.id,
      label: shape.label,
      x: 0.5 + (Math.random() - 0.5) * 0.24,
      y: 0.5 + (Math.random() - 0.5) * 0.24,
      size: 0.24,
      aspect: 1,
      rotation: 0,
      color: livePalette.accent,
      opacity: 92,
      blur: 0,
      enabled: true,
    };
    commitParamsMutation((prev) => ({
      ...prev,
      customElements: [...(prev.customElements || []), newEl],
    }));
    onSelectElementId(id);
    onToolChange('element');
  };

  const updateElement = (id: string, patch: Partial<CustomOverlayElement>) => {
    commitParamsMutation((prev) => ({
      ...prev,
      customElements: (prev.customElements || []).map((el) =>
        el.id === id ? { ...el, ...patch } : el
      ),
    }));
  };

  const duplicateElement = (el: CustomOverlayElement) => {
    const id = `EL-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const copy: CustomOverlayElement = {
      ...el,
      id,
      label: `${el.label} Copy`,
      x: Math.min(0.92, el.x + 0.05),
      y: Math.min(0.92, el.y + 0.05),
    };
    commitParamsMutation((prev) => ({
      ...prev,
      customElements: [...(prev.customElements || []), copy],
    }));
    onSelectElementId(id);
  };

  const removeElement = (id: string) => {
    commitParamsMutation((prev) => ({
      ...prev,
      customElements: (prev.customElements || []).filter((el) => el.id !== id),
    }));
    if (selectedElementId === id) {
      onSelectElementId(null);
    }
  };

  const moveElementOrder = (id: string, delta: -1 | 1) => {
    commitParamsMutation((prev) => {
      const list = [...(prev.customElements || [])];
      const idx = list.findIndex((el) => el.id === id);
      if (idx === -1) return prev;
      const target = idx + delta;
      if (target < 0 || target >= list.length) return prev;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      return { ...prev, customElements: list };
    });
  };

  const toggleMask = (id: string) => {
    commitParamsMutation((prev) => ({
      ...prev,
      eraseMasks: (prev.eraseMasks || []).map((m) =>
        m.id === id ? { ...m, enabled: !m.enabled } : m
      ),
    }));
  };

  const updateMask = (id: string, patch: Partial<EraseMaskRegion>) => {
    commitParamsMutation((prev) => ({
      ...prev,
      eraseMasks: (prev.eraseMasks || []).map((m) =>
        m.id === id ? { ...m, ...patch } : m
      ),
    }));
  };

  const deleteMask = (id: string) => {
    commitParamsMutation((prev) => ({
      ...prev,
      eraseMasks: (prev.eraseMasks || []).filter((m) => m.id !== id),
    }));
  };

  const clearAllMasks = () => {
    commitParamsMutation((prev) => ({
      ...prev,
      eraseMasks: [],
    }));
  };

  const tabs: Array<{ id: InspectorTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'design', label: 'Design', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'structure', label: 'Tune', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
    {
      id: 'layers',
      label: 'Layers',
      icon: <Layers className="w-3.5 h-3.5" />,
      badge: eraseMasks.length + customElements.length || undefined,
    },
    { id: 'color', label: 'Color', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'export', label: 'Export', icon: <Download className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside className="hg-panel rounded-2xl flex flex-col lg:sticky lg:top-4 lg:h-[calc(100dvh-100px)] lg:max-h-[820px] min-h-[460px] overflow-hidden">
      {/* Hazeglow-style Hardware Inspector Header */}
      <div
        className="border-b px-3.5 pt-3 pb-2.5 flex items-center justify-between gap-2 shrink-0"
        style={{ borderColor: 'var(--hg-line)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="hg-switch-led shrink-0" data-on="true" aria-hidden="true" />
          <div className="min-w-0">
            <h3
              className="text-xs font-semibold tracking-tight truncate leading-tight"
              style={{ color: 'var(--hg-fg)' }}
            >
              Studio Inspector
            </h3>
            <p
              className="text-[10px] font-mono tabular-nums truncate leading-tight mt-0.5"
              style={{ color: 'var(--hg-muted-fg)' }}
            >
              {targetDims.width}×{targetDims.height} · {targetDims.aspectLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          title="Reset all adjustments, masks, layers, and elements"
          className="hg-bevel-raised h-7 px-2.5 rounded-lg text-[10.5px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0 border hover:brightness-110"
          style={{
            backgroundColor: 'var(--hg-surface-2)',
            borderColor: 'var(--hg-line)',
            color: 'var(--hg-fg)',
          }}
        >
          <RotateCcw className="w-3 h-3" style={{ color: 'var(--hg-muted-fg)' }} />
          Reset
        </button>
      </div>

      {/* Hazeglow-style 5-Tab Underline Rail with Glowing LED Bar */}
      <div
        className="grid grid-cols-5 shrink-0 border-b px-1"
        style={{ borderColor: 'var(--hg-line)' }}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className="py-2.5 px-1 text-[11px] font-semibold relative flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{ color: active ? 'var(--hg-fg)' : 'var(--hg-muted-fg)' }}
            >
              <span className="truncate">{tab.label}</span>
              {tab.badge ? (
                <span
                  className="text-[9px] font-mono tabular-nums font-semibold leading-none"
                  style={{ color: 'var(--hg-accent)' }}
                >
                  {tab.badge}
                </span>
              ) : null}
              {active && (
                <span
                  className="absolute inset-x-1.5 bottom-0 h-[2px] rounded-full"
                  style={{
                    backgroundColor: 'var(--hg-accent)',
                    boxShadow: '0 0 8px var(--hg-led-glow)',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Body */}
      <div
        className="hg-scrollbar flex-1 min-h-0 overflow-y-auto divide-y"
        style={{ borderColor: 'var(--hg-line-soft)' }}
      >
        {activeTab === 'design' && (
          <>
            <InspectorSection
              title="Artwork Style & Engine"
              icon={<Sparkles className="w-3.5 h-3.5" />}
              isOpen={openSections.artworkStyle}
              onToggle={() => toggleSection('artworkStyle')}
              rightLabel={`${totalStylesCount} styles`}
            >
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium flex items-center justify-between" style={{ color: 'var(--hg-muted-fg)' }}>
                  <span>Category</span>
                  <span className="text-[10px] font-mono tabular-nums">
                    {BG_TAXONOMY.length} groups
                  </span>
                </label>
                <SearchableCategoryPicker
                  value={params.category}
                  onChange={(val) => updateParam('category', val)}
                  theme={theme}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium flex items-center justify-between" style={{ color: 'var(--hg-muted-fg)' }}>
                  <span>Pattern / Style</span>
                  <span className="text-[10px] font-mono tabular-nums">
                    {totalStylesCount} presets
                  </span>
                </label>
                <SearchableStylePicker
                  category={params.category}
                  value={params.styleSelection}
                  onChange={(val) => updateParam('styleSelection', val)}
                  theme={theme}
                />
              </div>

              {params.styleSelection === 'badge-burst-shape-patterns' && (
                <div
                  className="hg-bevel p-2.5 rounded-xl border space-y-2"
                  style={{ borderColor: 'var(--hg-line)', backgroundColor: 'var(--hg-surface-2)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--hg-fg)' }}>
                      <Shapes className="w-3.5 h-3.5" style={{ color: 'var(--hg-muted-fg)' }} />
                      Shape Motif ({BADGE_SHAPES.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => updateParam('badgeShapeId', 'auto')}
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors',
                        (!params.badgeShapeId || params.badgeShapeId === 'auto') && 'hg-bevel-raised'
                      )}
                      style={{
                        backgroundColor:
                          !params.badgeShapeId || params.badgeShapeId === 'auto'
                            ? 'var(--hg-accent)'
                            : 'var(--hg-surface)',
                        borderColor:
                          !params.badgeShapeId || params.badgeShapeId === 'auto'
                            ? 'transparent'
                            : 'var(--hg-line)',
                        color:
                          !params.badgeShapeId || params.badgeShapeId === 'auto'
                            ? 'var(--hg-accent-ink)'
                            : 'var(--hg-muted-fg)',
                      }}
                    >
                      Auto Cycle
                    </button>
                  </div>

                  <div className="grid grid-cols-[1fr_1fr] gap-1.5">
                    <InspectorSelect
                      icon={<Shapes className="w-3.5 h-3.5" />}
                      value={shapeFilter}
                      onChange={(v) => setShapeFilter(v as ShapeFilterGroup)}
                      ariaLabel="Shape motif group"
                    >
                      {shapeFilterOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </InspectorSelect>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--hg-muted-fg)' }} />
                      <input
                        type="text"
                        value={shapeSearch}
                        onChange={(e) => setShapeSearch(e.target.value)}
                        placeholder="Find shape..."
                        className="hg-bevel-well w-full h-9 pl-8 pr-2.5 border rounded-lg text-[11px] focus:outline-none"
                        style={{ borderColor: 'var(--hg-line)', color: 'var(--hg-fg)' }}
                      />
                    </div>
                  </div>

                  <div
                    className="hg-scrollbar grid grid-cols-6 gap-1 max-h-40 overflow-y-auto p-1 border rounded-xl"
                    style={{ borderColor: 'var(--hg-line)', backgroundColor: 'var(--hg-surface)' }}
                  >
                    {filteredBadgeShapes.map((shape) => {
                      const active = params.badgeShapeId === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => updateParam('badgeShapeId', shape.id)}
                          title={shape.label}
                          aria-label={shape.label}
                          className={cn(
                            'aspect-square p-1.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors',
                            active && 'hg-bevel-raised'
                          )}
                          style={{
                            backgroundColor: active ? 'var(--hg-accent)' : 'var(--hg-surface-2)',
                            borderColor: active ? 'transparent' : 'var(--hg-line-soft)',
                            color: active ? 'var(--hg-accent-ink)' : 'var(--hg-fg)',
                          }}
                        >
                          <svg viewBox="-50 -50 100 100" className="w-full h-full fill-current">
                            <path d={getBadgeShapeSvgPath(shape.id)} fillRule="evenodd" />
                          </svg>
                        </button>
                      );
                    })}
                    {filteredBadgeShapes.length === 0 && (
                      <div className="col-span-6 py-4 text-center text-[11px]" style={{ color: 'var(--hg-muted-fg)' }}>
                        No shapes matching &ldquo;{shapeSearch}&rdquo;
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium flex items-center justify-between" style={{ color: 'var(--hg-muted-fg)' }}>
                  <span>Color Direction</span>
                  <span className="text-[10px] font-mono tabular-nums">25 palettes</span>
                </label>
                <SearchableColorPicker
                  value={params.colorStyle}
                  onChange={(val) => updateParam('colorStyle', val as ColorStyleOption)}
                  theme={theme}
                />
              </div>

              {params.colorStyle === 'Custom Palette' && (
                <div
                  className="hg-bevel-well grid grid-cols-4 gap-1.5 p-2 rounded-xl border"
                  style={{ borderColor: 'var(--hg-line)' }}
                >
                  {(['primary', 'secondary', 'accent', 'highlight'] as const).map((slot) => (
                    <label
                      key={slot}
                      className="flex flex-col items-center gap-1 cursor-pointer"
                    >
                      <input
                        type="color"
                        value={params.customPalette[slot]}
                        onChange={(e) =>
                          commitParamsMutation((prev) => ({
                            ...prev,
                            customPalette: {
                              ...prev.customPalette,
                              [slot]: e.target.value,
                            },
                          }))
                        }
                        className="w-full h-6 rounded-md border cursor-pointer bg-transparent p-0"
                        style={{ borderColor: 'var(--hg-line)' }}
                      />
                      <span className="text-[9.5px] font-medium capitalize" style={{ color: 'var(--hg-muted-fg)' }}>
                        {slot}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </InspectorSection>

            <InspectorSection
              title="Canvas Format & Resolution"
              icon={<Maximize className="w-3.5 h-3.5" />}
              isOpen={openSections.canvasOutput}
              onToggle={() => toggleSection('canvasOutput')}
              rightLabel={`${targetDims.width}×${targetDims.height}`}
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium block" style={{ color: 'var(--hg-muted-fg)' }}>
                    Complexity
                  </label>
                  <InspectorSelect
                    icon={<Cpu className="w-3.5 h-3.5" />}
                    value={params.complexity}
                    onChange={(v) =>
                      updateParam('complexity', v as TechBgParams['complexity'])
                    }
                    ariaLabel="Complexity"
                  >
                    {COMPLEXITY_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </InspectorSelect>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium block" style={{ color: 'var(--hg-muted-fg)' }}>
                    Aspect Ratio
                  </label>
                  <InspectorSelect
                    icon={<Proportions className="w-3.5 h-3.5" />}
                    value={params.aspectRatio}
                    onChange={(v) =>
                      updateParam('aspectRatio', v as TechBgParams['aspectRatio'])
                    }
                    ariaLabel="Aspect Ratio"
                    mono
                  >
                    {ASPECT_RATIOS.map((ratio) => (
                      <option key={ratio} value={ratio}>
                        {ratio}
                      </option>
                    ))}
                  </InspectorSelect>
                </div>
              </div>

              {params.aspectRatio === 'Custom' && (
                <div
                  className="hg-bevel flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border"
                  style={{ borderColor: 'var(--hg-line)', backgroundColor: 'var(--hg-surface-2)' }}
                >
                  <span className="text-[11px] font-medium" style={{ color: 'var(--hg-muted-fg)' }}>
                    Custom Ratio
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={params.customRatioW}
                      onChange={(e) =>
                        updateParam(
                          'customRatioW',
                          Math.min(100, Math.max(1, Number(e.target.value) || 1))
                        )
                      }
                      className="hg-bevel-well w-14 px-2 py-1 border rounded-lg text-xs font-mono tabular-nums focus:outline-none"
                      style={{ borderColor: 'var(--hg-line)', color: 'var(--hg-fg)' }}
                    />
                    <span className="text-xs" style={{ color: 'var(--hg-muted-fg)' }}>:</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={params.customRatioH}
                      onChange={(e) =>
                        updateParam(
                          'customRatioH',
                          Math.min(100, Math.max(1, Number(e.target.value) || 1))
                        )
                      }
                      className="hg-bevel-well w-14 px-2 py-1 border rounded-lg text-xs font-mono tabular-nums focus:outline-none"
                      style={{ borderColor: 'var(--hg-line)', color: 'var(--hg-fg)' }}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-medium block" style={{ color: 'var(--hg-muted-fg)' }}>
                  Output Resolution
                </label>
                <InspectorSelect
                  icon={<Monitor className="w-3.5 h-3.5" />}
                  value={params.resolutionPreset}
                  onChange={(v) => updateParam('resolutionPreset', v as ResolutionPreset)}
                  ariaLabel="Output Resolution"
                >
                  <option value="4K">4K Ultra HD (Stock Standard)</option>
                  <option value="8K">8K Master Print</option>
                  <option value="Custom">Custom Pixel Dimensions</option>
                </InspectorSelect>
              </div>

              {params.resolutionPreset === 'Custom' && (
                <div
                  className="hg-bevel flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border"
                  style={{ borderColor: 'var(--hg-line)', backgroundColor: 'var(--hg-surface-2)' }}
                >
                  <span className="text-[11px] font-medium" style={{ color: 'var(--hg-muted-fg)' }}>
                    Pixels (W × H)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={320}
                      max={12000}
                      value={params.customWidth}
                      onChange={(e) =>
                        updateParam(
                          'customWidth',
                          Math.max(320, Math.min(12000, Number(e.target.value) || 3840))
                        )
                      }
                      className="hg-bevel-well w-20 px-2 py-1 border rounded-lg text-xs font-mono tabular-nums focus:outline-none"
                      style={{ borderColor: 'var(--hg-line)', color: 'var(--hg-fg)' }}
                    />
                    <span className="text-xs" style={{ color: 'var(--hg-muted-fg)' }}>×</span>
                    <input
                      type="number"
                      min={320}
                      max={12000}
                      value={params.customHeight}
                      onChange={(e) =>
                        updateParam(
                          'customHeight',
                          Math.max(320, Math.min(12000, Number(e.target.value) || 2160))
                        )
                      }
                      className="hg-bevel-well w-20 px-2 py-1 border rounded-lg text-xs font-mono tabular-nums focus:outline-none"
                      style={{ borderColor: 'var(--hg-line)', color: 'var(--hg-fg)' }}
                    />
                  </div>
                </div>
              )}
            </InspectorSection>
          </>
        )}

        {activeTab === 'structure' && (
          <>
            <InspectorSection
              title="Framing & Symmetry"
              icon={<Frame className="w-3.5 h-3.5" />}
              isOpen={openSections.framing}
              onToggle={() => toggleSection('framing')}
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium block" style={{ color: 'var(--hg-muted-fg)' }}>
                    Camera Framing
                  </label>
                  <InspectorSelect
                    icon={<Frame className="w-3.5 h-3.5" />}
                    value={params.compositionMode || 'auto'}
                    onChange={(v) => updateParam('compositionMode', v as CompositionMode)}
                    ariaLabel="Camera Framing"
                  >
                    <option value="auto">Dynamic Auto</option>
                    <option value="diagonal-flow">Diagonal Flow</option>
                    <option value="rule-of-thirds">Rule of Thirds</option>
                    <option value="corner-light-burst">Corner Light Burst</option>
                    <option value="minimal-negative-space">Minimal Copy Space</option>
                    <option value="macro-closeup">Macro Close-up</option>
                    <option value="low-angle-perspective">Low-Angle 3D</option>
                  </InspectorSelect>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium block" style={{ color: 'var(--hg-muted-fg)' }}>
                    Symmetry Mirror
                  </label>
                  <InspectorSelect
                    icon={<FlipHorizontal2 className="w-3.5 h-3.5" />}
                    value={params.symmetry}
                    onChange={(v) => updateParam('symmetry', v as SymmetryMode)}
                    ariaLabel="Symmetry Mirror"
                  >
                    <option value="none">None (Natural)</option>
                    <option value="mirror-x">Mirror Horizontal</option>
                    <option value="mirror-y">Mirror Vertical</option>
                    <option value="kaleido-4">Kaleidoscope 4-Way</option>
                  </InspectorSelect>
                </div>
              </div>
            </InspectorSection>

            <InspectorSection
              title="Geometry & Flow"
              icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
              isOpen={openSections.geometry}
              onToggle={() => toggleSection('geometry')}
            >
              <div className="space-y-3">
                <InspectorSlider
                  label="Density"
                  value={params.density}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.density}
                  min={10}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('density', v)}
                />
                <InspectorSlider
                  label="Scale"
                  value={params.scale}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.scale}
                  min={40}
                  max={200}
                  unit="%"
                  onChange={(v) => updateParam('scale', v)}
                />
                <InspectorSlider
                  label="Rotation"
                  value={params.rotation}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.rotation}
                  min={0}
                  max={360}
                  unit="°"
                  onChange={(v) => updateParam('rotation', v)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <InspectorSlider
                    label="Offset X"
                    value={params.offsetX}
                    defaultValue={DEFAULT_TECH_BG_PARAMS.offsetX}
                    min={-100}
                    max={100}
                    unit="%"
                    onChange={(v) => updateParam('offsetX', v)}
                  />
                  <InspectorSlider
                    label="Offset Y"
                    value={params.offsetY}
                    defaultValue={DEFAULT_TECH_BG_PARAMS.offsetY}
                    min={-100}
                    max={100}
                    unit="%"
                    onChange={(v) => updateParam('offsetY', v)}
                  />
                </div>
                <InspectorSlider
                  label="Warp / Flow"
                  value={params.warp}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.warp}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('warp', v)}
                />
                <InspectorSlider
                  label="Line Weight"
                  value={params.lineWeight}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.lineWeight}
                  min={40}
                  max={220}
                  unit="%"
                  onChange={(v) => updateParam('lineWeight', v)}
                />
              </div>
            </InspectorSection>

            <InspectorSection
              title="Optical Depth & Glow"
              icon={<Sun className="w-3.5 h-3.5" />}
              isOpen={openSections.optical}
              onToggle={() => toggleSection('optical')}
            >
              <div className="grid grid-cols-2 gap-3">
                <InspectorSlider
                  label="Lighting / Glow"
                  value={params.glowIntensity}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.glowIntensity}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('glowIntensity', v)}
                />
                <InspectorSlider
                  label="Z-Depth"
                  value={params.depth}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.depth}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('depth', v)}
                />
              </div>
            </InspectorSection>
          </>
        )}

        {activeTab === 'layers' && (
          <>
            <InspectorSection
              title="Layer Mix & Visibility"
              icon={<Layers className="w-3.5 h-3.5" />}
              isOpen={openSections.layerStack}
              onToggle={() => toggleSection('layerStack')}
              rightAction={
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    commitParamsMutation((prev) => ({
                      ...prev,
                      layerConfig: { ...DEFAULT_LAYER_CONFIG },
                    }));
                  }}
                  className="text-[10px] font-medium cursor-pointer hover:opacity-100 opacity-80 transition-opacity"
                  style={{ color: 'var(--hg-accent)' }}
                >
                  Reset 100%
                </button>
              }
            >
              <div className="space-y-1.5">
                {LAYER_LABELS.map((item) => {
                  const val = layers[item.key];
                  const visible = val > 0;
                  return (
                    <div
                      key={item.key}
                      className="hg-bevel px-2.5 py-2 rounded-lg border space-y-1.5"
                      style={{
                        borderColor: 'var(--hg-line)',
                        backgroundColor: 'var(--hg-surface)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => updateLayer(item.key, visible ? 0 : 100)}
                            title={visible ? 'Hide layer' : 'Show layer'}
                            className={cn(
                              'p-1 rounded-md border cursor-pointer transition-colors shrink-0',
                              visible ? 'hg-bevel-raised' : 'hg-bevel-well opacity-60'
                            )}
                            style={{
                              borderColor: 'var(--hg-line)',
                              color: visible ? 'var(--hg-fg)' : 'var(--hg-muted-fg)',
                            }}
                          >
                            {visible ? (
                              <Eye className="w-3 h-3" />
                            ) : (
                              <EyeOff className="w-3 h-3" />
                            )}
                          </button>
                          <span
                            className="shrink-0"
                            style={{ color: visible ? 'var(--hg-accent)' : 'var(--hg-muted-fg)' }}
                          >
                            {item.icon}
                          </span>
                          <span
                            className="text-[11px] font-medium truncate"
                            style={{ color: visible ? 'var(--hg-fg)' : 'var(--hg-muted-fg)' }}
                          >
                            {item.label}
                          </span>
                        </div>
                        <span
                          className="text-[11px] font-mono tabular-nums font-semibold shrink-0"
                          style={{ color: 'var(--hg-fg)' }}
                        >
                          {val}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) => updateLayer(item.key, Number(e.target.value))}
                        className="hg-slider w-full"
                      />
                    </div>
                  );
                })}
              </div>
            </InspectorSection>

            <InspectorSection
              title="Smart Clear Zone (Copy Space)"
              icon={<Scan className="w-3.5 h-3.5" />}
              isOpen={openSections.clearZone}
              onToggle={() => toggleSection('clearZone')}
              rightAction={
                clearZone.preset !== 'none' ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateClearZone({ preset: 'none' });
                    }}
                    className="text-[10px] font-semibold cursor-pointer hover:opacity-100 opacity-80 transition-opacity"
                    style={{ color: 'var(--hg-accent)' }}
                  >
                    Clear
                  </button>
                ) : undefined
              }
            >
              <div className="space-y-1">
                <label
                  className="text-[11px] font-medium block"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  Copy-Space Zone Position
                </label>
                <InspectorSelect
                  icon={<Scan className="w-3.5 h-3.5" />}
                  value={clearZone.preset}
                  onChange={(v) => updateClearZone({ preset: v as ClearZonePreset })}
                  ariaLabel="Copy-Space Zone Position"
                >
                  {CLEAR_ZONE_PRESETS.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </InspectorSelect>
              </div>

              {clearZone.preset !== 'none' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <InspectorSlider
                    label="Clear Strength"
                    value={clearZone.strength}
                    defaultValue={88}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => updateClearZone({ strength: v })}
                  />
                  <InspectorSlider
                    label="Edge Feather"
                    value={clearZone.feather}
                    defaultValue={45}
                    min={10}
                    max={90}
                    unit="%"
                    onChange={(v) => updateClearZone({ feather: v })}
                  />
                </div>
              )}
            </InspectorSection>

            <InspectorSection
              title="Erase & Replace Masks"
              icon={<Eraser className="w-3.5 h-3.5" />}
              isOpen={openSections.masks}
              onToggle={() => toggleSection('masks')}
              rightAction={
                eraseMasks.length > 0 ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearAllMasks();
                    }}
                    className="text-[10px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer transition-colors"
                  >
                    Clear ({eraseMasks.length})
                  </button>
                ) : undefined
              }
            >
              <div className="space-y-1">
                <label
                  className="text-[11px] font-medium block"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  Mask Action Mode
                </label>
                <InspectorSelect
                  icon={<PaintBucket className="w-3.5 h-3.5" />}
                  value={maskMode}
                  onChange={(v) => onMaskModeChange(v as MaskActionMode)}
                  ariaLabel="Mask Action Mode"
                >
                  <option value="erase">Erase to Base Layer</option>
                  <option value="patch-color">Color Fill Patch</option>
                  <option value="patch-blur">Soft Blur Patch</option>
                </InspectorSelect>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onToolChange(activeTool === 'brush' ? 'focal' : 'brush')}
                  className={cn(
                    'h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap',
                    activeTool === 'brush'
                      ? maskMode === 'erase'
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : ''
                      : 'hg-bevel-raised hover:brightness-110'
                  )}
                  style={
                    activeTool === 'brush'
                      ? maskMode === 'erase'
                        ? undefined
                        : {
                            backgroundColor: 'var(--hg-accent)',
                            borderColor: 'var(--hg-accent)',
                            color: 'var(--hg-accent-ink)',
                          }
                      : {
                          borderColor: 'var(--hg-line)',
                          color: 'var(--hg-fg)',
                        }
                  }
                >
                  <Eraser className="w-3.5 h-3.5" />
                  {maskMode === 'erase' ? 'Erase Brush' : 'Patch Brush'}
                </button>
                <button
                  type="button"
                  onClick={() => onToolChange(activeTool === 'box' ? 'focal' : 'box')}
                  className={cn(
                    'h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap',
                    activeTool === 'box'
                      ? maskMode === 'erase'
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : ''
                      : 'hg-bevel-raised hover:brightness-110'
                  )}
                  style={
                    activeTool === 'box'
                      ? maskMode === 'erase'
                        ? undefined
                        : {
                            backgroundColor: 'var(--hg-accent)',
                            borderColor: 'var(--hg-accent)',
                            color: 'var(--hg-accent-ink)',
                          }
                      : {
                          borderColor: 'var(--hg-line)',
                          color: 'var(--hg-fg)',
                        }
                  }
                >
                  <SquareDashedMousePointer className="w-3.5 h-3.5" />
                  {maskMode === 'erase' ? 'Box Remove' : 'Box Patch'}
                </button>
              </div>

              {(activeTool === 'brush' || activeTool === 'box') && (
                <div
                  className={cn(
                    'p-2.5 rounded-lg border space-y-2',
                    maskMode === 'erase' ? 'bg-rose-500/10 border-rose-500/35' : 'hg-bevel-well'
                  )}
                  style={
                    maskMode === 'erase'
                      ? undefined
                      : {
                          borderColor: 'var(--hg-accent)',
                          backgroundColor: 'var(--hg-surface)',
                        }
                  }
                >
                  {activeTool === 'brush' && (
                    <InspectorSlider
                      label="Brush Size"
                      value={Math.round(brushRadius * 100)}
                      defaultValue={5}
                      min={1}
                      max={18}
                      unit="%"
                      onChange={(v) => onBrushRadiusChange(v / 100)}
                    />
                  )}
                  <InspectorSlider
                    label="Mask Feather"
                    value={brushFeather}
                    defaultValue={55}
                    min={5}
                    max={100}
                    unit="%"
                    onChange={onBrushFeatherChange}
                  />
                  {maskMode !== 'erase' && (
                    <div
                      className="space-y-2 pt-1.5 border-t"
                      style={{ borderColor: 'var(--hg-line-soft)' }}
                    >
                      <InspectorSlider
                        label="Patch Strength"
                        value={maskPatchOpacity}
                        defaultValue={92}
                        min={15}
                        max={100}
                        unit="%"
                        onChange={onMaskPatchOpacityChange}
                      />
                      {maskMode === 'patch-color' && (
                        <label
                          className="flex items-center justify-between text-[11px] font-medium cursor-pointer"
                          style={{ color: 'var(--hg-fg)' }}
                        >
                          <span>Fill / Replace Color</span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="font-mono text-[10px] uppercase"
                              style={{ color: 'var(--hg-muted-fg)' }}
                            >
                              {maskPatchColor}
                            </span>
                            <input
                              type="color"
                              value={maskPatchColor}
                              onChange={(e) => onMaskPatchColorChange(e.target.value)}
                              className="w-6 h-5 rounded border cursor-pointer bg-transparent p-0"
                              style={{ borderColor: 'var(--hg-line)' }}
                            />
                          </div>
                        </label>
                      )}
                    </div>
                  )}
                </div>
              )}

              {eraseMasks.length > 0 && (
                <div className="hg-scrollbar space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                  {eraseMasks.map((mask: EraseMaskRegion, idx: number) => {
                    const effectiveMode = mask.mode || 'erase';
                    return (
                      <div
                        key={mask.id}
                        className="hg-bevel px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 text-[11px]"
                        style={{
                          borderColor: 'var(--hg-line)',
                          backgroundColor: 'var(--hg-surface)',
                        }}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleMask(mask.id)}
                            className="cursor-pointer shrink-0 hover:opacity-100 opacity-80"
                            style={{ color: mask.enabled ? 'var(--hg-accent)' : 'var(--hg-muted-fg)' }}
                            title={mask.enabled ? 'Disable mask' : 'Enable mask'}
                          >
                            {mask.enabled ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <span
                            className={cn(
                              'font-medium truncate',
                              !mask.enabled && 'opacity-45 line-through'
                            )}
                            style={{ color: 'var(--hg-fg)' }}
                          >
                            {mask.kind === 'brush' ? 'Brush' : 'Box'} #{idx + 1}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <select
                            value={effectiveMode}
                            onChange={(e) =>
                              updateMask(mask.id, {
                                mode: e.target.value as MaskActionMode,
                                patchColor: mask.patchColor || maskPatchColor,
                                patchOpacity: mask.patchOpacity ?? maskPatchOpacity,
                              })
                            }
                            aria-label="Mask action mode"
                            className="hg-bevel-well px-1.5 py-0.5 border rounded-md text-[10px] font-medium focus:outline-none"
                            style={{
                              borderColor: 'var(--hg-line)',
                              backgroundColor: 'var(--hg-surface-2)',
                              color: 'var(--hg-fg)',
                            }}
                          >
                            <option value="erase">Erase</option>
                            <option value="patch-color">Color</option>
                            <option value="patch-blur">Blur</option>
                          </select>
                          {mask.kind === 'rect' && (
                            <button
                              type="button"
                              onClick={() => onConvertMaskToElement(mask.id, 'glass-panel')}
                              title="Replace box area with editable element"
                              className="p-1 rounded-md cursor-pointer hover:opacity-100 opacity-75 transition-opacity"
                              style={{ color: 'var(--hg-accent)' }}
                            >
                              <Replace className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteMask(mask.id)}
                            className="p-1 hover:text-rose-400 cursor-pointer transition-colors"
                            style={{ color: 'var(--hg-muted-fg)' }}
                            title="Remove mask"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </InspectorSection>

            <InspectorSection
              title="Overlay Elements Studio"
              icon={<Shapes className="w-3.5 h-3.5" />}
              isOpen={openSections.elements}
              onToggle={() => toggleSection('elements')}
              rightLabel={customElements.length > 0 ? `${customElements.length} active` : undefined}
            >
              <div className="grid grid-cols-4 gap-1.5">
                {ELEMENT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.type}
                    type="button"
                    onClick={() => addCustomElement(tpl)}
                    title={`Add ${tpl.label}`}
                    className="hg-bevel-raised py-2 px-1 rounded-lg border text-[10px] font-medium flex flex-col items-center justify-center gap-1 cursor-pointer transition-all hover:brightness-110"
                    style={{
                      borderColor: 'var(--hg-line)',
                      color: 'var(--hg-fg)',
                    }}
                  >
                    <span className="opacity-85" style={{ color: 'var(--hg-accent)' }}>
                      {tpl.icon}
                    </span>
                    <span className="truncate w-full text-center px-0.5">{tpl.label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowShapeDrawer((v) => !v)}
                  className="hg-bevel-raised w-full h-9 px-3 rounded-lg border flex items-center justify-between text-[11px] font-semibold cursor-pointer transition-all hover:brightness-110"
                  style={{
                    borderColor: 'var(--hg-line)',
                    color: 'var(--hg-fg)',
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Shapes className="w-3.5 h-3.5" style={{ color: 'var(--hg-accent)' }} />
                    Icon &amp; Geo Shapes Library ({BADGE_SHAPES.length})
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 transition-transform',
                      showShapeDrawer && 'rotate-180'
                    )}
                    style={{ color: 'var(--hg-muted-fg)' }}
                  />
                </button>

                {showShapeDrawer && (
                  <div
                    className="hg-bevel-well p-2 rounded-lg border space-y-2"
                    style={{
                      borderColor: 'var(--hg-line)',
                      backgroundColor: 'var(--hg-surface)',
                    }}
                  >
                    <div className="grid grid-cols-[1fr_1fr] gap-1.5">
                      <InspectorSelect
                        icon={<Shapes className="w-3.5 h-3.5" />}
                        value={shapeFilter}
                        onChange={(v) => setShapeFilter(v as ShapeFilterGroup)}
                        ariaLabel="Filter icon shapes"
                      >
                        {shapeFilterOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </InspectorSelect>
                      <div className="relative">
                        <Search
                          className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: 'var(--hg-muted-fg)' }}
                        />
                        <input
                          type="text"
                          value={shapeSearch}
                          onChange={(e) => setShapeSearch(e.target.value)}
                          placeholder="Search shapes..."
                          className="hg-bevel-well w-full h-9 pl-8 pr-2.5 border rounded-lg text-[11px] focus:outline-none"
                          style={{
                            borderColor: 'var(--hg-line)',
                            backgroundColor: 'var(--hg-surface-2)',
                            color: 'var(--hg-fg)',
                          }}
                        />
                      </div>
                    </div>

                    <div
                      className="hg-scrollbar grid grid-cols-6 gap-1 max-h-44 overflow-y-auto p-1 border rounded-lg"
                      style={{
                        borderColor: 'var(--hg-line)',
                        backgroundColor: 'var(--hg-surface-2)',
                      }}
                    >
                      {filteredBadgeShapes.map((shape) => (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => addBadgeShapeElement(shape)}
                          title={`Add ${shape.label}`}
                          aria-label={`Add ${shape.label}`}
                          className="hg-bevel-raised aspect-square p-1.5 rounded-md border flex items-center justify-center cursor-pointer transition-all hover:brightness-125"
                          style={{
                            borderColor: 'var(--hg-line)',
                            color: 'var(--hg-fg)',
                          }}
                        >
                          <svg viewBox="-50 -50 100 100" className="w-full h-full fill-current">
                            <path d={getBadgeShapeSvgPath(shape.id)} fillRule="evenodd" />
                          </svg>
                        </button>
                      ))}
                      {filteredBadgeShapes.length === 0 && (
                        <div
                          className="col-span-6 py-4 text-center text-[11px]"
                          style={{ color: 'var(--hg-muted-fg)' }}
                        >
                          No shapes matching &ldquo;{shapeSearch}&rdquo;
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {customElements.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="hg-scrollbar space-y-1 max-h-36 overflow-y-auto pr-0.5">
                    {customElements.map((el, idx) => {
                      const isSel = activeElement?.id === el.id;
                      return (
                        <div
                          key={el.id}
                          onClick={() => {
                            onSelectElementId(el.id);
                            onToolChange('element');
                          }}
                          className={cn(
                            'px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 text-[11px] cursor-pointer transition-colors',
                            isSel ? 'hg-bevel-raised' : 'hg-bevel hover:brightness-105'
                          )}
                          style={{
                            borderColor: isSel ? 'var(--hg-accent)' : 'var(--hg-line)',
                            backgroundColor: isSel ? 'var(--hg-surface-2)' : 'var(--hg-surface)',
                            color: 'var(--hg-fg)',
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full border shrink-0"
                              style={{
                                backgroundColor: el.color,
                                borderColor: 'var(--hg-line)',
                              }}
                            />
                            <span
                              className={cn(
                                'font-medium truncate',
                                !el.enabled && 'opacity-45 line-through'
                              )}
                            >
                              {el.label}
                            </span>
                          </div>
                          <div
                            className="flex items-center gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveElementOrder(el.id, -1)}
                              className="p-1 disabled:opacity-25 cursor-pointer hover:opacity-100 opacity-75"
                              style={{ color: 'var(--hg-muted-fg)' }}
                              title="Send backward"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === customElements.length - 1}
                              onClick={() => moveElementOrder(el.id, 1)}
                              className="p-1 disabled:opacity-25 cursor-pointer hover:opacity-100 opacity-75"
                              style={{ color: 'var(--hg-muted-fg)' }}
                              title="Bring forward"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateElement(el.id, { enabled: !el.enabled })}
                              className="p-1 cursor-pointer hover:opacity-100 opacity-75"
                              style={{ color: el.enabled ? 'var(--hg-accent)' : 'var(--hg-muted-fg)' }}
                              title={el.enabled ? 'Hide element' : 'Show element'}
                            >
                              {el.enabled ? (
                                <Eye className="w-3 h-3" />
                              ) : (
                                <EyeOff className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateElement(el)}
                              className="p-1 cursor-pointer hover:opacity-100 opacity-75"
                              style={{ color: 'var(--hg-muted-fg)' }}
                              title="Duplicate element"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeElement(el.id)}
                              className="p-1 cursor-pointer hover:text-rose-400 transition-colors"
                              style={{ color: 'var(--hg-muted-fg)' }}
                              title="Delete element"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {activeElement && (
                    <div
                      className="hg-bevel-well p-2.5 rounded-lg border space-y-2.5"
                      style={{
                        borderColor: 'var(--hg-line)',
                        backgroundColor: 'var(--hg-surface)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <select
                            value={
                              activeElement.type === 'badge-shape'
                                ? `badge:${activeElement.shapeId || 'sunburst-28'}`
                                : activeElement.type
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.startsWith('badge:')) {
                                const nextShapeId = val.slice(6) as BadgeShapeId;
                                const shapeDef = BADGE_SHAPES.find((s) => s.id === nextShapeId);
                                updateElement(activeElement.id, {
                                  type: 'badge-shape',
                                  shapeId: nextShapeId,
                                  label: shapeDef ? shapeDef.label : activeElement.label,
                                });
                                return;
                              }
                              const nextType = val as CustomElementType;
                              const tpl = ELEMENT_TEMPLATES.find((t) => t.type === nextType);
                              updateElement(activeElement.id, {
                                type: nextType,
                                shapeId: undefined,
                                label: tpl ? tpl.label : activeElement.label,
                              });
                            }}
                            aria-label="Change element shape"
                            className="hg-bevel-well w-full h-8 pl-2.5 pr-7 border rounded-md text-[11px] font-medium appearance-none focus:outline-none"
                            style={{
                              borderColor: 'var(--hg-line)',
                              backgroundColor: 'var(--hg-surface-2)',
                              color: 'var(--hg-fg)',
                            }}
                          >
                            <optgroup label="Studio Elements">
                              {ELEMENT_TEMPLATES.map((t) => (
                                <option key={t.type} value={t.type}>
                                  Shape: {t.label}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={`Icon & Geo Shapes (${BADGE_SHAPES.length})`}>
                              {BADGE_SHAPES.map((s) => (
                                <option key={s.id} value={`badge:${s.id}`}>
                                  Icon: {s.label}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                          <ChevronDown
                            className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
                            style={{ color: 'var(--hg-muted-fg)' }}
                          />
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(activeElement.id, { flipX: !activeElement.flipX })
                            }
                            aria-pressed={Boolean(activeElement.flipX)}
                            title="Flip element horizontally"
                            className={cn(
                              'p-1.5 border rounded-md cursor-pointer transition-colors',
                              activeElement.flipX ? '' : 'hg-bevel-raised hover:brightness-110'
                            )}
                            style={
                              activeElement.flipX
                                ? {
                                    backgroundColor: 'var(--hg-accent)',
                                    borderColor: 'var(--hg-accent)',
                                    color: 'var(--hg-accent-ink)',
                                  }
                                : {
                                    borderColor: 'var(--hg-line)',
                                    color: 'var(--hg-fg)',
                                  }
                            }
                          >
                            <FlipHorizontal className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(activeElement.id, { flipY: !activeElement.flipY })
                            }
                            aria-pressed={Boolean(activeElement.flipY)}
                            title="Flip element vertically"
                            className={cn(
                              'p-1.5 border rounded-md cursor-pointer transition-colors',
                              activeElement.flipY ? '' : 'hg-bevel-raised hover:brightness-110'
                            )}
                            style={
                              activeElement.flipY
                                ? {
                                    backgroundColor: 'var(--hg-accent)',
                                    borderColor: 'var(--hg-accent)',
                                    color: 'var(--hg-accent-ink)',
                                  }
                                : {
                                    borderColor: 'var(--hg-line)',
                                    color: 'var(--hg-fg)',
                                  }
                            }
                          >
                            <FlipVertical className="w-3 h-3" />
                          </button>
                          <input
                            type="color"
                            value={activeElement.color}
                            onChange={(e) =>
                              updateElement(activeElement.id, { color: e.target.value })
                            }
                            title="Element color"
                            className="w-7 h-7 rounded-md border cursor-pointer bg-transparent p-0"
                            style={{ borderColor: 'var(--hg-line)' }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <InspectorSlider
                          label="Pos X"
                          value={Math.round(activeElement.x * 100)}
                          defaultValue={50}
                          min={0}
                          max={100}
                          unit="%"
                          onChange={(v) => updateElement(activeElement.id, { x: v / 100 })}
                        />
                        <InspectorSlider
                          label="Pos Y"
                          value={Math.round(activeElement.y * 100)}
                          defaultValue={50}
                          min={0}
                          max={100}
                          unit="%"
                          onChange={(v) => updateElement(activeElement.id, { y: v / 100 })}
                        />
                        <InspectorSlider
                          label="Size"
                          value={Math.round(activeElement.size * 100)}
                          defaultValue={26}
                          min={4}
                          max={90}
                          unit="%"
                          onChange={(v) => updateElement(activeElement.id, { size: v / 100 })}
                        />
                        <InspectorSlider
                          label="Aspect"
                          value={Math.round(activeElement.aspect * 100)}
                          defaultValue={100}
                          min={30}
                          max={300}
                          unit="%"
                          onChange={(v) => updateElement(activeElement.id, { aspect: v / 100 })}
                        />
                      </div>

                      <InspectorSlider
                        label="Rotation"
                        value={Math.round(activeElement.rotation)}
                        defaultValue={0}
                        min={-180}
                        max={180}
                        unit="°"
                        onChange={(v) => updateElement(activeElement.id, { rotation: v })}
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <InspectorSlider
                          label="Opacity"
                          value={Math.round(activeElement.opacity)}
                          defaultValue={75}
                          min={0}
                          max={100}
                          unit="%"
                          onChange={(v) => updateElement(activeElement.id, { opacity: v })}
                        />
                        <InspectorSlider
                          label="Soft Blur"
                          value={Math.round(activeElement.blur)}
                          defaultValue={12}
                          min={0}
                          max={100}
                          unit="px"
                          onChange={(v) => updateElement(activeElement.id, { blur: v })}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </InspectorSection>
          </>
        )}

        {activeTab === 'color' && (
          <>
            <InspectorSection
              title="Live Palette Swatches"
              icon={<Palette className="w-3.5 h-3.5" />}
              isOpen={openSections.swatches}
              onToggle={() => toggleSection('swatches')}
              rightAction={
                params.colorStyle === 'Custom Palette' || params.useCustomBaseColor ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      commitParamsMutation((prev) => ({
                        ...prev,
                        colorStyle: 'Random / Procedural',
                        useCustomBaseColor: false,
                      }));
                    }}
                    className="text-[10px] font-semibold cursor-pointer hover:opacity-100 opacity-80 transition-opacity"
                    style={{ color: 'var(--hg-accent)' }}
                  >
                    Restore Auto
                  </button>
                ) : undefined
              }
            >
              <div className="grid grid-cols-5 gap-1.5">
                {(
                  [
                    ['base', 'Base'],
                    ['primary', 'Primary'],
                    ['secondary', 'Second'],
                    ['accent', 'Accent'],
                    ['highlight', 'High'],
                  ] as const
                ).map(([slot, label]) => (
                  <label
                    key={slot}
                    className="hg-bevel flex flex-col items-center gap-1 p-1.5 rounded-lg border cursor-pointer transition-all hover:brightness-110"
                    style={{
                      borderColor: 'var(--hg-line)',
                      backgroundColor: 'var(--hg-surface)',
                    }}
                    title={`Customize ${label} (${livePalette[slot]})`}
                  >
                    <input
                      type="color"
                      value={livePalette[slot]}
                      onChange={(e) => onSwatchChange(slot, e.target.value)}
                      className="w-8 h-7 rounded-md border cursor-pointer bg-transparent p-0"
                      style={{ borderColor: 'var(--hg-line)' }}
                    />
                    <span className="text-[10px] font-medium" style={{ color: 'var(--hg-fg)' }}>
                      {label}
                    </span>
                    <span
                      className="text-[9px] font-mono uppercase tabular-nums"
                      style={{ color: 'var(--hg-muted-fg)' }}
                    >
                      {livePalette[slot].slice(1)}
                    </span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={params.transparentBackground}
                  onClick={() => updateParam('transparentBackground', !params.transparentBackground)}
                  className="hg-bevel-raised h-9 flex items-center justify-between gap-2 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-all hover:brightness-110"
                  style={{
                    borderColor: params.transparentBackground
                      ? 'var(--hg-accent)'
                      : 'var(--hg-line)',
                    color: 'var(--hg-fg)',
                  }}
                  title={
                    supportsTransparency
                      ? 'Active style supports transparent PNG/WebP output.'
                      : 'Opaque surface style fills the full frame.'
                  }
                >
                  <span className="truncate">Transparent BG</span>
                  <span
                    className="hg-switch-led"
                    data-on={params.transparentBackground ? 'true' : 'false'}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => updateParam('invertColors', !params.invertColors)}
                  aria-pressed={Boolean(params.invertColors)}
                  className={cn(
                    'h-9 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all',
                    params.invertColors ? '' : 'hg-bevel-raised hover:brightness-110'
                  )}
                  style={
                    params.invertColors
                      ? {
                          backgroundColor: 'var(--hg-accent)',
                          borderColor: 'var(--hg-accent)',
                          color: 'var(--hg-accent-ink)',
                        }
                      : {
                          borderColor: 'var(--hg-line)',
                          color: 'var(--hg-fg)',
                        }
                  }
                >
                  <Contrast className="w-3.5 h-3.5" />
                  <span>{params.invertColors ? 'Inverted' : 'Invert Polarity'}</span>
                </button>
              </div>
            </InspectorSection>

            <InspectorSection
              title="Tone & Color Grading"
              icon={<Contrast className="w-3.5 h-3.5" />}
              isOpen={openSections.grading}
              onToggle={() => toggleSection('grading')}
            >
              <div className="space-y-3">
                <InspectorSlider
                  label="Saturation"
                  icon={<Droplet className="w-3 h-3" />}
                  value={params.saturation}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.saturation}
                  min={0}
                  max={200}
                  unit="%"
                  onChange={(v) => updateParam('saturation', v)}
                />
                <InspectorSlider
                  label="Hue Shift"
                  icon={<Palette className="w-3 h-3" />}
                  value={params.hueShift}
                  defaultValue={DEFAULT_TECH_BG_PARAMS.hueShift}
                  min={-180}
                  max={180}
                  unit="°"
                  onChange={(v) => updateParam('hueShift', v)}
                />
                <InspectorSlider
                  label="Temperature (Warmth)"
                  icon={<Thermometer className="w-3 h-3" />}
                  value={params.warmth ?? 0}
                  defaultValue={0}
                  min={-50}
                  max={50}
                  unit=""
                  onChange={(v) => updateParam('warmth', v)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <InspectorSlider
                    label="Contrast"
                    value={params.contrast}
                    defaultValue={DEFAULT_TECH_BG_PARAMS.contrast}
                    min={50}
                    max={160}
                    unit="%"
                    onChange={(v) => updateParam('contrast', v)}
                  />
                  <InspectorSlider
                    label="Brightness"
                    value={params.brightness}
                    defaultValue={DEFAULT_TECH_BG_PARAMS.brightness}
                    min={60}
                    max={140}
                    unit="%"
                    onChange={(v) => updateParam('brightness', v)}
                  />
                  <InspectorSlider
                    label="Film Grain"
                    value={params.grain}
                    defaultValue={DEFAULT_TECH_BG_PARAMS.grain}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => updateParam('grain', v)}
                  />
                  <InspectorSlider
                    label="Vignette"
                    value={params.vignette}
                    defaultValue={DEFAULT_TECH_BG_PARAMS.vignette}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => updateParam('vignette', v)}
                  />
                </div>
              </div>
            </InspectorSection>
          </>
        )}

        {activeTab === 'export' && (
          <>
            <InspectorSection
              title="Commercial Batch Queue"
              icon={<Package className="w-3.5 h-3.5" />}
              isOpen={openSections.batch}
              onToggle={() => toggleSection('batch')}
            >
              <div className="grid grid-cols-4 gap-1.5">
                {[5, 10, 20, 50].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    disabled={batchActive}
                    onClick={() => onRunBatch(qty)}
                    className="hg-bevel-raised h-9 rounded-lg border text-xs font-semibold font-mono tabular-nums transition-all cursor-pointer disabled:opacity-50 hover:brightness-115"
                    style={{
                      borderColor: 'var(--hg-line)',
                      color: 'var(--hg-fg)',
                    }}
                  >
                    +{qty}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-24 shrink-0">
                  <Hash
                    className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--hg-muted-fg)' }}
                  />
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={customBatchQty}
                    onChange={(e) =>
                      onCustomBatchQtyChange(
                        Math.max(1, Math.min(200, Number(e.target.value) || 1))
                      )
                    }
                    aria-label="Custom batch count"
                    className="hg-bevel-well w-full h-9 pl-7 pr-2 border rounded-lg text-xs font-mono tabular-nums focus:outline-none"
                    style={{
                      borderColor: 'var(--hg-line)',
                      backgroundColor: 'var(--hg-surface-2)',
                      color: 'var(--hg-fg)',
                    }}
                  />
                </div>
                <button
                  type="button"
                  disabled={batchActive}
                  onClick={() => onRunBatch(customBatchQty)}
                  className="flex-1 h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--hg-fg)',
                    color: 'var(--hg-bg)',
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Generate Batch ({customBatchQty})
                </button>
              </div>
            </InspectorSection>

            <InspectorSection
              title="Export Output Settings"
              icon={<Download className="w-3.5 h-3.5" />}
              isOpen={openSections.export}
              onToggle={() => toggleSection('export')}
            >
              <div className="space-y-1">
                <label
                  className="text-[11px] font-medium block"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  File Format
                </label>
                <InspectorSelect
                  icon={<FileImage className="w-3.5 h-3.5" />}
                  value={exportSettings.format}
                  onChange={(v) =>
                    onExportSettingsChange((s) => ({ ...s, format: v as ExportFormat }))
                  }
                  ariaLabel="Export File Format"
                >
                  <option value="png">PNG — Lossless (+ Alpha Transparency)</option>
                  <option value="jpeg">JPEG — High Quality Photography</option>
                  <option value="webp">WebP — Optimized Modern Web</option>
                </InspectorSelect>
              </div>

              {exportSettings.format !== 'png' && (
                <InspectorSlider
                  label={`${exportSettings.format.toUpperCase()} Quality`}
                  value={exportSettings.quality}
                  defaultValue={94}
                  min={60}
                  max={100}
                  unit="%"
                  onChange={(v) => onExportSettingsChange((s) => ({ ...s, quality: v }))}
                />
              )}

              <div className="space-y-1">
                <label
                  className="text-[11px] font-medium block"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  Filename Prefix
                </label>
                <input
                  type="text"
                  value={exportSettings.filenamePrefix}
                  onChange={(e) =>
                    onExportSettingsChange((s) => ({ ...s, filenamePrefix: e.target.value }))
                  }
                  placeholder="bg-studio"
                  className="hg-bevel-well w-full h-9 px-3 border rounded-lg text-xs font-mono focus:outline-none"
                  style={{
                    borderColor: 'var(--hg-line)',
                    backgroundColor: 'var(--hg-surface-2)',
                    color: 'var(--hg-fg)',
                  }}
                />
              </div>

              <button
                type="button"
                disabled={exportActive}
                onClick={onExportFullRes}
                className="w-full h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--hg-accent)',
                  color: 'var(--hg-accent-ink)',
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Export {exportSettings.format.toUpperCase()} ({targetDims.width}×{targetDims.height})
              </button>
            </InspectorSection>
          </>
        )}
      </div>
    </aside>
  );
}

function InspectorSection({
  title,
  icon,
  isOpen,
  onToggle,
  rightLabel,
  rightAction,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  rightLabel?: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-3.5" style={{ borderColor: 'var(--hg-line-soft)' }}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer group"
        >
          <span
            className="transition-colors shrink-0"
            style={{ color: 'var(--hg-muted-fg)' }}
          >
            {icon}
          </span>
          <span
            className="text-[11px] font-semibold tracking-tight truncate transition-colors"
            style={{ color: 'var(--hg-fg)' }}
          >
            {title}
          </span>
          {rightLabel && (
            <span
              className="text-[10px] font-mono tabular-nums shrink-0"
              style={{ color: 'var(--hg-muted-fg)' }}
            >
              {rightLabel}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {rightAction}
          <button
            type="button"
            onClick={onToggle}
            aria-label={isOpen ? `Collapse ${title}` : `Expand ${title}`}
            className="p-0.5 cursor-pointer hover:opacity-80"
            style={{ color: 'var(--hg-muted-fg)' }}
          >
            <ChevronDown
              className={cn(
                'w-3.5 h-3.5 transition-transform duration-150',
                isOpen && 'rotate-180'
              )}
            />
          </button>
        </div>
      </div>

      {isOpen && <div className="pt-3 space-y-2.5">{children}</div>}
    </div>
  );
}

function InspectorSelect({
  icon,
  value,
  onChange,
  ariaLabel,
  mono,
  children,
}: {
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  mono?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <span
        className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center"
        style={{ color: 'var(--hg-muted-fg)' }}
      >
        {icon}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={cn(
          'hg-bevel-well w-full h-9 pl-8 pr-7 border rounded-lg text-[11.5px] font-medium appearance-none cursor-pointer transition-colors focus:outline-none truncate',
          mono && 'font-mono'
        )}
        style={{
          borderColor: 'var(--hg-line)',
          color: 'var(--hg-fg)',
          backgroundColor: 'var(--hg-surface-2)',
        }}
      >
        {children}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ color: 'var(--hg-muted-fg)' }}
      />
    </div>
  );
}

function InspectorSlider({
  label,
  icon,
  value,
  defaultValue,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  icon?: React.ReactNode;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  unit: string;
  onChange: (val: number) => void;
}) {
  const isModified = value !== defaultValue;
  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex items-center justify-between gap-1 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          {icon && (
            <span className="shrink-0" style={{ color: 'var(--hg-muted-fg)' }}>
              {icon}
            </span>
          )}
          <span className="font-medium truncate" style={{ color: 'var(--hg-muted-fg)' }}>
            {label}
          </span>
          {isModified && (
            <button
              type="button"
              onClick={() => onChange(defaultValue)}
              title={`Reset ${label} to ${defaultValue}${unit}`}
              className="p-0.5 cursor-pointer shrink-0 hover:opacity-100 opacity-75 transition-opacity"
              style={{ color: 'var(--hg-accent)' }}
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
        <span
          className="font-mono tabular-nums font-semibold shrink-0"
          style={{ color: 'var(--hg-fg)' }}
        >
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="hg-slider w-full"
      />
    </div>
  );
}
