import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Dices,
  Download,
  Eraser,
  Expand,
  FlipHorizontal,
  FlipVertical,
  Grid3X3,
  Heart,
  Lock,
  Moon,
  MousePointer2,
  Move,
  Package,
  Pencil,
  Plus,
  Redo2,
  RefreshCw,
  Scan,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Square,
  SquareDashed,
  SquareDashedMousePointer,
  Sun,
  Trash2,
  Undo2,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from './Icons';
import {
  CoreBgCategory,
  CustomElementType,
  CustomOverlayElement,
  DEFAULT_CLEAR_ZONE,
  DEFAULT_LAYER_CONFIG,
  DEFAULT_TECH_BG_PARAMS,
  EraseMaskRegion,
  ExportFormat,
  ExportSettings,
  GeneratedBackground,
  MaskActionMode,
  StockQualityReport,
  TechBgParams,
  findStyleById,
  resolveTargetDimensions,
} from '../services/techBgTypes';
import {
  canvasToBlobAsync,
  createBatchItemVariation,
  createRandomParamVariation,
  generateGenerationId,
  generateUniqueNonRepeatingSeed,
  renderBackgroundToCanvas,
  resolvePaletteHexPreview,
} from '../services/techBgEngine';
import { analyzeStockQuality } from '../services/techBgQuality';
import { cn } from '../lib/utils';
import BgStudioInspector, { CanvasEditTool, InspectorTab } from './BgStudioInspector';

const PREVIEW_MAX_EDGE = 1920;
const MAX_HISTORY = 35;

function cloneTechBgParams(p: TechBgParams): TechBgParams {
  return {
    ...p,
    customPalette: { ...p.customPalette },
    layerConfig: p.layerConfig ? { ...p.layerConfig } : { ...DEFAULT_LAYER_CONFIG },
    clearZone: p.clearZone ? { ...p.clearZone } : { ...DEFAULT_CLEAR_ZONE },
    eraseMasks: p.eraseMasks
      ? p.eraseMasks.map((m) => ({
          ...m,
          points: m.points ? m.points.map((pt) => ({ ...pt })) : undefined,
        }))
      : [],
    customElements: p.customElements
      ? p.customElements.map((el) => ({ ...el }))
      : [],
  };
}

