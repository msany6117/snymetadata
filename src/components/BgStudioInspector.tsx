import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Layers,
  Package,
  Palette,
  Plus,
  Replace,
  RotateCcw,
  Sliders,
  SquareDashedMousePointer,
  Trash2,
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

export type InspectorTab = 'structure' | 'layers' | 'color' | 'export';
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
  onSwatchChange: (slot: 'base' | 'primary' | 'secondary' | 'accent' | 'highlight', hex: string) => void;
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
}

const LAYER_LABELS: Array<{ key: keyof LayerOpacityConfig; label: string }> = [
  { key: 'atmosphere', label: 'Atmosphere & Base' },
  { key: 'structure', label: 'Core Geometry / Mesh' },
  { key: 'lighting', label: 'Volumetric Lighting' },
  { key: 'texture', label: 'Film Grain & Vignette' },
];

const CLEAR_ZONE_PRESETS: Array<{ id: ClearZonePreset; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'left', label: 'Left Space' },
  { id: 'right', label: 'Right Space' },
  { id: 'center', label: 'Center' },
  { id: 'top', label: 'Top Header' },
  { id: 'bottom', label: 'Bottom' },
];

const ELEMENT_TEMPLATES: Array<{ type: CustomElementType; label: string; defaults: Partial<CustomOverlayElement> }> = [
  {
    type: 'glow-orb',
    label: 'Glow Orb',
    defaults: { size: 0.28, aspect: 1, opacity: 70, blur: 36, rotation: 0 },
  },
  {
    type: 'glass-panel',
    label: 'Glass Card',
    defaults: { size: 0.34, aspect: 1.45, opacity: 82, blur: 18, rotation: -6 },
  },
  {
    type: 'ring',
    label: 'Accent Ring',
    defaults: { size: 0.26, aspect: 1, opacity: 75, blur: 0, rotation: 0 },
  },
  {
    type: 'circle',
    label: 'Solid Disc',
    defaults: { size: 0.2, aspect: 1, opacity: 65, blur: 0, rotation: 0 },
  },
  {
    type: 'pill',
    label: 'Pill Capsule',
    defaults: { size: 0.16, aspect: 2.2, opacity: 72, blur: 0, rotation: -18 },
  },
  {
    type: 'light-beam',
    label: 'Light Beam',
    defaults: { size: 0.32, aspect: 2.6, opacity: 62, blur: 40, rotation: -28 },
  },
  {
    type: 'starburst',
    label: 'Starburst',
    defaults: { size: 0.28, aspect: 1, opacity: 85, blur: 0, rotation: 15 },
  },
  {
    type: 'grid-frame',
    label: 'Tech Frame',
    defaults: { size: 0.36, aspect: 1.4, opacity: 78, blur: 0, rotation: 0 },
  },
];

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
}: BgStudioInspectorProps) {
  const [showShapeDrawer, setShowShapeDrawer] = React.useState(false);
  const [shapeFilter, setShapeFilter] = React.useState<
    'all' | 'burst' | 'geometric' | 'sacred' | 'swiss' | 'techmark' | 'y2k' | 'acid' | 'marble' | 'techwire'
  >('all');

  const filteredBadgeShapes = React.useMemo(() => {
    if (shapeFilter === 'all') return BADGE_SHAPES;
    if (shapeFilter === 'burst') {
      return BADGE_SHAPES.filter(
        (s) => s.group === 'sunburst' || s.group === 'seal' || s.group === 'cloud' || s.group === 'flare'
      );
    }
    return BADGE_SHAPES.filter((s) => s.group === shapeFilter);
  }, [shapeFilter]);

  const shapeFilterOptions = React.useMemo(
    () =>
      [
        { id: 'all', label: `All (${BADGE_SHAPES.length})` },
        { id: 'techwire', label: 'Tech Wire' },
        { id: 'marble', label: 'Marble Swirl' },
        { id: 'acid', label: 'Y2K / Acid' },
        { id: 'y2k', label: '120 Shapes' },
        { id: 'burst', label: 'Bursts' },
        { id: 'geometric', label: 'Bauhaus' },
        { id: 'sacred', label: 'Pyramids' },
        { id: 'swiss', label: 'Swiss/Grid' },
        { id: 'techmark', label: 'Tech Marks' },
      ] as const,
    []
  );

  const layers = params.layerConfig || DEFAULT_LAYER_CONFIG;
  const clearZone = params.clearZone || DEFAULT_CLEAR_ZONE;
  const eraseMasks = params.eraseMasks || [];
  const customElements = params.customElements || [];

  const activeElement =
    customElements.find((el) => el.id === selectedElementId) || customElements[0] || null;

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
    { id: 'structure', label: 'Structure', icon: <Sliders className="w-3.5 h-3.5" /> },
    {
      id: 'layers',
      label: 'Layers & Mask',
      icon: <Layers className="w-3.5 h-3.5" />,
      badge: eraseMasks.length + customElements.length || undefined,
    },
    { id: 'color', label: 'Color', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'export', label: 'Batch', icon: <Package className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside className="bg-white border border-slate-200 rounded-2xl flex flex-col lg:sticky lg:top-2 lg:h-[calc(100dvh-100px)] lg:max-h-[780px] min-h-[420px] overflow-hidden shadow-xs">
      {/* Inspector Header + Tabs */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-3 pt-2.5 pb-2 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900 tracking-tight truncate">
            Studio Editing Inspector
          </h3>
          <button
            type="button"
            onClick={onResetDefaults}
            title="Reset all adjustments, masks, layers, and elements"
            className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[10px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset All
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 bg-slate-200/60 p-1 rounded-xl">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  'py-1.5 px-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span className="text-[9px] font-mono tabular-nums text-indigo-600 font-bold">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {activeTab === 'structure' && (
          <>
            {/* Camera & Symmetry */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Framing &amp; Symmetry
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500 block">
                    Camera Framing
                  </label>
                  <select
                    value={params.compositionMode || 'auto'}
                    onChange={(e) => updateParam('compositionMode', e.target.value as CompositionMode)}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="auto">Dynamic Auto</option>
                    <option value="diagonal-flow">Diagonal Flow</option>
                    <option value="rule-of-thirds">Rule of Thirds</option>
                    <option value="corner-light-burst">Corner Light Burst</option>
                    <option value="minimal-negative-space">Minimal Copy Space</option>
                    <option value="macro-closeup">Macro Close-up</option>
                    <option value="low-angle-perspective">Low-Angle 3D</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500 block">
                    Symmetry Mirror
                  </label>
                  <select
                    value={params.symmetry}
                    onChange={(e) => updateParam('symmetry', e.target.value as SymmetryMode)}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="none">None</option>
                    <option value="mirror-x">Mirror X</option>
                    <option value="mirror-y">Mirror Y</option>
                    <option value="kaleido-4">Kaleidoscope 4-Way</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Geometry Controls */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Geometry &amp; Flow
              </span>

              <div className="space-y-2.5">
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
            </div>

            {/* Depth & Lighting */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Optical Depth &amp; Glow
              </span>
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
            </div>
          </>
        )}

        {activeTab === 'layers' && (
          <>
            {/* Layer Stack Visibility & Opacity */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Layer Mix &amp; Visibility
                </span>
                <button
                  type="button"
                  onClick={() =>
                    commitParamsMutation((prev) => ({
                      ...prev,
                      layerConfig: { ...DEFAULT_LAYER_CONFIG },
                    }))
                  }
                  className="text-[10px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Reset 100%
                </button>
              </div>

              <div className="space-y-1.5">
                {LAYER_LABELS.map((item) => {
                  const val = layers[item.key];
                  const visible = val > 0;
                  return (
                    <div
                      key={item.key}
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => updateLayer(item.key, visible ? 0 : 100)}
                            title={visible ? 'Hide layer' : 'Show layer'}
                            className={cn(
                              'p-1 rounded-md border cursor-pointer transition-colors shrink-0',
                              visible
                                ? 'bg-white border-slate-200 text-slate-700'
                                : 'bg-slate-200/80 border-slate-300 text-slate-400'
                            )}
                          >
                            {visible ? (
                              <Eye className="w-3 h-3" />
                            ) : (
                              <EyeOff className="w-3 h-3" />
                            )}
                          </button>
                          <span className="text-[11px] font-semibold text-slate-800 truncate">
                            {item.label}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-700 shrink-0">
                          {val}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) => updateLayer(item.key, Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Smart Copy-Space Clear Zone */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Smart Clear Zone (Copy Space)
                </span>
                {clearZone.preset !== 'none' && (
                  <button
                    type="button"
                    onClick={() => updateClearZone({ preset: 'none' })}
                    className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {CLEAR_ZONE_PRESETS.map((z) => {
                  const active = clearZone.preset === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => updateClearZone({ preset: z.id })}
                      className={cn(
                        'py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      )}
                    >
                      {z.label}
                    </button>
                  );
                })}
              </div>

              {clearZone.preset !== 'none' && (
                <div className="space-y-2 pt-1">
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
            </div>

            {/* Element Eraser & Region Replace Masks */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Erase &amp; Replace Masks
                </span>
                {eraseMasks.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllMasks}
                    className="text-[10px] font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                  >
                    Clear All ({eraseMasks.length})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { id: 'erase', label: 'Erase Base' },
                    { id: 'patch-color', label: 'Color Patch' },
                    { id: 'patch-blur', label: 'Blur Patch' },
                  ] as const
                ).map((modeOpt) => (
                  <button
                    key={modeOpt.id}
                    type="button"
                    onClick={() => onMaskModeChange(modeOpt.id)}
                    className={cn(
                      'py-1 px-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors whitespace-nowrap',
                      maskMode === modeOpt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {modeOpt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onToolChange(activeTool === 'brush' ? 'focal' : 'brush')}
                  className={cn(
                    'py-2 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap',
                    activeTool === 'brush'
                      ? maskMode === 'erase'
                        ? 'bg-rose-600 border-rose-600 text-white'
                        : 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  )}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  {maskMode === 'erase' ? 'Erase Brush' : 'Patch Brush'}
                </button>
                <button
                  type="button"
                  onClick={() => onToolChange(activeTool === 'box' ? 'focal' : 'box')}
                  className={cn(
                    'py-2 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap',
                    activeTool === 'box'
                      ? maskMode === 'erase'
                        ? 'bg-rose-600 border-rose-600 text-white'
                        : 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  )}
                >
                  <SquareDashedMousePointer className="w-3.5 h-3.5" />
                  {maskMode === 'erase' ? 'Box Remove' : 'Box Patch'}
                </button>
              </div>

              {(activeTool === 'brush' || activeTool === 'box') && (
                <div
                  className={cn(
                    'p-2.5 rounded-xl border space-y-2',
                    maskMode === 'erase'
                      ? 'bg-rose-50/70 border-rose-200/80'
                      : 'bg-indigo-50/60 border-indigo-200/80'
                  )}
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
                    <div className="space-y-2 pt-1 border-t border-indigo-200/60">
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
                        <label className="flex items-center justify-between text-[11px] font-medium text-slate-700 cursor-pointer">
                          <span>Fill / Replace Color</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] uppercase text-slate-500">
                              {maskPatchColor}
                            </span>
                            <input
                              type="color"
                              value={maskPatchColor}
                              onChange={(e) => onMaskPatchColorChange(e.target.value)}
                              className="w-6 h-5 rounded border border-slate-300 cursor-pointer bg-transparent p-0"
                            />
                          </div>
                        </label>
                      )}
                    </div>
                  )}
                </div>
              )}

              {eraseMasks.length > 0 && (
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                  {eraseMasks.map((mask: EraseMaskRegion, idx: number) => {
                    const effectiveMode = mask.mode || 'erase';
                    return (
                      <div
                        key={mask.id}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-1.5 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleMask(mask.id)}
                            className="text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                            title={mask.enabled ? 'Disable mask' : 'Enable mask'}
                          >
                            {mask.enabled ? (
                              <Eye className="w-3.5 h-3.5 text-indigo-600" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </button>
                          <span
                            className={cn(
                              'font-medium truncate',
                              mask.enabled ? 'text-slate-800' : 'text-slate-400 line-through'
                            )}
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
                            className="px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-[10px] font-medium text-slate-700 focus:outline-none"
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
                              className="p-1 rounded hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                            >
                              <Replace className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteMask(mask.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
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
            </div>

            {/* Custom Overlay Elements Studio */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Add &amp; Edit Elements
              </span>

              <div className="grid grid-cols-4 gap-1">
                {ELEMENT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.type}
                    type="button"
                    onClick={() => addCustomElement(tpl)}
                    className="py-1.5 px-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-[10px] font-semibold text-slate-700 flex items-center justify-center gap-0.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{tpl.label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setShowShapeDrawer((v) => !v)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-[10px] font-semibold text-slate-700 cursor-pointer transition-colors"
                >
                  <span>Icon &amp; Geo Shapes ({BADGE_SHAPES.length})</span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-slate-500 transition-transform',
                      showShapeDrawer && 'rotate-180'
                    )}
                  />
                </button>
                {showShapeDrawer && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg">
                      {shapeFilterOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setShapeFilter(opt.id)}
                          className={cn(
                            'py-1 rounded-md text-[9px] font-semibold cursor-pointer transition-colors whitespace-nowrap',
                            shapeFilter === opt.id
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-6 gap-1 max-h-44 overflow-y-auto p-1 bg-slate-50 border border-slate-200 rounded-xl">
                      {filteredBadgeShapes.map((shape) => (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => addBadgeShapeElement(shape)}
                          title={`Add ${shape.label}`}
                          aria-label={`Add ${shape.label}`}
                          className="aspect-square p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-300 text-slate-800 hover:text-indigo-700 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <svg viewBox="-50 -50 100 100" className="w-full h-full fill-current">
                            <path d={getBadgeShapeSvgPath(shape.id)} fillRule="evenodd" />
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {customElements.length > 0 && (
                <div className="space-y-2">
                  <div className="space-y-1 max-h-36 overflow-y-auto">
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
                            'px-2 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 text-[11px] cursor-pointer transition-colors',
                            isSel
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                              style={{ backgroundColor: el.color }}
                            />
                            <span
                              className={cn(
                                'font-semibold truncate',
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
                              className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-25 cursor-pointer"
                              title="Send backward"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === customElements.length - 1}
                              onClick={() => moveElementOrder(el.id, 1)}
                              className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-25 cursor-pointer"
                              title="Bring forward"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateElement(el.id, { enabled: !el.enabled })}
                              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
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
                              className="p-1 text-slate-500 hover:text-indigo-700 cursor-pointer"
                              title="Duplicate element"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeElement(el.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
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
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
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
                          className="flex-1 px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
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

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(activeElement.id, { flipX: !activeElement.flipX })
                            }
                            aria-pressed={Boolean(activeElement.flipX)}
                            title="Flip element horizontally"
                            className={cn(
                              'p-1 border rounded-md cursor-pointer',
                              activeElement.flipX
                                ? 'bg-indigo-100 border-indigo-300 text-indigo-700'
                                : 'bg-white border-slate-200 text-slate-600'
                            )}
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
                              'p-1 border rounded-md cursor-pointer',
                              activeElement.flipY
                                ? 'bg-indigo-100 border-indigo-300 text-indigo-700'
                                : 'bg-white border-slate-200 text-slate-600'
                            )}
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
                            className="w-6 h-6 rounded border border-slate-300 cursor-pointer bg-transparent p-0"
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
            </div>
          </>
        )}

        {activeTab === 'color' && (
          <>
            {/* 5-Slot Interactive Color Swatches */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Live Palette Swatches
                </span>
                {(params.colorStyle === 'Custom Palette' || params.useCustomBaseColor) && (
                  <button
                    type="button"
                    onClick={() =>
                      commitParamsMutation((prev) => ({
                        ...prev,
                        colorStyle: 'Random / Procedural',
                        useCustomBaseColor: false,
                      }))
                    }
                    className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    Restore Auto Colors
                  </button>
                )}
              </div>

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
                    className="flex flex-col items-center gap-1 p-1.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white cursor-pointer transition-colors"
                    title={`Customize ${label} (${livePalette[slot]})`}
                  >
                    <input
                      type="color"
                      value={livePalette[slot]}
                      onChange={(e) => onSwatchChange(slot, e.target.value)}
                      className="w-8 h-7 rounded-md border border-slate-200 cursor-pointer bg-transparent p-0"
                    />
                    <span className="text-[10px] font-semibold text-slate-700">{label}</span>
                    <span className="text-[9px] font-mono uppercase text-slate-400">
                      {livePalette[slot].slice(1)}
                    </span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-700 cursor-pointer"
                  title={
                    supportsTransparency
                      ? 'Active style supports transparent PNG/WebP output.'
                      : 'Opaque surface style fills the full frame.'
                  }
                >
                  <input
                    type="checkbox"
                    checked={params.transparentBackground}
                    onChange={(e) => updateParam('transparentBackground', e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="truncate">Transparent BG</span>
                </label>

                <button
                  type="button"
                  onClick={() => updateParam('invertColors', !params.invertColors)}
                  aria-pressed={Boolean(params.invertColors)}
                  className={cn(
                    'px-2.5 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-colors',
                    params.invertColors
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  )}
                >
                  {params.invertColors ? 'Inverted Colors' : 'Invert Polarity'}
                </button>
              </div>
            </div>

            {/* Color & Tone Grading */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Tone &amp; Color Grading
              </span>
              <InspectorSlider
                label="Saturation"
                value={params.saturation}
                defaultValue={DEFAULT_TECH_BG_PARAMS.saturation}
                min={0}
                max={200}
                unit="%"
                onChange={(v) => updateParam('saturation', v)}
              />
              <InspectorSlider
                label="Hue Shift"
                value={params.hueShift}
                defaultValue={DEFAULT_TECH_BG_PARAMS.hueShift}
                min={-180}
                max={180}
                unit="°"
                onChange={(v) => updateParam('hueShift', v)}
              />
              <InspectorSlider
                label="Temperature (Warmth)"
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
          </>
        )}

        {activeTab === 'export' && (
          <>
            {/* Generator & Format Setup */}
            <div className="space-y-2.5 pb-3.5 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Generator &amp; Format
                </span>
                <span className="text-[10px] font-mono tabular-nums text-indigo-600 font-semibold">
                  {targetDims.width}×{targetDims.height} ({targetDims.aspectLabel})
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-500 block">
                  Category ({BG_TAXONOMY.length})
                </label>
                <SearchableCategoryPicker
                  value={params.category}
                  onChange={(val) => updateParam('category', val)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-500 block">
                  Pattern / Style ({BG_TAXONOMY.reduce((sum, c) => sum + c.styles.length, 0)})
                </label>
                <SearchableStylePicker
                  category={params.category}
                  value={params.styleSelection}
                  onChange={(val) => updateParam('styleSelection', val)}
                />
              </div>

              {params.styleSelection === 'badge-burst-shape-patterns' && (
                <div className="pt-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-500">
                      Pattern Shape Motif ({BADGE_SHAPES.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => updateParam('badgeShapeId', 'auto')}
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors',
                        !params.badgeShapeId || params.badgeShapeId === 'auto'
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                      )}
                    >
                      Auto (All {BADGE_SHAPES.length})
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg">
                    {shapeFilterOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setShapeFilter(opt.id)}
                        className={cn(
                          'py-1 rounded-md text-[9px] font-semibold cursor-pointer transition-colors whitespace-nowrap',
                          shapeFilter === opt.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-6 gap-1 max-h-40 overflow-y-auto p-1 bg-slate-50 border border-slate-200 rounded-xl">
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
                            active
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white hover:bg-indigo-50 border-slate-200 text-slate-800 hover:border-indigo-300'
                          )}
                        >
                          <svg viewBox="-50 -50 100 100" className="w-full h-full fill-current">
                            <path d={getBadgeShapeSvgPath(shape.id)} fillRule="evenodd" />
                          </svg>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-500 block">
                  Color Direction (25)
                </label>
                <SearchableColorPicker
                  value={params.colorStyle}
                  onChange={(val) => updateParam('colorStyle', val as ColorStyleOption)}
                />
              </div>

              {params.colorStyle === 'Custom Palette' && (
                <div className="grid grid-cols-4 gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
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
                        className="w-full h-6 rounded-md border border-slate-200 cursor-pointer bg-transparent p-0"
                      />
                      <span className="text-[9px] font-semibold text-slate-600 capitalize">
                        {slot}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500 block">
                    Complexity
                  </label>
                  <select
                    value={params.complexity}
                    onChange={(e) =>
                      updateParam('complexity', e.target.value as TechBgParams['complexity'])
                    }
                    className="w-full min-h-[36px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    {COMPLEXITY_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500 block">
                    Aspect Ratio
                  </label>
                  <select
                    value={params.aspectRatio}
                    onChange={(e) =>
                      updateParam('aspectRatio', e.target.value as TechBgParams['aspectRatio'])
                    }
                    className="w-full min-h-[36px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-mono font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    {ASPECT_RATIOS.map((ratio) => (
                      <option key={ratio} value={ratio}>
                        {ratio}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {params.aspectRatio === 'Custom' && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-600">Custom Ratio</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={params.customRatioW}
                      onChange={(e) =>
                        updateParam('customRatioW', Math.min(100, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="w-14 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono tabular-nums"
                    />
                    <span className="text-xs text-slate-400">:</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={params.customRatioH}
                      onChange={(e) =>
                        updateParam('customRatioH', Math.min(100, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="w-14 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-500 block">Resolution</label>
                <select
                  value={params.resolutionPreset}
                  onChange={(e) =>
                    updateParam('resolutionPreset', e.target.value as ResolutionPreset)
                  }
                  className="w-full min-h-[36px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  {(['4K', '8K', 'Custom'] as ResolutionPreset[]).map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                </select>
              </div>

              {params.resolutionPreset === 'Custom' && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-600">Pixels (W × H)</span>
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
                      className="w-20 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono tabular-nums"
                    />
                    <span className="text-xs text-slate-400">×</span>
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
                      className="w-20 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Batch Queue */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Commercial Batch Queue
              </span>

              <div className="grid grid-cols-4 gap-1.5">
                {[5, 10, 20, 50].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    disabled={batchActive}
                    onClick={() => onRunBatch(qty)}
                    className="py-2 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-xs font-semibold font-mono tabular-nums text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    +{qty}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={customBatchQty}
                  onChange={(e) =>
                    onCustomBatchQtyChange(Math.max(1, Math.min(200, Number(e.target.value) || 1)))
                  }
                  className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono tabular-nums"
                />
                <button
                  type="button"
                  disabled={batchActive}
                  onClick={() => onRunBatch(customBatchQty)}
                  className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  Generate Batch ({customBatchQty})
                </button>
              </div>
            </div>

            {/* Export Options */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Export Output Settings
              </span>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 block">
                  File Format
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['png', 'jpeg', 'webp'] as ExportFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => onExportSettingsChange((s) => ({ ...s, format: fmt }))}
                      className={cn(
                        'py-1.5 rounded-lg border text-xs font-semibold uppercase cursor-pointer transition-colors',
                        exportSettings.format === fmt
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      )}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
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
                <label className="text-[11px] font-medium text-slate-600 block">
                  Filename Prefix
                </label>
                <input
                  type="text"
                  value={exportSettings.filenamePrefix}
                  onChange={(e) =>
                    onExportSettingsChange((s) => ({ ...s, filenamePrefix: e.target.value }))
                  }
                  placeholder="bg-studio"
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="button"
                disabled={exportActive}
                onClick={onExportFullRes}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export {exportSettings.format.toUpperCase()} ({targetDims.width}×{targetDims.height})
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

function InspectorSlider({
  label,
  value,
  defaultValue,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  unit: string;
  onChange: (val: number) => void;
}) {
  const isModified = value !== defaultValue;
  return (
    <div className="space-y-1 min-w-0">
      <div className="flex items-center justify-between gap-1 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-medium text-slate-600 truncate">{label}</span>
          {isModified && (
            <button
              type="button"
              onClick={() => onChange(defaultValue)}
              title={`Reset ${label} to ${defaultValue}${unit}`}
              className="text-[9px] text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer shrink-0"
            >
              reset
            </button>
          )}
        </div>
        <span className="font-mono tabular-nums text-slate-900 font-semibold shrink-0">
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
        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
      />
    </div>
  );
}