interface BgStudioProps {
  geminiApiKey?: string;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeFilenamePart(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
}

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export default function BgStudio(_props: BgStudioProps) {
  const [params, setParams] = useState<TechBgParams>(() =>
    cloneTechBgParams(DEFAULT_TECH_BG_PARAMS)
  );
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [exportSettings, setExportSettings] = useState<ExportSettings>({
    format: 'png',
    quality: 94,
    filenamePrefix: 'bg-studio',
    colorProfile: 'sRGB',
  });

  // Undo / Redo Stacks
  const [undoStack, setUndoStack] = useState<TechBgParams[]>([]);
  const [redoStack, setRedoStack] = useState<TechBgParams[]>([]);
  const lastHistoryPushTimeRef = useRef<number>(0);

  // Workbench UI State
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('bg_studio_theme_v1');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });
  useEffect(() => {
    try {
      localStorage.setItem('bg_studio_theme_v1', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('design');
  const [activeTool, setActiveTool] = useState<CanvasEditTool>('focal');
  const [showGridGuides, setShowGridGuides] = useState(false);
  const [showSafeGuides, setShowSafeGuides] = useState(false);
  const [showCanvasFrame, setShowCanvasFrame] = useState(true);
  const [showCanvasTools, setShowCanvasTools] = useState(false);
  const [stageBackdrop, setStageBackdrop] = useState<'art' | 'alpha' | 'white' | 'black'>('art');
  const [stageZoom, setStageZoom] = useState<number>(1);
  const [brushRadius, setBrushRadius] = useState(0.05);
  const [brushFeather, setBrushFeather] = useState(55);
  const [maskMode, setMaskMode] = useState<MaskActionMode>('erase');
  const [maskPatchColor, setMaskPatchColor] = useState('#1e293b');
  const [maskPatchOpacity, setMaskPatchOpacity] = useState(92);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);

  // Interactive Canvas Drag State
  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const prevStageZoomRef = useRef<number>(1);
  const [dragInteraction, setDragInteraction] = useState<{
    kind: 'focal' | 'brush' | 'box' | 'element' | 'element-resize';
    startX: number;
    startY: number;
    currX: number;
    currY: number;
    startOffsetX?: number;
    startOffsetY?: number;
    startSize?: number;
    elementId?: string;
    points?: Array<{ x: number; y: number }>;
  } | null>(null);

  // Live Stage State
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stagePreviewUrl, setStagePreviewUrl] = useState<string>('');
  const [stageMeta, setStageMeta] = useState<{
    resolvedCategory: CoreBgCategory;
    styleName: string;
    conceptTitle: string;
    renderModeLabel: string;
    supportsTransparency: boolean;
  }>({
    resolvedCategory: 'Technology, Digital & Cyber',
    styleName: 'Circuit Board & Microchip Patterns',
    conceptTitle: 'Circuit Board',
    renderModeLabel: 'Procedural',
    supportsTransparency: true,
  });

  const [isRenderingStage, setIsRenderingStage] = useState(false);
  const [isSavingToGallery, setIsSavingToGallery] = useState(false);
  const [justSavedLabel, setJustSavedLabel] = useState<string | null>(null);
  const [stageQualityReport, setStageQualityReport] = useState<StockQualityReport | null>(null);
  const [showQualityDrawer, setShowQualityDrawer] = useState(false);
  const gallerySectionRef = useRef<HTMLElement | null>(null);
  const [copiedSeed, setCopiedSeed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Batch & Gallery State
  const [gallery, setGallery] = useState<GeneratedBackground[]>([]);
  const galleryRef = useRef<GeneratedBackground[]>(gallery);
  galleryRef.current = gallery;

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'favorites'>('all');
  const [customBatchQty, setCustomBatchQty] = useState<number>(10);

  const [batchProgress, setBatchProgress] = useState<{
    active: boolean;
    total: number;
    completed: number;
    label: string;
  } | null>(null);

  const [exportProgress, setExportProgress] = useState<{
    active: boolean;
    total: number;
    completed: number;
    label: string;
  } | null>(null);

  const [lightboxItem, setLightboxItem] = useState<{
    previewUrl: string;
    params: TechBgParams;
    width: number;
    height: number;
    aspectLabel: string;
    resolvedCategory: string;
    styleName?: string;
    conceptTitle: string;
    id: string;
    qualityReport?: StockQualityReport;
  } | null>(null);

  const stageAbortRef = useRef<AbortController | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const stageUrlRef = useRef<string>('');
  const copySeedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedGalleryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef<boolean>(true);

  const targetDims = useMemo(() => resolveTargetDimensions(params), [params]);
  const livePalette = useMemo(() => resolvePaletteHexPreview(params), [params]);

  useEffect(() => {
    const vp = stageViewportRef.current;
    const prevZoom = prevStageZoomRef.current;
    prevStageZoomRef.current = stageZoom;
    if (!vp) return;

    const raf = requestAnimationFrame(() => {
      if (stageZoom <= 1) {
        vp.scrollLeft = 0;
        vp.scrollTop = 0;
      } else if (prevZoom <= 1) {
        vp.scrollLeft = Math.max(0, (vp.scrollWidth - vp.clientWidth) / 2);
        vp.scrollTop = Math.max(0, (vp.scrollHeight - vp.clientHeight) / 2);
      } else if (prevZoom !== stageZoom) {
        const ratio = stageZoom / prevZoom;
        vp.scrollLeft = Math.max(
          0,
          (vp.scrollLeft + vp.clientWidth / 2) * ratio - vp.clientWidth / 2
        );
        vp.scrollTop = Math.max(
          0,
          (vp.scrollTop + vp.clientHeight / 2) * ratio - vp.clientHeight / 2
        );
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [stageZoom]);

  const applyParamsWithHistory = useCallback(
    (updater: (prev: TechBgParams) => TechBgParams, forceHistory = true) => {
      const now = Date.now();
      const shouldPush = forceHistory || now - lastHistoryPushTimeRef.current > 450;
      if (shouldPush) {
        lastHistoryPushTimeRef.current = now;
        const snapshot = cloneTechBgParams(paramsRef.current);
        setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), snapshot]);
        setRedoStack([]);
      }
      setParams((prev) => updater(prev));
    },
    []
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const previous = prevUndo[prevUndo.length - 1];
      setRedoStack((r) => [...r.slice(-(MAX_HISTORY - 1)), cloneTechBgParams(paramsRef.current)]);
      setParams(cloneTechBgParams(previous));
      return prevUndo.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];
      setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), cloneTechBgParams(paramsRef.current)]);
      setParams(cloneTechBgParams(next));
      return prevRedo.slice(0, -1);
    });
  }, []);

  // Keyboard Undo / Redo support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.key.toLowerCase() === 'z' && e.shiftKey) ||
        e.key.toLowerCase() === 'y'
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo]);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copySeedTimerRef.current) clearTimeout(copySeedTimerRef.current);
      if (savedGalleryTimerRef.current) clearTimeout(savedGalleryTimerRef.current);
      stageAbortRef.current?.abort();
      batchAbortRef.current?.abort();
      exportAbortRef.current?.abort();
      if (stageUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(stageUrlRef.current);
      }
      for (const item of galleryRef.current) {
        if (item.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  // Debounced live stage render whenever parameters change
  useEffect(() => {
    stageAbortRef.current?.abort();
    const controller = new AbortController();
    stageAbortRef.current = controller;

    const timer = setTimeout(async () => {
      setIsRenderingStage(true);
      try {
        const res = await renderBackgroundToCanvas(params, {
          previewMaxEdge: PREVIEW_MAX_EDGE,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        stageCanvasRef.current = res.canvas;
        setStageMeta({
          resolvedCategory: res.resolvedCategory,
          styleName: res.styleName,
          conceptTitle: res.conceptTitle,
          renderModeLabel: res.renderModeLabel,
          supportsTransparency: res.supportsTransparency,
        });

        const blob = await canvasToBlobAsync(res.canvas, 'png', 100);
        if (controller.signal.aborted || !mountedRef.current) return;

        const nextUrl = URL.createObjectURL(blob);
        if (stageUrlRef.current?.startsWith('blob:')) {
          URL.revokeObjectURL(stageUrlRef.current);
        }
        stageUrlRef.current = nextUrl;
        setStagePreviewUrl(nextUrl);

        if (showQualityDrawer) {
          setStageQualityReport(
            analyzeStockQuality(
              res.canvas,
              res.width,
              res.height,
              params.transparentBackground && res.supportsTransparency
            )
          );
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setErrorMsg(err?.message || 'Unable to render procedural background.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsRenderingStage(false);
        }
      }
    }, 38);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [params, showQualityDrawer]);

  const updateParam = useCallback(
    <K extends keyof TechBgParams>(key: K, value: TechBgParams[K]) => {
      const discreteKeys: Array<keyof TechBgParams> = [
        'category',
        'styleSelection',
        'colorStyle',
        'complexity',
        'aspectRatio',
        'resolutionPreset',
        'symmetry',
        'compositionMode',
        'badgeShapeId',
        'flipX',
        'flipY',
        'invertColors',
        'transparentBackground',
        'useCustomBaseColor',
      ];
      applyParamsWithHistory(
        (prev) => {
          if (key === 'category') {
            const nextCat = value as TechBgParams['category'];
            const isAutoCat = !nextCat || nextCat.startsWith('Auto');
            const currentStyleMatch =
              prev.styleSelection !== 'procedural-auto'
                ? findStyleById(prev.styleSelection)
                : null;
            const keepStyle =
              isAutoCat && prev.styleSelection !== 'procedural-auto'
                ? false
                : currentStyleMatch?.category.name === nextCat;
            const nextBase: TechBgParams = {
              ...prev,
              category: nextCat,
              styleSelection: keepStyle ? prev.styleSelection : 'procedural-auto',
              algorithmOverride: 'auto',
            };
            return {
              ...nextBase,
              seed: prev.seedLocked ? prev.seed : generateUniqueNonRepeatingSeed(nextBase),
            };
          }
          if (key === 'styleSelection') {
            const nextStyle = value as string;
            const nextBase: TechBgParams = {
              ...prev,
              styleSelection: nextStyle,
              algorithmOverride: 'auto',
            };
            return {
              ...nextBase,
              seed: prev.seedLocked ? prev.seed : generateUniqueNonRepeatingSeed(nextBase),
            };
          }
          if (key === 'compositionMode') {
            const nextComp = value as TechBgParams['compositionMode'];
            const nextBase: TechBgParams = {
              ...prev,
              compositionMode: nextComp,
            };
            return {
              ...nextBase,
              seed: prev.seedLocked ? prev.seed : generateUniqueNonRepeatingSeed(nextBase),
            };
          }
          return { ...prev, [key]: value };
        },
        discreteKeys.includes(key)
      );
    },
    [applyParamsWithHistory]
  );

  const handleRegenerateProcedural = useCallback(() => {
    setErrorMsg(null);
    applyParamsWithHistory(
      (prev) => ({
        ...prev,
        seed: prev.seedLocked ? prev.seed : generateUniqueNonRepeatingSeed(prev),
      }),
      true
    );
  }, [applyParamsWithHistory]);

  const handleSwatchChange = useCallback(
    (slot: 'base' | 'primary' | 'secondary' | 'accent' | 'highlight', hex: string) => {
      applyParamsWithHistory((prev) => {
        if (slot === 'base') {
          return {
            ...prev,
            baseColor: hex,
            useCustomBaseColor: true,
          };
        }
        const currentPreview = resolvePaletteHexPreview(prev);
        return {
          ...prev,
          colorStyle: 'Custom Palette',
          baseColor: prev.useCustomBaseColor ? prev.baseColor : currentPreview.base,
          customPalette: {
            primary: slot === 'primary' ? hex : currentPreview.primary,
            secondary: slot === 'secondary' ? hex : currentPreview.secondary,
            accent: slot === 'accent' ? hex : currentPreview.accent,
            highlight: slot === 'highlight' ? hex : currentPreview.highlight,
          },
        };
      }, false);
    },
    [applyParamsWithHistory]
  );

  const handleRandomizeAll = useCallback(() => {
    setErrorMsg(null);
    applyParamsWithHistory((prev) => createRandomParamVariation(prev), true);
  }, [applyParamsWithHistory]);

  const handleResetDefaults = useCallback(() => {
    setErrorMsg(null);
    applyParamsWithHistory(
      (prev) => ({
        ...prev,
        styleSelection: DEFAULT_TECH_BG_PARAMS.styleSelection,
        algorithmOverride: DEFAULT_TECH_BG_PARAMS.algorithmOverride,
        colorStyle: prev.colorStyle === 'Custom Palette' ? 'Random / Procedural' : prev.colorStyle,
        seed: DEFAULT_TECH_BG_PARAMS.seed,
        seedLocked: DEFAULT_TECH_BG_PARAMS.seedLocked,
        density: DEFAULT_TECH_BG_PARAMS.density,
        scale: DEFAULT_TECH_BG_PARAMS.scale,
        rotation: DEFAULT_TECH_BG_PARAMS.rotation,
        offsetX: DEFAULT_TECH_BG_PARAMS.offsetX,
        offsetY: DEFAULT_TECH_BG_PARAMS.offsetY,
        warp: DEFAULT_TECH_BG_PARAMS.warp,
        lineWeight: DEFAULT_TECH_BG_PARAMS.lineWeight,
        symmetry: DEFAULT_TECH_BG_PARAMS.symmetry,
        glowIntensity: DEFAULT_TECH_BG_PARAMS.glowIntensity,
        depth: DEFAULT_TECH_BG_PARAMS.depth,
        saturation: DEFAULT_TECH_BG_PARAMS.saturation,
        hueShift: DEFAULT_TECH_BG_PARAMS.hueShift,
        contrast: DEFAULT_TECH_BG_PARAMS.contrast,
        brightness: DEFAULT_TECH_BG_PARAMS.brightness,
        grain: DEFAULT_TECH_BG_PARAMS.grain,
        vignette: DEFAULT_TECH_BG_PARAMS.vignette,
        useCustomBaseColor: DEFAULT_TECH_BG_PARAMS.useCustomBaseColor,
        baseColor: DEFAULT_TECH_BG_PARAMS.baseColor,
        customPalette: { ...DEFAULT_TECH_BG_PARAMS.customPalette },
        transparentBackground: DEFAULT_TECH_BG_PARAMS.transparentBackground,
        customPrompt: DEFAULT_TECH_BG_PARAMS.customPrompt,
        compositionMode: DEFAULT_TECH_BG_PARAMS.compositionMode,
        badgeShapeId: DEFAULT_TECH_BG_PARAMS.badgeShapeId,
        flipX: false,
        flipY: false,
        warmth: 0,
        invertColors: false,
        layerConfig: { ...DEFAULT_LAYER_CONFIG },
        clearZone: { ...DEFAULT_CLEAR_ZONE },
        eraseMasks: [],
        customElements: [],
      }),
      true
    );
    setSelectedElementId(null);
  }, [applyParamsWithHistory]);

  const handleCopySeed = useCallback(() => {
    navigator.clipboard?.writeText(params.seed).catch(() => {});
    setCopiedSeed(true);
    if (copySeedTimerRef.current) clearTimeout(copySeedTimerRef.current);
    copySeedTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setCopiedSeed(false);
    }, 1400);
  }, [params.seed]);

  const handleRunStageQualityCheck = useCallback(() => {
    if (!stageCanvasRef.current) return;
    const report = analyzeStockQuality(
      stageCanvasRef.current,
      targetDims.width,
      targetDims.height,
      params.transparentBackground && stageMeta.supportsTransparency
    );
    setStageQualityReport(report);
    setShowQualityDrawer(true);
  }, [
    params.transparentBackground,
    stageMeta.supportsTransparency,
    targetDims.height,
    targetDims.width,
  ]);

  const renderThumbnailForGallery = useCallback(async (p: TechBgParams) => {
    const res = await renderBackgroundToCanvas(p, {
      previewMaxEdge: 1280,
    });
    const isAlpha = p.transparentBackground && res.supportsTransparency;
    const blob = await canvasToBlobAsync(res.canvas, isAlpha ? 'png' : 'jpeg', 96);
    res.canvas.width = 0;
    res.canvas.height = 0;
    const url = URL.createObjectURL(blob);
    return { res, url };
  }, []);

  const handleSaveCurrentToGallery = useCallback(
    async (updateExistingId?: string | null) => {
      if (isSavingToGallery) return;
      setIsSavingToGallery(true);
      setErrorMsg(null);
      try {
        let thumbCanvas: HTMLCanvasElement;
        let width = targetDims.width;
        let height = targetDims.height;
        let aspectLabel = targetDims.aspectLabel;
        let resolvedCategory = stageMeta.resolvedCategory;
        let styleName = stageMeta.styleName;
        let conceptTitle = stageMeta.conceptTitle;
        let supportsTransparency = stageMeta.supportsTransparency;

        if (stageCanvasRef.current && stageCanvasRef.current.width > 0) {
          const src = stageCanvasRef.current;
          const maxEdge = 1280;
          const factor = Math.min(1, maxEdge / Math.max(1, src.width, src.height));
          const tw = Math.max(120, Math.round(src.width * factor));
          const th = Math.max(120, Math.round(src.height * factor));
          thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = tw;
          thumbCanvas.height = th;
          const tctx = thumbCanvas.getContext('2d');
          if (tctx) {
            tctx.imageSmoothingEnabled = true;
            tctx.imageSmoothingQuality = 'high';
            tctx.drawImage(src, 0, 0, tw, th);
          }
        } else {
          const res = await renderBackgroundToCanvas(params, {
            previewMaxEdge: 1280,
          });
          thumbCanvas = res.canvas;
          width = res.width;
          height = res.height;
          aspectLabel = res.aspectLabel;
          resolvedCategory = res.resolvedCategory;
          styleName = res.styleName;
          conceptTitle = res.conceptTitle;
          supportsTransparency = res.supportsTransparency;
        }

        const isAlpha = params.transparentBackground && supportsTransparency;
        let blob: Blob;
        try {
          blob = await canvasToBlobAsync(thumbCanvas, isAlpha ? 'png' : 'jpeg', 96);
        } finally {
          thumbCanvas.width = 0;
          thumbCanvas.height = 0;
        }
        const url = URL.createObjectURL(blob);

        if (!mountedRef.current) {
          URL.revokeObjectURL(url);
          return;
        }

        if (updateExistingId) {
          setGallery((prev) =>
            prev.map((g) => {
              if (g.id !== updateExistingId) return g;
              if (g.previewUrl.startsWith('blob:')) URL.revokeObjectURL(g.previewUrl);
              return {
                ...g,
                previewUrl: url,
                params: cloneTechBgParams(params),
                width,
                height,
                aspectLabel,
                resolvedCategory,
                styleName,
                conceptTitle,
                qualityReport: undefined,
              };
            })
          );
          setJustSavedLabel('Updated!');
        } else {
          const item: GeneratedBackground = {
            id: generateGenerationId(),
            createdAt: Date.now(),
            previewUrl: url,
            params: cloneTechBgParams(params),
            width,
            height,
            aspectLabel,
            favorite: false,
            resolvedCategory,
            styleName,
            conceptTitle,
          };
          setGallery((prev) => [item, ...prev]);
          setJustSavedLabel('Added!');
        }

        if (savedGalleryTimerRef.current) clearTimeout(savedGalleryTimerRef.current);
        savedGalleryTimerRef.current = setTimeout(() => {
          if (mountedRef.current) setJustSavedLabel(null);
        }, 1600);
      } catch (err: any) {
        if (mountedRef.current) setErrorMsg(err?.message || 'Unable to save to gallery.');
      } finally {
        if (mountedRef.current) setIsSavingToGallery(false);
      }
    },
    [
      isSavingToGallery,
      params,
      stageMeta.conceptTitle,
      stageMeta.resolvedCategory,
      stageMeta.styleName,
      stageMeta.supportsTransparency,
      targetDims.aspectLabel,
      targetDims.height,
      targetDims.width,
    ]
  );

  // Queue-based Procedural Batch Generation
  const handleRunBatch = useCallback(
    async (count: number) => {
      const qty = clampNum(Math.round(count), 1, 200);
      if (batchProgress?.active) return;

      batchAbortRef.current?.abort();
      const controller = new AbortController();
      batchAbortRef.current = controller;

      setErrorMsg(null);
      setBatchProgress({
        active: true,
        total: qty,
        completed: 0,
        label: 'Starting procedural batch...',
      });

      try {
        let generatedSoFar = 0;

        while (generatedSoFar < qty) {
          if (controller.signal.aborted) break;
          const chunkCount = Math.min(8, qty - generatedSoFar);

          for (let i = 0; i < chunkCount; i++) {
            if (controller.signal.aborted) break;
            const itemParams = createBatchItemVariation(params, generatedSoFar);

            setBatchProgress({
              active: true,
              total: qty,
              completed: generatedSoFar,
              label: `Rendering ${generatedSoFar + 1}/${qty}: ${itemParams.seed}`,
            });

            const res = await renderBackgroundToCanvas(itemParams, {
              previewMaxEdge: 1280,
              signal: controller.signal,
            });
            if (controller.signal.aborted) break;

            const isAlpha = itemParams.transparentBackground && res.supportsTransparency;
            let blob: Blob;
            try {
              blob = await canvasToBlobAsync(res.canvas, isAlpha ? 'png' : 'jpeg', 96);
            } finally {
              res.canvas.width = 0;
              res.canvas.height = 0;
            }
            if (controller.signal.aborted || !mountedRef.current) break;
            const url = URL.createObjectURL(blob);

            const item: GeneratedBackground = {
              id: generateGenerationId(),
              createdAt: Date.now(),
              previewUrl: url,
              params: cloneTechBgParams(itemParams),
              width: res.width,
              height: res.height,
              aspectLabel: res.aspectLabel,
              favorite: false,
              resolvedCategory: res.resolvedCategory,
              styleName: res.styleName,
              conceptTitle: res.conceptTitle,
            };

            setGallery((prev) => [item, ...prev]);
            generatedSoFar++;

            await new Promise((r) => setTimeout(r, 15));
          }
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setErrorMsg(err?.message || 'Batch generation stopped.');
        }
      } finally {
        setBatchProgress(null);
      }
    },
    [batchProgress?.active, params]
  );

  // Full-resolution direct export
  const exportSingleFullRes = useCallback(
    async (itemParams: TechBgParams, itemId?: string) => {
      if (exportProgress?.active) return;

      exportAbortRef.current?.abort();
      const controller = new AbortController();
      exportAbortRef.current = controller;

      const dims = resolveTargetDimensions(itemParams);
      setExportProgress({
        active: true,
        total: 1,
        completed: 0,
        label: `Rendering ${dims.width}×${dims.height}px (${exportSettings.format.toUpperCase()})...`,
      });
      setErrorMsg(null);

      try {
        const res = await renderBackgroundToCanvas(itemParams, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const isAlpha = itemParams.transparentBackground && res.supportsTransparency;
        const effectiveFormat: ExportFormat =
          isAlpha && exportSettings.format === 'jpeg' ? 'png' : exportSettings.format;

        let blob: Blob;
        try {
          blob = await canvasToBlobAsync(res.canvas, effectiveFormat, exportSettings.quality);
        } finally {
          res.canvas.width = 0;
          res.canvas.height = 0;
        }
        const prefix = sanitizeFilenamePart(exportSettings.filenamePrefix || 'bg-studio') || 'bg-studio';
        const catSlug = sanitizeFilenamePart(res.resolvedCategory);
        const idTag = itemId ? `-${itemId.toLowerCase()}` : '';
        const ext = effectiveFormat === 'jpeg' ? 'jpg' : effectiveFormat;
        const filename = `${prefix}-${catSlug}-${dims.width}x${dims.height}-${String(itemParams.seed || 'seed').toLowerCase()}${idTag}.${ext}`;

        triggerDownload(blob, filename);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setErrorMsg(err?.message || 'Full-resolution export failed.');
        }
      } finally {
        setExportProgress(null);
      }
    },
    [exportProgress?.active, exportSettings]
  );

  // Batch ZIP export at true target pixel resolution
  const handleBatchZipExport = useCallback(async () => {
    const items = gallery.filter((g) => selectedIds.has(g.id));
    if (items.length === 0 || exportProgress?.active) return;

    exportAbortRef.current?.abort();
    const controller = new AbortController();
    exportAbortRef.current = controller;

    setExportProgress({
      active: true,
      total: items.length,
      completed: 0,
      label: `Preparing ${items.length} full-resolution files...`,
    });
    setErrorMsg(null);

    try {
      const zip = new JSZip();
      const prefix = sanitizeFilenamePart(exportSettings.filenamePrefix || 'bg-studio') || 'bg-studio';

      for (let i = 0; i < items.length; i++) {
        if (controller.signal.aborted) break;
        const item = items[i];
        setExportProgress({
          active: true,
          total: items.length,
          completed: i,
          label: `Rendering ${i + 1}/${items.length} (${item.width}×${item.height}px)...`,
        });

        const res = await renderBackgroundToCanvas(item.params, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) break;

        const isAlpha = item.params.transparentBackground && res.supportsTransparency;
        const effectiveFormat: ExportFormat =
          isAlpha && exportSettings.format === 'jpeg' ? 'png' : exportSettings.format;

        let blob: Blob;
        try {
          blob = await canvasToBlobAsync(res.canvas, effectiveFormat, exportSettings.quality);
        } finally {
          res.canvas.width = 0;
          res.canvas.height = 0;
        }
        const ext = effectiveFormat === 'jpeg' ? 'jpg' : effectiveFormat;
        const catSlug = sanitizeFilenamePart(res.resolvedCategory);
        const fname = `${String(i + 1).padStart(2, '0')}-${prefix}-${catSlug}-${item.width}x${item.height}-${String(item.params.seed || 'seed').toLowerCase()}.${ext}`;
        zip.file(fname, blob);
      }

      if (!controller.signal.aborted) {
        setExportProgress({
          active: true,
          total: items.length,
          completed: items.length,
          label: 'Packaging ZIP archive...',
        });
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        triggerDownload(zipBlob, `${prefix}-batch-${items.length}.zip`);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setErrorMsg(err?.message || 'Batch ZIP export failed.');
      }
    } finally {
      setExportProgress(null);
    }
  }, [exportProgress?.active, exportSettings, gallery, selectedIds]);

  const handleRegenerateGalleryItem = useCallback(
    async (id: string) => {
      const existing = galleryRef.current.find((g) => g.id === id);
      if (!existing) return;
      setErrorMsg(null);

      try {
        const nextParams: TechBgParams = cloneTechBgParams({
          ...existing.params,
          seed: existing.params.seedLocked
            ? existing.params.seed
            : generateUniqueNonRepeatingSeed(existing.params),
        });

        const { res, url: nextUrl } = await renderThumbnailForGallery(nextParams);
        if (!mountedRef.current) {
          if (nextUrl.startsWith('blob:')) URL.revokeObjectURL(nextUrl);
          return;
        }

        setGallery((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            if (item.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(item.previewUrl);
            return {
              ...item,
              previewUrl: nextUrl,
              params: cloneTechBgParams(nextParams),
              resolvedCategory: res.resolvedCategory,
              styleName: res.styleName,
              conceptTitle: res.conceptTitle,
              qualityReport: undefined,
            };
          })
        );
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to regenerate background.');
      }
    },
    [renderThumbnailForGallery]
  );

  const handleLoadIntoEditor = useCallback((item: GeneratedBackground) => {
    const snapshot = cloneTechBgParams(paramsRef.current);
    setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), snapshot]);
    setRedoStack([]);
    setParams(cloneTechBgParams(item.params));
    setEditingGalleryId(item.id);
    setSelectedElementId(item.params.customElements?.[0]?.id || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRunItemQualityCheck = useCallback(async (item: GeneratedBackground) => {
    try {
      const res = await renderBackgroundToCanvas(item.params, {
        previewMaxEdge: 960,
      });
      const report = analyzeStockQuality(
        res.canvas,
        item.width,
        item.height,
        item.params.transparentBackground && res.supportsTransparency
      );
      setGallery((prev) =>
        prev.map((g) => (g.id === item.id ? { ...g, qualityReport: report } : g))
      );
      setLightboxItem((prev) =>
        prev && prev.id === item.id ? { ...prev, qualityReport: report } : prev
      );
    } catch {
      // ignore transient error
    }
  }, []);

  const handleDeleteGalleryItem = useCallback(
    (id: string) => {
      setGallery((prev) => {
        const found = prev.find((g) => g.id === id);
        if (found?.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(found.previewUrl);
        return prev.filter((g) => g.id !== id);
      });
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (editingGalleryId === id) {
        setEditingGalleryId(null);
      }
    },
    [editingGalleryId]
  );

  const handleClearGallery = useCallback(() => {
    for (const item of galleryRef.current) {
      if (item.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(item.previewUrl);
    }
    setGallery([]);
    setSelectedIds(new Set());
    setEditingGalleryId(null);
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setGallery((prev) =>
      prev.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item))
    );
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'favorites') return gallery.filter((g) => g.favorite);
    return gallery;
  }, [gallery, galleryFilter]);

  const handleSelectAllFiltered = useCallback(() => {
    if (filteredGallery.length === 0) return;
    const allSelected = filteredGallery.every((g) => selectedIds.has(g.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredGallery.map((g) => g.id)));
    }
  }, [filteredGallery, selectedIds]);

  const getElementNormBounds = useCallback(
    (el: CustomOverlayElement) => {
      const stageW = Math.max(1, targetDims.width);
      const stageH = Math.max(1, targetDims.height);
      const minDim = Math.min(stageW, stageH);
      const aspect = clampNum(el.aspect || 1, 0.25, 3.5);
      const wNorm = (el.size * aspect * minDim) / stageW;
      const hNorm = (el.size * minDim) / stageH;
      return { wNorm, hNorm };
    },
    [targetDims.height, targetDims.width]
  );

  const handleConvertMaskToElement = useCallback(
    (maskId: string, type: CustomElementType = 'glass-panel') => {
      const targetMask = (paramsRef.current.eraseMasks || []).find((m) => m.id === maskId);
      if (!targetMask || targetMask.kind !== 'rect') return;
      const rw = Math.max(0.05, targetMask.w || 0.25);
      const rh = Math.max(0.05, targetMask.h || 0.25);
      const cx = clampNum((targetMask.x || 0) + rw * 0.5, 0.05, 0.95);
      const cy = clampNum((targetMask.y || 0) + rh * 0.5, 0.05, 0.95);
      const stageW = Math.max(1, targetDims.width);
      const stageH = Math.max(1, targetDims.height);
      const minDim = Math.min(stageW, stageH);
      const sizeNorm = clampNum((rh * stageH) / minDim, 0.06, 0.88);
      const aspect = clampNum((rw * stageW) / Math.max(1, rh * stageH), 0.3, 3.0);

      const id = `EL-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const newEl: CustomOverlayElement = {
        id,
        type,
        label: type === 'glass-panel' ? 'Replaced Card' : 'Replaced Element',
        x: Number(cx.toFixed(3)),
        y: Number(cy.toFixed(3)),
        size: Number(sizeNorm.toFixed(3)),
        aspect: Number(aspect.toFixed(2)),
        rotation: 0,
        color: livePalette.accent,
        opacity: 84,
        blur: type === 'glass-panel' ? 16 : 0,
        enabled: true,
      };

      applyParamsWithHistory(
        (prev) => ({
          ...prev,
          eraseMasks: (prev.eraseMasks || []).filter((m) => m.id !== maskId),
          customElements: [...(prev.customElements || []), newEl],
        }),
        true
      );
      setSelectedElementId(id);
      setActiveTool('element');
      setInspectorTab('layers');
    },
    [applyParamsWithHistory, livePalette.accent, targetDims.height, targetDims.width]
  );

  // Interactive Stage Pointer Handlers
  const getNormalizedCanvasCoord = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: 0.5, y: 0.5 };
    }
    return {
      x: clampNum((e.clientX - rect.left) / rect.width, 0, 1),
      y: clampNum((e.clientY - rect.top) / rect.height, 0, 1),
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedCanvasCoord(e);

    if (activeTool === 'focal') {
      const snapshot = cloneTechBgParams(paramsRef.current);
      setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), snapshot]);
      setRedoStack([]);
      setDragInteraction({
        kind: 'focal',
        startX: pt.x,
        startY: pt.y,
        currX: pt.x,
        currY: pt.y,
        startOffsetX: params.offsetX,
        startOffsetY: params.offsetY,
      });
    } else if (activeTool === 'brush') {
      setDragInteraction({
        kind: 'brush',
        startX: pt.x,
        startY: pt.y,
        currX: pt.x,
        currY: pt.y,
        points: [pt],
      });
    } else if (activeTool === 'box') {
      setDragInteraction({
        kind: 'box',
        startX: pt.x,
        startY: pt.y,
        currX: pt.x,
        currY: pt.y,
      });
    } else if (activeTool === 'element') {
      const enabledEls = (params.customElements || []).filter((el) => el.enabled);
      if (enabledEls.length === 0) return;

      // Check corner resize handle of currently selected element first
      const curSel = enabledEls.find((el) => el.id === selectedElementId) || enabledEls[0];
      if (curSel) {
        const { wNorm, hNorm } = getElementNormBounds(curSel);
        const handleX = clampNum(curSel.x + wNorm * 0.5, 0.02, 0.98);
        const handleY = clampNum(curSel.y + hNorm * 0.5, 0.02, 0.98);
        if (Math.hypot(pt.x - handleX, pt.y - handleY) < 0.045) {
          const snapshot = cloneTechBgParams(paramsRef.current);
          setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), snapshot]);
          setRedoStack([]);
          setDragInteraction({
            kind: 'element-resize',
            startX: pt.x,
            startY: pt.y,
            currX: pt.x,
            currY: pt.y,
            startSize: curSel.size,
            elementId: curSel.id,
          });
          return;
        }
      }

      let hit: CustomOverlayElement | null = null;
      let bestDist = Infinity;
      for (const el of enabledEls) {
        const d = Math.hypot(pt.x - el.x, pt.y - el.y);
        if (d < bestDist) {
          bestDist = d;
          hit = el;
        }
      }
      if (hit) {
        setSelectedElementId(hit.id);
        const snapshot = cloneTechBgParams(paramsRef.current);
        setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), snapshot]);
        setRedoStack([]);
        setDragInteraction({
          kind: 'element',
          startX: pt.x,
          startY: pt.y,
          currX: pt.x,
          currY: pt.y,
          elementId: hit.id,
        });
      }
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragInteraction) return;
    const pt = getNormalizedCanvasCoord(e);

    if (dragInteraction.kind === 'focal') {
      const dx = (pt.x - dragInteraction.startX) * 180;
      const dy = (pt.y - dragInteraction.startY) * 180;
      const nextOx = clampNum(Math.round((dragInteraction.startOffsetX ?? 0) + dx), -100, 100);
      const nextOy = clampNum(Math.round((dragInteraction.startOffsetY ?? 0) + dy), -100, 100);
      setDragInteraction((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
      setParams((prev) => ({ ...prev, offsetX: nextOx, offsetY: nextOy }));
    } else if (dragInteraction.kind === 'brush') {
      setDragInteraction((prev) => {
        if (!prev) return null;
        const pts = prev.points || [];
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.008) {
          return { ...prev, currX: pt.x, currY: pt.y, points: [...pts, pt] };
        }
        return { ...prev, currX: pt.x, currY: pt.y };
      });
    } else if (dragInteraction.kind === 'box') {
      setDragInteraction((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
    } else if (dragInteraction.kind === 'element' && dragInteraction.elementId) {
      const targetId = dragInteraction.elementId;
      setDragInteraction((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
      setParams((prev) => ({
        ...prev,
        customElements: (prev.customElements || []).map((el) =>
          el.id === targetId
            ? {
                ...el,
                x: Number(pt.x.toFixed(3)),
                y: Number(pt.y.toFixed(3)),
              }
            : el
        ),
      }));
    } else if (dragInteraction.kind === 'element-resize' && dragInteraction.elementId) {
      const targetId = dragInteraction.elementId;
      const baseSize = dragInteraction.startSize ?? 0.25;
      const delta = ((pt.x - dragInteraction.startX) + (pt.y - dragInteraction.startY)) * 0.9;
      const nextSize = clampNum(Number((baseSize + delta).toFixed(3)), 0.04, 0.9);
      setDragInteraction((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
      setParams((prev) => ({
        ...prev,
        customElements: (prev.customElements || []).map((el) =>
          el.id === targetId ? { ...el, size: nextSize } : el
        ),
      }));
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragInteraction) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (dragInteraction.kind === 'brush' && dragInteraction.points && dragInteraction.points.length > 0) {
      const newMask: EraseMaskRegion = {
        id: `MASK-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        kind: 'brush',
        mode: maskMode,
        patchColor: maskPatchColor,
        patchOpacity: maskPatchOpacity,
        points: dragInteraction.points,
        radius: brushRadius,
        feather: brushFeather,
        enabled: true,
      };
      applyParamsWithHistory(
        (prev) => ({
          ...prev,
          eraseMasks: [...(prev.eraseMasks || []), newMask],
        }),
        true
      );
      setInspectorTab('layers');
    } else if (dragInteraction.kind === 'box') {
      const x = Math.min(dragInteraction.startX, dragInteraction.currX);
      const y = Math.min(dragInteraction.startY, dragInteraction.currY);
      const w = Math.abs(dragInteraction.currX - dragInteraction.startX);
      const h = Math.abs(dragInteraction.currY - dragInteraction.startY);
      if (w > 0.015 && h > 0.015) {
        const newMask: EraseMaskRegion = {
          id: `BOX-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          kind: 'rect',
          mode: maskMode,
          patchColor: maskPatchColor,
          patchOpacity: maskPatchOpacity,
          x,
          y,
          w,
          h,
          radius: brushRadius,
          feather: brushFeather,
          enabled: true,
        };
        applyParamsWithHistory(
          (prev) => ({
            ...prev,
            eraseMasks: [...(prev.eraseMasks || []), newMask],
          }),
          true
        );
        setInspectorTab('layers');
      }
    }

    setDragInteraction(null);
  };

  const stageAspectRatio = targetDims.width / Math.max(1, targetDims.height);
  const stageAspectStyle = useMemo(
    () => ({ aspectRatio: `${stageAspectRatio}` }),
    [stageAspectRatio]
  );

  const stageCursorClass =
    activeTool === 'focal'
      ? 'cursor-move'
      : activeTool === 'brush' || activeTool === 'box'
        ? 'cursor-crosshair'
        : 'cursor-grab active:cursor-grabbing';

  return (
    <div
      data-hazeglow-theme={theme}
      className="hg-root min-h-full w-full p-3 sm:p-4 space-y-3.5 pb-8 sm:pb-12 transition-colors duration-200"
    >
      {/* Sleek Desktop Software Command Bar */}
      <div
        className="hg-panel rounded-2xl px-3.5 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="hg-switch-led shrink-0"
            data-on={isRenderingStage ? 'false' : 'true'}
            title={isRenderingStage ? 'Rendering' : 'Live'}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                className="text-sm sm:text-base font-bold tracking-tight leading-none"
                style={{ color: 'var(--hg-fg)' }}
              >
                Generative Background
              </h2>
              <span
                className="hg-bevel-well text-[10px] font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-md border"
                style={{
                  color: 'var(--hg-muted-fg)',
                  borderColor: 'var(--hg-line)',
                  backgroundColor: 'var(--hg-surface-2)',
                }}
              >
                {targetDims.width}×{targetDims.height}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setInspectorTab('design')}
              title="Open Design & Style presets"
              className="text-[11px] truncate block max-w-full text-left mt-0.5 cursor-pointer transition-opacity hover:opacity-100 opacity-75"
              style={{ color: 'var(--hg-muted-fg)' }}
            >
              {stageMeta.resolvedCategory} · {stageMeta.styleName}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Segmented Seed Control Group */}
          <div
            className="hg-bevel-well flex items-center border rounded-xl p-0.5"
            style={{
              borderColor: 'var(--hg-line)',
              backgroundColor: 'var(--hg-surface-2)',
            }}
          >
            <span
              className="pl-2 pr-1 text-[10px] font-mono font-semibold select-none"
              style={{ color: 'var(--hg-muted-fg)' }}
            >
              #
            </span>
            <input
              type="text"
              value={params.seed}
              onChange={(e) => updateParam('seed', e.target.value)}
              aria-label="Seed"
              title="Seed"
              className="w-24 px-1 py-1 bg-transparent text-[11px] font-mono font-medium focus:outline-none"
              style={{ color: 'var(--hg-fg)' }}
            />
            <button
              type="button"
              onClick={handleCopySeed}
              title="Copy seed"
              className="p-1.5 rounded-lg transition-all cursor-pointer hover:brightness-125"
              style={{ color: copiedSeed ? 'var(--hg-accent)' : 'var(--hg-muted-fg)' }}
            >
              {copiedSeed ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => updateParam('seedLocked', !params.seedLocked)}
              aria-pressed={params.seedLocked}
              title={params.seedLocked ? 'Unlock seed' : 'Lock seed'}
              className={cn(
                'p-1.5 rounded-lg transition-all cursor-pointer',
                params.seedLocked ? 'hg-bevel-raised' : 'hover:brightness-125'
              )}
              style={{
                color: params.seedLocked ? 'var(--hg-accent)' : 'var(--hg-muted-fg)',
              }}
            >
              {params.seedLocked ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <Unlock className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                applyParamsWithHistory(
                  (prev) => ({
                    ...prev,
                    seed: generateUniqueNonRepeatingSeed(prev),
                  }),
                  true
                )
              }
              title="Roll unique seed"
              className="p-1.5 rounded-lg transition-all cursor-pointer hover:brightness-125"
              style={{ color: 'var(--hg-accent)' }}
            >
              <Dices className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Segmented Undo / Redo Pair */}
          <div
            className="hg-bevel-well flex items-center border rounded-xl p-0.5"
            style={{
              borderColor: 'var(--hg-line)',
              backgroundColor: 'var(--hg-surface-2)',
            }}
          >
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo (Ctrl+Z)"
              className="p-1.5 rounded-lg disabled:opacity-30 transition-all cursor-pointer hover:brightness-125"
              style={{ color: 'var(--hg-fg)' }}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo (Ctrl+Y)"
              className="p-1.5 rounded-lg disabled:opacity-30 transition-all cursor-pointer hover:brightness-125"
              style={{ color: 'var(--hg-fg)' }}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleRandomizeAll}
            className="hg-bevel-raised h-8 px-3 border rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap hover:brightness-115"
            style={{
              borderColor: 'var(--hg-line)',
              color: 'var(--hg-fg)',
            }}
          >
            <Shuffle className="w-3.5 h-3.5" style={{ color: 'var(--hg-muted-fg)' }} />
            Randomize
          </button>

          <button
            type="button"
            onClick={handleRegenerateProcedural}
            className="h-8 px-3.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--hg-fg)',
              color: 'var(--hg-bg)',
            }}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isRenderingStage && 'animate-spin')} />
            Regenerate
          </button>

          {editingGalleryId ? (
            <>
              <button
                type="button"
                disabled={isSavingToGallery}
                onClick={() => handleSaveCurrentToGallery(editingGalleryId)}
                className="h-8 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                {justSavedLabel === 'Updated!' ? 'Updated!' : 'Update Item'}
              </button>
              <button
                type="button"
                disabled={isSavingToGallery}
                onClick={() => handleSaveCurrentToGallery(null)}
                className="hg-bevel-raised h-8 px-3 border rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60 hover:brightness-115"
                style={{
                  borderColor: 'var(--hg-line)',
                  color: 'var(--hg-fg)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Save Copy
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isSavingToGallery}
              onClick={() => handleSaveCurrentToGallery(null)}
              className={cn(
                'h-8 px-3.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60',
                justSavedLabel
                  ? 'bg-emerald-600 text-white'
                  : 'hg-bevel-raised border hover:brightness-115'
              )}
              style={
                justSavedLabel
                  ? undefined
                  : {
                      borderColor: 'var(--hg-line)',
                      color: 'var(--hg-fg)',
                    }
              }
            >
              {justSavedLabel ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {isSavingToGallery
                ? 'Saving...'
                : justSavedLabel ||
                  (gallery.length > 0 ? `Add to Gallery (${gallery.length})` : 'Add to Gallery')}
            </button>
          )}

          <button
            type="button"
            disabled={Boolean(exportProgress?.active)}
            onClick={() => exportSingleFullRes(params)}
            className="h-8 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--hg-accent)',
              color: 'var(--hg-accent-ink)',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Export{' '}
            {params.resolutionPreset === 'Custom'
              ? `${targetDims.width}px`
              : params.resolutionPreset}
          </button>

          {/* Scoped Light / Dark Theme Segmented Switch */}
          <div
            className="hg-chip h-8 p-0.5 rounded-xl flex items-center gap-0.5 shrink-0"
            role="group"
            aria-label="Generative Background theme"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              title="Light theme"
              className={cn(
                'h-6.5 w-6.5 rounded-lg flex items-center justify-center cursor-pointer transition-all',
                theme === 'light' && 'hg-bevel-raised'
              )}
              style={{
                color: theme === 'light' ? 'var(--hg-accent)' : 'var(--hg-muted-fg)',
              }}
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              title="Dark theme"
              className={cn(
                'h-6.5 w-6.5 rounded-lg flex items-center justify-center cursor-pointer transition-all',
                theme === 'dark' && 'hg-bevel-raised'
              )}
              style={{
                color: theme === 'dark' ? 'var(--hg-accent)' : 'var(--hg-muted-fg)',
              }}
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Render Error Alert */}
      {errorMsg && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-rose-500/12 border border-rose-500/35 rounded-xl text-xs text-rose-400">
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-400 hover:text-rose-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Editing Gallery Item Banner */}
      {editingGalleryId && (
        <div
          className="hg-panel flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-xs"
          style={{
            borderColor: 'var(--hg-accent)',
            color: 'var(--hg-fg)',
          }}
        >
          <div className="flex items-center gap-2 font-medium">
            <Pencil className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-accent)' }} />
            <span>
              Editing gallery item{' '}
              <span className="font-mono font-bold" style={{ color: 'var(--hg-accent)' }}>
                {editingGalleryId}
              </span>{' '}
              — changes preview live and apply on Update Item or Export.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEditingGalleryId(null)}
            className="text-[11px] font-semibold cursor-pointer whitespace-nowrap hover:opacity-100 opacity-85"
            style={{ color: 'var(--hg-accent)' }}
          >
            Exit Edit Mode
          </button>
        </div>
      )}

      {/* Progress Banners */}
      {batchProgress?.active && (
        <div className="hg-panel rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div
              className="flex items-center justify-between text-xs font-semibold"
              style={{ color: 'var(--hg-fg)' }}
            >
              <span className="truncate">{batchProgress.label}</span>
              <span
                className="font-mono tabular-nums ml-2"
                style={{ color: 'var(--hg-accent)' }}
              >
                {batchProgress.completed}/{batchProgress.total}
              </span>
            </div>
            <div
              className="hg-bevel-well w-full h-1.5 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--hg-surface-2)' }}
            >
              <div
                className="h-full transition-all duration-150"
                style={{
                  backgroundColor: 'var(--hg-accent)',
                  width: `${Math.max(4, Math.round((batchProgress.completed / Math.max(1, batchProgress.total)) * 100))}%`,
                }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => batchAbortRef.current?.abort()}
            className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-400 rounded-lg text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap transition-colors"
          >
            Cancel Batch
          </button>
        </div>
      )}

      {exportProgress?.active && (
        <div className="hg-panel rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div
              className="flex items-center justify-between text-xs font-semibold"
              style={{ color: 'var(--hg-fg)' }}
            >
              <span className="truncate">{exportProgress.label}</span>
              <span
                className="font-mono tabular-nums ml-2"
                style={{ color: 'var(--hg-accent)' }}
              >
                {exportProgress.completed}/{exportProgress.total}
              </span>
            </div>
            <div
              className="hg-bevel-well w-full h-1.5 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--hg-surface-2)' }}
            >
              <div
                className="h-full transition-all duration-150"
                style={{
                  backgroundColor: 'var(--hg-accent)',
                  width: `${Math.max(8, Math.round((exportProgress.completed / Math.max(1, exportProgress.total)) * 100))}%`,
                }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => exportAbortRef.current?.abort()}
            className="hg-bevel-raised px-3 py-1.5 border rounded-lg text-xs font-semibold cursor-pointer shrink-0 hover:brightness-115"
            style={{
              borderColor: 'var(--hg-line)',
              color: 'var(--hg-fg)',
            }}
          >
            Cancel Export
          </button>
        </div>
      )}

      {/* MAIN SPLIT WORKBENCH: Large Interactive Preview Stage (Left) + Docked Side Editing Tools (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px] gap-3.5 items-start">
        {/* LEFT: Clean Studio Interactive Preview Stage */}
        <section className="hg-panel rounded-2xl overflow-hidden min-w-0 flex flex-col">
          {/* Collapsible Interactive Canvas Editing Tools (shown on toggle or when Brush/Box/Element active) */}
          {(showCanvasTools || activeTool !== 'focal') && (
            <div
              className="px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2"
              style={{
                borderColor: 'var(--hg-line)',
                backgroundColor: 'var(--hg-surface)',
              }}
            >
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: 'focal', label: 'Move Focal', icon: <MousePointer2 className="w-3.5 h-3.5" /> },
                    {
                      id: 'brush',
                      label: maskMode === 'erase' ? 'Erase Brush' : 'Patch Brush',
                      icon: <Eraser className="w-3.5 h-3.5" />,
                    },
                    {
                      id: 'box',
                      label: maskMode === 'erase' ? 'Box Remove' : 'Box Patch',
                      icon: <SquareDashedMousePointer className="w-3.5 h-3.5" />,
                    },
                    { id: 'element', label: 'Move / Resize', icon: <Move className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((tool) => {
                  const active = activeTool === tool.id;
                  const isMaskTool = tool.id === 'brush' || tool.id === 'box';
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        setActiveTool(tool.id);
                        if (isMaskTool || tool.id === 'element') {
                          setInspectorTab('layers');
                        }
                      }}
                      className={cn(
                        'px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap',
                        active
                          ? isMaskTool && maskMode === 'erase'
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : ''
                          : 'hg-bevel-raised hover:brightness-115'
                      )}
                      style={
                        active
                          ? isMaskTool && maskMode === 'erase'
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
                      {tool.icon}
                      <span>{tool.label}</span>
                    </button>
                  );
                })}

                {(activeTool === 'brush' || activeTool === 'box') && (
                  <div
                    className="flex flex-wrap items-center gap-2 ml-1 pl-2 border-l"
                    style={{ borderColor: 'var(--hg-line)' }}
                  >
                    <select
                      value={maskMode}
                      onChange={(e) => setMaskMode(e.target.value as MaskActionMode)}
                      aria-label="Mask tool action"
                      className="hg-bevel-well px-2 py-1 border rounded-md text-[10px] font-semibold focus:outline-none"
                      style={{
                        borderColor: 'var(--hg-line)',
                        backgroundColor: 'var(--hg-surface-2)',
                        color: 'var(--hg-fg)',
                      }}
                    >
                      <option value="erase">Mode: Erase Base</option>
                      <option value="patch-color">Mode: Color Replace</option>
                      <option value="patch-blur">Mode: Blur Patch</option>
                    </select>
                    {maskMode === 'patch-color' && (
                      <input
                        type="color"
                        value={maskPatchColor}
                        onChange={(e) => setMaskPatchColor(e.target.value)}
                        title="Patch fill color"
                        className="w-5 h-5 rounded border cursor-pointer bg-transparent p-0"
                        style={{ borderColor: 'var(--hg-line)' }}
                      />
                    )}
                    {activeTool === 'brush' && (
                      <label
                        className="flex items-center gap-1.5 text-[10px] font-semibold"
                        style={{ color: 'var(--hg-muted-fg)' }}
                      >
                        <span>Size</span>
                        <input
                          type="range"
                          min={1}
                          max={18}
                          value={Math.round(brushRadius * 100)}
                          onChange={(e) => setBrushRadius(Number(e.target.value) / 100)}
                          className="hg-slider w-14 cursor-pointer"
                        />
                        <span
                          className="font-mono tabular-nums w-6"
                          style={{ color: 'var(--hg-fg)' }}
                        >
                          {Math.round(brushRadius * 100)}%
                        </span>
                      </label>
                    )}
                    <label
                      className="flex items-center gap-1.5 text-[10px] font-semibold"
                      style={{ color: 'var(--hg-muted-fg)' }}
                    >
                      <span>Feather</span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={brushFeather}
                        onChange={(e) => setBrushFeather(Number(e.target.value))}
                        className="hg-slider w-14 cursor-pointer"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParam('flipX', !params.flipX)}
                  aria-pressed={Boolean(params.flipX)}
                  title="Flip horizontally"
                  className={cn(
                    'p-1.5 border rounded-lg cursor-pointer transition-all',
                    params.flipX ? '' : 'hg-bevel-raised hover:brightness-115'
                  )}
                  style={
                    params.flipX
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
                  <FlipHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('flipY', !params.flipY)}
                  aria-pressed={Boolean(params.flipY)}
                  title="Flip vertically"
                  className={cn(
                    'p-1.5 border rounded-lg cursor-pointer transition-all',
                    params.flipY ? '' : 'hg-bevel-raised hover:brightness-115'
                  )}
                  style={
                    params.flipY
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
                  <FlipVertical className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRunStageQualityCheck}
                  className="hg-bevel-raised px-2.5 py-1.5 border rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap hover:brightness-115"
                  style={{
                    borderColor: 'var(--hg-line)',
                    color: 'var(--hg-fg)',
                  }}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Quality
                </button>
              </div>
            </div>
          )}

          {/* Clean Studio Viewport Mat (Fixed viewport height so zooming scrolls internally without pushing bottom bar down) */}
          <div
            ref={stageViewportRef}
            className={cn(
              'hg-scrollbar relative w-full h-[380px] sm:h-[520px] lg:h-[calc(100dvh-205px)] lg:min-h-[440px] lg:max-h-[710px] overflow-auto transition-colors',
              stageBackdrop === 'white'
                ? 'bg-white'
                : stageBackdrop === 'black'
                  ? 'bg-[#040507]'
                  : theme === 'dark'
                    ? 'bg-[#050607]'
                    : 'bg-[#e6ecee]'
            )}
            style={{
              containerType: 'size',
              ...(stageBackdrop === 'alpha' || (params.transparentBackground && stageMeta.supportsTransparency && stageBackdrop === 'art')
                ? theme === 'dark'
                  ? {
                      backgroundColor: '#12151a',
                      backgroundImage:
                        'linear-gradient(45deg, #1d222a 25%, transparent 25%), linear-gradient(-45deg, #1d222a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1d222a 75%), linear-gradient(-45deg, transparent 75%, #1d222a 75%)',
                      backgroundSize: '20px 20px',
                      backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                    }
                  : {
                      backgroundColor: '#f1f5f9',
                      backgroundImage:
                        'linear-gradient(45deg, #dfe4ea 25%, transparent 25%), linear-gradient(-45deg, #dfe4ea 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #dfe4ea 75%), linear-gradient(-45deg, transparent 75%, #dfe4ea 75%)',
                      backgroundSize: '20px 20px',
                      backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                    }
                : undefined),
            }}
          >
            <div className="min-w-full min-h-full w-max h-max p-5 sm:p-8 flex items-center justify-center">
              <div
                ref={stageContainerRef}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                style={{
                  ...stageAspectStyle,
                  width: `calc(min(calc(100cqw - 56px), calc((100cqh - 56px) * ${stageAspectRatio.toFixed(4)})) * ${stageZoom.toFixed(3)})`,
                  ...(stageBackdrop === 'alpha'
                    ? theme === 'dark'
                      ? {
                          backgroundColor: '#12151a',
                          backgroundImage:
                            'linear-gradient(45deg, #1d222a 25%, transparent 25%), linear-gradient(-45deg, #1d222a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1d222a 75%), linear-gradient(-45deg, transparent 75%, #1d222a 75%)',
                          backgroundSize: '18px 18px',
                          backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                        }
                      : {
                          backgroundColor: '#f8fafc',
                          backgroundImage:
                            'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                          backgroundSize: '18px 18px',
                          backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                        }
                    : undefined),
                }}
                className={cn(
                'relative shrink-0 overflow-hidden flex items-center justify-center touch-none select-none transition-shadow',
                showCanvasFrame
                  ? theme === 'dark' || stageBackdrop === 'black'
                    ? 'border border-white/15 shadow-[0_18px_46px_-10px_rgba(0,0,0,0.82)]'
                    : 'border border-black/10 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.18)]'
                  : 'shadow-sm',
                stageCursorClass
              )}
            >
              {stagePreviewUrl ? (
                <img
                  src={stagePreviewUrl}
                  alt={stageMeta.conceptTitle}
                  draggable={false}
                  className="w-full h-full object-contain block pointer-events-none select-none"
                />
              ) : (
                <div
                  className="w-full h-full min-h-[320px] animate-pulse"
                  style={{ backgroundColor: 'var(--hg-surface-2)' }}
                />
              )}

              {/* Interactive SVG Overlay: Grid Guides, Safe Margin Guides, Brush Stroke Preview, Box Selection, Element Bounds + Resize Handles */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                {showGridGuides && (
                  <g stroke="rgba(100,116,139,0.45)" strokeWidth="0.25">
                    <line x1="33.33" y1="0" x2="33.33" y2="100" />
                    <line x1="66.67" y1="0" x2="66.67" y2="100" />
                    <line x1="0" y1="33.33" x2="100" y2="33.33" />
                    <line x1="0" y1="66.67" x2="100" y2="66.67" />
                  </g>
                )}

                {showSafeGuides && (
                  <rect
                    x="6"
                    y="6"
                    width="88"
                    height="88"
                    fill="none"
                    strokeDasharray="1.5 1.5"
                    strokeWidth="0.32"
                    stroke="rgba(79,70,229,0.55)"
                  />
                )}

                {/* Focal Crosshair when dragging */}
                {dragInteraction?.kind === 'focal' && (
                  <g stroke="rgba(99,102,241,0.9)" strokeWidth="0.4">
                    <line
                      x1={dragInteraction.currX * 100 - 3}
                      y1={dragInteraction.currY * 100}
                      x2={dragInteraction.currX * 100 + 3}
                      y2={dragInteraction.currY * 100}
                    />
                    <line
                      x1={dragInteraction.currX * 100}
                      y1={dragInteraction.currY * 100 - 3}
                      x2={dragInteraction.currX * 100}
                      y2={dragInteraction.currY * 100 + 3}
                    />
                  </g>
                )}

                {/* Live Brush Stroke Preview */}
                {dragInteraction?.kind === 'brush' &&
                  dragInteraction.points &&
                  dragInteraction.points.length > 0 && (
                    <polyline
                      fill="none"
                      stroke={maskMode === 'erase' ? 'rgba(244,63,94,0.68)' : 'rgba(79,70,229,0.68)'}
                      strokeWidth={Math.max(2, brushRadius * 200)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={dragInteraction.points
                        .map((p) => `${(p.x * 100).toFixed(2)},${(p.y * 100).toFixed(2)}`)
                        .join(' ')}
                    />
                  )}

                {/* Live Box Marquee */}
                {dragInteraction?.kind === 'box' && (
                  <rect
                    x={Math.min(dragInteraction.startX, dragInteraction.currX) * 100}
                    y={Math.min(dragInteraction.startY, dragInteraction.currY) * 100}
                    width={Math.abs(dragInteraction.currX - dragInteraction.startX) * 100}
                    height={Math.abs(dragInteraction.currY - dragInteraction.startY) * 100}
                    fill={maskMode === 'erase' ? 'rgba(244,63,94,0.18)' : 'rgba(79,70,229,0.18)'}
                    stroke={maskMode === 'erase' ? 'rgba(244,63,94,0.95)' : 'rgba(79,70,229,0.95)'}
                    strokeWidth="0.45"
                    strokeDasharray="1.5 1.2"
                  />
                )}

                {/* Custom Element Selection Bounds + Corner Resize Handle */}
                {activeTool === 'element' &&
                  (params.customElements || [])
                    .filter((el) => el.enabled)
                    .map((el) => {
                      const isSelected = el.id === selectedElementId;
                      const { wNorm, hNorm } = getElementNormBounds(el);
                      const bx = clampNum(el.x - wNorm * 0.5, 0, 1) * 100;
                      const by = clampNum(el.y - hNorm * 0.5, 0, 1) * 100;
                      const bw = Math.min(100 - bx, wNorm * 100);
                      const bh = Math.min(100 - by, hNorm * 100);
                      const hx = clampNum(el.x + wNorm * 0.5, 0.02, 0.98) * 100;
                      const hy = clampNum(el.y + hNorm * 0.5, 0.02, 0.98) * 100;
                      return (
                        <g key={el.id}>
                          {isSelected && (
                            <>
                              <rect
                                x={bx}
                                y={by}
                                width={Math.max(2, bw)}
                                height={Math.max(2, bh)}
                                fill="none"
                                stroke="rgba(79,70,229,0.9)"
                                strokeWidth="0.45"
                                strokeDasharray="1.4 1"
                              />
                              <circle
                                cx={hx}
                                cy={hy}
                                r={2.2}
                                fill="rgba(255,255,255,0.98)"
                                stroke="rgba(79,70,229,0.95)"
                                strokeWidth="0.6"
                              />
                            </>
                          )}
                          <circle
                            cx={el.x * 100}
                            cy={el.y * 100}
                            r={isSelected ? 2.1 : 1.5}
                            fill={isSelected ? 'rgba(79,70,229,0.9)' : 'rgba(255,255,255,0.75)'}
                            stroke="rgba(255,255,255,0.95)"
                            strokeWidth="0.45"
                          />
                        </g>
                      );
                    })}
              </svg>
              </div>
            </div>
          </div>

          {/* Sleek Studio Bottom Info & View Control Bar */}
          <div
            className="px-4 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{
              borderColor: 'var(--hg-line)',
              backgroundColor: 'var(--hg-surface)',
              color: 'var(--hg-muted-fg)',
            }}
          >
            <div
              title={`${stageMeta.resolvedCategory} · ${stageMeta.styleName} · ${stageMeta.conceptTitle} (${params.seed})`}
              className="flex flex-wrap items-center gap-2 min-w-0 font-mono text-[11px] tabular-nums"
              style={{ color: 'var(--hg-muted-fg)' }}
            >
              <span className="font-medium" style={{ color: 'var(--hg-fg)' }}>
                {targetDims.width} × {targetDims.height} px
              </span>
              <span className="opacity-40" aria-hidden="true">·</span>
              <span>{targetDims.aspectLabel}</span>
              <span className="opacity-40" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleRegenerateProcedural}
                className="transition-opacity hover:opacity-100 opacity-85 cursor-pointer font-mono inline-flex items-center gap-1"
                style={{ color: 'var(--hg-accent)' }}
              >
                <RefreshCw className="w-3 h-3" />
                Recompose
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 ml-auto">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[11px] mr-0.5 hidden sm:inline"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  Backdrop
                </span>
                <div
                  className="hg-bevel-well flex items-center gap-0.5 p-0.5 rounded-lg border"
                  style={{
                    borderColor: 'var(--hg-line)',
                    backgroundColor: 'var(--hg-surface-2)',
                  }}
                >
                  {(['art', 'alpha', 'white', 'black'] as const).map((mode) => {
                    const label =
                      mode === 'art'
                        ? 'Art'
                        : mode === 'alpha'
                          ? 'Alpha'
                          : mode === 'white'
                            ? 'White'
                            : 'Black';
                    const active = stageBackdrop === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setStageBackdrop(mode)}
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[11px] font-medium transition-all cursor-pointer',
                          active ? 'hg-bevel-raised' : 'opacity-70 hover:opacity-100'
                        )}
                        style={{
                          color: active ? 'var(--hg-accent)' : 'var(--hg-fg)',
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <span
                className="w-px h-4"
                style={{ backgroundColor: 'var(--hg-line)' }}
                aria-hidden="true"
              />

              <div className="flex items-center gap-0.5">
                {[
                  {
                    active: showCanvasFrame,
                    onClick: () => setShowCanvasFrame((v) => !v),
                    title: 'Toggle canvas border',
                    icon: <Square className="w-3.5 h-3.5" />,
                  },
                  {
                    active: showGridGuides,
                    onClick: () => setShowGridGuides((v) => !v),
                    title: 'Toggle composition grid',
                    icon: <Grid3X3 className="w-3.5 h-3.5" />,
                  },
                  {
                    active: showSafeGuides,
                    onClick: () => setShowSafeGuides((v) => !v),
                    title: 'Toggle safe margin guides',
                    icon: <SquareDashed className="w-3.5 h-3.5" />,
                  },
                  {
                    active: showCanvasTools || activeTool !== 'focal',
                    onClick: () => setShowCanvasTools((v) => !v),
                    title: 'Toggle canvas editing tools & quality check',
                    icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
                  },
                ].map((btn) => (
                  <button
                    key={btn.title}
                    type="button"
                    onClick={btn.onClick}
                    aria-pressed={btn.active}
                    title={btn.title}
                    className={cn(
                      'p-1.5 rounded-lg transition-all cursor-pointer',
                      btn.active ? 'hg-bevel-raised' : 'opacity-65 hover:opacity-100'
                    )}
                    style={{
                      color: btn.active ? 'var(--hg-accent)' : 'var(--hg-fg)',
                    }}
                  >
                    {btn.icon}
                  </button>
                ))}
              </div>

              <span
                className="w-px h-4"
                style={{ backgroundColor: 'var(--hg-line)' }}
                aria-hidden="true"
              />

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setStageZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  title="Zoom out"
                  className="p-1.5 rounded-lg opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--hg-fg)' }}
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStageZoom(1)}
                  title="Reset zoom to 100%"
                  className="px-1.5 py-0.5 rounded-md font-mono text-[11px] tabular-nums opacity-85 hover:opacity-100 transition-opacity cursor-pointer min-w-[42px] text-center"
                  style={{ color: 'var(--hg-fg)' }}
                >
                  {Math.round(stageZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setStageZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
                  title="Zoom in"
                  className="p-1.5 rounded-lg opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--hg-fg)' }}
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStageZoom(1)}
                  title="Fit to screen"
                  className="p-1.5 rounded-lg opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--hg-fg)' }}
                >
                  <Scan className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!stagePreviewUrl) return;
                    setLightboxItem({
                      previewUrl: stagePreviewUrl,
                      params: cloneTechBgParams(params),
                      width: targetDims.width,
                      height: targetDims.height,
                      aspectLabel: targetDims.aspectLabel,
                      resolvedCategory: stageMeta.resolvedCategory,
                      styleName: stageMeta.styleName,
                      conceptTitle: stageMeta.conceptTitle,
                      id: 'STAGE',
                      qualityReport: stageQualityReport || undefined,
                    });
                  }}
                  title="Fullscreen preview"
                  className="p-1.5 rounded-lg opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--hg-fg)' }}
                >
                  <Expand className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Expandable Stock Quality Check Drawer */}
          {showQualityDrawer && stageQualityReport && (
            <div
              className="border-t p-4 space-y-3"
              style={{
                borderColor: 'var(--hg-line)',
                backgroundColor: 'var(--hg-surface)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" style={{ color: 'var(--hg-accent)' }} />
                  <span className="text-xs font-bold" style={{ color: 'var(--hg-fg)' }}>
                    Technical Stock Quality Guidance — {stageQualityReport.overallTier}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQualityDrawer(false)}
                  className="cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--hg-fg)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {stageQualityReport.checks.map((c) => (
                  <div
                    key={c.id}
                    className="hg-bevel border rounded-xl p-3 space-y-1"
                    style={{
                      borderColor: 'var(--hg-line)',
                      backgroundColor: 'var(--hg-surface-2)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--hg-fg)' }}
                      >
                        {c.label}
                      </span>
                      {c.status === 'pass' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : c.status === 'review' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      )}
                    </div>
                    <div
                      className="text-[11px] font-mono tabular-nums font-semibold"
                      style={{ color: 'var(--hg-accent)' }}
                    >
                      {c.value}
                    </div>
                    <p
                      className="text-[11px] leading-snug"
                      style={{ color: 'var(--hg-muted-fg)' }}
                    >
                      {c.guidance}
                    </p>
                  </div>
                ))}
              </div>

              <p
                className="text-[11px] italic"
                style={{ color: 'var(--hg-muted-fg)' }}
              >
                {stageQualityReport.disclaimer}
              </p>
            </div>
          )}
        </section>

        {/* RIGHT: Docked Side Editing Tools Inspector */}
        <BgStudioInspector
          theme={theme}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          params={params}
          updateParam={updateParam}
          commitParamsMutation={(updater) => applyParamsWithHistory(updater, true)}
          livePalette={livePalette}
          onSwatchChange={handleSwatchChange}
          onResetDefaults={handleResetDefaults}
          activeTool={activeTool}
          onToolChange={setActiveTool}
          brushRadius={brushRadius}
          onBrushRadiusChange={setBrushRadius}
          brushFeather={brushFeather}
          onBrushFeatherChange={setBrushFeather}
          maskMode={maskMode}
          onMaskModeChange={setMaskMode}
          maskPatchColor={maskPatchColor}
          onMaskPatchColorChange={setMaskPatchColor}
          maskPatchOpacity={maskPatchOpacity}
          onMaskPatchOpacityChange={setMaskPatchOpacity}
          onConvertMaskToElement={handleConvertMaskToElement}
          selectedElementId={selectedElementId}
          onSelectElementId={setSelectedElementId}
          supportsTransparency={stageMeta.supportsTransparency}
          targetDims={targetDims}
          exportSettings={exportSettings}
          onExportSettingsChange={setExportSettings}
          customBatchQty={customBatchQty}
          onCustomBatchQtyChange={setCustomBatchQty}
          batchActive={Boolean(batchProgress?.active)}
          onRunBatch={handleRunBatch}
          exportActive={Boolean(exportProgress?.active)}
          onExportFullRes={() => exportSingleFullRes(params)}
        />
      </div>

      {/* GENERATED GALLERY */}
      <section
        ref={gallerySectionRef}
        className="hg-panel rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
          style={{ borderColor: 'var(--hg-line-soft)' }}
        >
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold" style={{ color: 'var(--hg-fg)' }}>
              Generated Gallery ({gallery.length})
            </h3>
            <div
              className="hg-bevel-well flex items-center gap-0.5 p-0.5 rounded-lg border"
              style={{
                borderColor: 'var(--hg-line)',
                backgroundColor: 'var(--hg-surface-2)',
              }}
            >
              <button
                type="button"
                onClick={() => setGalleryFilter('all')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all',
                  galleryFilter === 'all' ? 'hg-bevel-raised' : 'opacity-70 hover:opacity-100'
                )}
                style={{
                  color: galleryFilter === 'all' ? 'var(--hg-accent)' : 'var(--hg-fg)',
                }}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setGalleryFilter('favorites')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all',
                  galleryFilter === 'favorites'
                    ? 'hg-bevel-raised'
                    : 'opacity-70 hover:opacity-100'
                )}
                style={{
                  color: galleryFilter === 'favorites' ? 'var(--hg-accent)' : 'var(--hg-fg)',
                }}
              >
                Favorites ({gallery.filter((g) => g.favorite).length})
              </button>
            </div>
          </div>

          {gallery.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="hg-bevel-raised px-2.5 py-1.5 border rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:brightness-115"
                style={{
                  borderColor: 'var(--hg-line)',
                  color: 'var(--hg-fg)',
                }}
              >
                {filteredGallery.length > 0 &&
                filteredGallery.every((g) => selectedIds.has(g.id)) ? (
                  <span
                    className="w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--hg-accent)',
                      borderColor: 'var(--hg-accent)',
                      color: 'var(--hg-accent-ink)',
                    }}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                ) : (
                  <span
                    className="w-3.5 h-3.5 rounded-[4px] border-2 block"
                    style={{ borderColor: 'var(--hg-muted-fg)' }}
                  />
                )}
                Select All
              </button>

              {selectedIds.size > 0 && (
                <button
                  type="button"
                  disabled={Boolean(exportProgress?.active)}
                  onClick={handleBatchZipExport}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--hg-accent)',
                    color: 'var(--hg-accent-ink)',
                  }}
                >
                  <Package className="w-3.5 h-3.5" />
                  Download ZIP ({selectedIds.size})
                </button>
              )}

              <button
                type="button"
                onClick={handleClearGallery}
                className="px-2.5 py-1.5 bg-rose-500/12 hover:bg-rose-500/20 text-rose-400 border border-rose-500/35 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {filteredGallery.length === 0 ? (
          <div className="py-10 text-center space-y-2.5">
            <p className="text-sm font-semibold" style={{ color: 'var(--hg-fg)' }}>
              {gallery.length === 0
                ? 'No generated backgrounds in your gallery yet'
                : 'No favorites marked yet'}
            </p>
            <p
              className="text-xs max-w-md mx-auto"
              style={{ color: 'var(--hg-muted-fg)' }}
            >
              Customize on the live stage above and click Add to Gallery, or use the Export tab in the right inspector (+5, +10, +20, +50). Every saved item can be reopened in the editor anytime.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {filteredGallery.map((item) => {
              const selected = selectedIds.has(item.id);
              const isBeingEdited = editingGalleryId === item.id;
              return (
                <div
                  key={item.id}
                  className={cn(
                    'hg-bevel border rounded-xl overflow-hidden transition-all flex flex-col',
                    isBeingEdited && 'ring-2 ring-emerald-500/30',
                    !isBeingEdited && selected && 'ring-1 ring-[var(--hg-accent)]'
                  )}
                  style={{
                    borderColor: isBeingEdited
                      ? '#10b981'
                      : selected
                        ? 'var(--hg-accent)'
                        : 'var(--hg-line)',
                    backgroundColor: 'var(--hg-surface)',
                  }}
                >
                  <div
                    className="relative w-full overflow-hidden cursor-pointer group"
                    style={
                      item.params.transparentBackground
                        ? theme === 'dark'
                          ? {
                              backgroundColor: '#12151a',
                              backgroundImage:
                                'linear-gradient(45deg, #1d222a 25%, transparent 25%), linear-gradient(-45deg, #1d222a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1d222a 75%), linear-gradient(-45deg, transparent 75%, #1d222a 75%)',
                              backgroundSize: '16px 16px',
                              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                            }
                          : {
                              backgroundColor: '#f1f5f9',
                              backgroundImage:
                                'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                              backgroundSize: '16px 16px',
                              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                            }
                        : { backgroundColor: 'var(--hg-surface-2)' }
                    }
                    onClick={() =>
                      setLightboxItem({
                        previewUrl: item.previewUrl,
                        params: cloneTechBgParams(item.params),
                        width: item.width,
                        height: item.height,
                        aspectLabel: item.aspectLabel,
                        resolvedCategory: item.resolvedCategory,
                        styleName: item.styleName,
                        conceptTitle: item.conceptTitle,
                        id: item.id,
                        qualityReport: item.qualityReport,
                      })
                    }
                  >
                    <img
                      src={item.previewUrl}
                      alt={item.conceptTitle}
                      className="w-full h-auto max-h-80 object-cover block group-hover:scale-[1.02] transition-transform duration-200"
                    />
                    <button
                      type="button"
                      aria-pressed={selected}
                      aria-label={selected ? 'Deselect background' : 'Select background for ZIP'}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSelect(item.id);
                      }}
                      className={cn(
                        'absolute top-2.5 left-2.5 w-7 h-7 rounded-lg flex items-center justify-center border transition-colors cursor-pointer backdrop-blur-[2px]',
                        selected
                          ? ''
                          : 'bg-black/55 hover:bg-black/75 border-white/60 text-white'
                      )}
                      style={
                        selected
                          ? {
                              backgroundColor: 'var(--hg-accent)',
                              borderColor: 'var(--hg-accent)',
                              color: 'var(--hg-accent-ink)',
                            }
                          : undefined
                      }
                      title={selected ? 'Selected for ZIP' : 'Select for ZIP'}
                    >
                      {selected ? (
                        <Check className="w-4 h-4 stroke-[2.75]" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-[4px] border-2 border-white/90 block" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(item.id);
                      }}
                      className="hg-chip absolute top-2.5 right-2.5 p-1.5 rounded-lg cursor-pointer"
                      title="Favorite"
                    >
                      <Heart
                        className={cn(
                          'w-3.5 h-3.5',
                          item.favorite ? 'fill-rose-500 text-rose-500' : ''
                        )}
                        style={item.favorite ? undefined : { color: 'var(--hg-fg)' }}
                      />
                    </button>
                  </div>

                  <div
                    className="p-3 space-y-2.5 flex-1 flex flex-col justify-between"
                    style={{ backgroundColor: 'var(--hg-surface)' }}
                  >
                    <div>
                      <div
                        className="text-xs font-bold truncate"
                        style={{ color: 'var(--hg-fg)' }}
                      >
                        {item.conceptTitle}
                      </div>
                      <div
                        className="text-[11px] truncate mt-0.5"
                        style={{ color: 'var(--hg-muted-fg)' }}
                      >
                        {item.resolvedCategory}
                        {item.styleName ? ` · ${item.styleName}` : ''}
                      </div>
                      <div
                        className="text-[11px] font-mono tabular-nums mt-1 flex flex-wrap items-center gap-x-1.5"
                        style={{ color: 'var(--hg-muted-fg)' }}
                      >
                        <span>
                          {item.width}×{item.height}
                        </span>
                        <span>·</span>
                        <span>{item.aspectLabel}</span>
                        <span>·</span>
                        <span>{item.params.seed}</span>
                      </div>
                      {item.qualityReport && (
                        <div className="text-[11px] text-emerald-400 font-medium mt-1">
                          Quality: {item.qualityReport.overallTier}
                        </div>
                      )}
                    </div>

                    <div
                      className="flex items-center justify-between gap-1.5 pt-2 border-t"
                      style={{ borderColor: 'var(--hg-line-soft)' }}
                    >
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleRegenerateGalleryItem(item.id)}
                          title="Regenerate seed"
                          className="p-1.5 rounded-lg opacity-75 hover:opacity-100 cursor-pointer transition-opacity"
                          style={{ color: 'var(--hg-fg)' }}
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRunItemQualityCheck(item)}
                          title="Stock Quality Check"
                          className="p-1.5 rounded-lg opacity-75 hover:opacity-100 cursor-pointer transition-opacity"
                          style={{ color: 'var(--hg-fg)' }}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadIntoEditor(item)}
                          title="Open in Studio Editor"
                          className={cn(
                            'px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors',
                            isBeingEdited
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                              : 'hover:opacity-100 opacity-90'
                          )}
                          style={
                            isBeingEdited
                              ? undefined
                              : { color: 'var(--hg-accent)' }
                          }
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGalleryItem(item.id)}
                          title="Delete"
                          className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:text-rose-400 cursor-pointer transition-all"
                          style={{ color: 'var(--hg-muted-fg)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(exportProgress?.active)}
                        onClick={() => exportSingleFullRes(item.params, item.id)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap transition-opacity hover:opacity-90"
                        style={{
                          backgroundColor: 'var(--hg-fg)',
                          color: 'var(--hg-bg)',
                        }}
                      >
                        <Download className="w-3 h-3" />
                        Full-Res
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Fullscreen Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/88 backdrop-blur-md flex flex-col p-3.5 sm:p-6"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-3 text-white pb-3 border-b border-white/12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="text-sm font-bold break-words">
                {lightboxItem.conceptTitle} · {lightboxItem.resolvedCategory}
                {lightboxItem.styleName ? ` · ${lightboxItem.styleName}` : ''}
              </div>
              <div className="text-xs text-white/60 font-mono tabular-nums mt-0.5">
                {lightboxItem.width} × {lightboxItem.height} px · {lightboxItem.aspectLabel} ·{' '}
                {lightboxItem.params.seed}
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {lightboxItem.id !== 'STAGE' && (
                <button
                  type="button"
                  onClick={() => {
                    const found = gallery.find((g) => g.id === lightboxItem.id);
                    if (found) handleLoadIntoEditor(found);
                    setLightboxItem(null);
                  }}
                  className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/15 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit in Studio
                </button>
              )}
              <button
                type="button"
                disabled={Boolean(exportProgress?.active)}
                onClick={() =>
                  exportSingleFullRes(
                    lightboxItem.params,
                    lightboxItem.id === 'STAGE' ? undefined : lightboxItem.id
                  )
                }
                className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--hg-accent)',
                  color: 'var(--hg-accent-ink)',
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Download {lightboxItem.width}×{lightboxItem.height}
              </button>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="p-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-white cursor-pointer flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 min-h-0 flex items-center justify-center py-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxItem.previewUrl}
              alt={lightboxItem.conceptTitle}
              className="max-w-full max-h-full object-contain rounded-xl border border-white/15"
            />
          </div>
        </div>
      )}
    </div>
  );
}
