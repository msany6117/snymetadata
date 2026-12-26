import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Copy,
  Dices,
  DiscordLogo,
  FacebookLogo,
  FileJson,
  Film,
  Image as ImageIcon,
  InstagramLogo,
  Link2,
  LinkedinLogo,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PinterestLogo,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Shuffle,
  SnapchatLogo,
  Sun,
  ThreadsLogo,
  TiktokLogo,
  Trash2,
  TwitchLogo,
  Undo2,
  Upload,
  WhatsappLogo,
  X,
  XTwitterLogo,
  YoutubeLogo,
} from "./Icons";
import { Hazeglow, type HazeglowHandle } from "../services/hazeglow/Hazeglow";
import {
  MAX_MESH_POINTS,
  MAX_STOPS,
  MIN_STOPS,
  RANGES,
  parseConfig,
  type Effect,
  type GradientConfig,
  type HoverMode,
  type MeshPoint,
  type Motion,
  type Shape,
} from "../services/hazeglow/config";
import { isColor } from "../services/hazeglow/css-color";
import { presets as hazeglowPresets } from "../services/hazeglow/presets";
import { randomConfig, randomMesh } from "../services/hazeglow/random";
import { extractMeshFromPhoto } from "../services/hazeglow/photoToMesh";
import {
  buildHazeglowShareUrl,
  exportHazeglowImageBlob,
  exportHazeglowVideoBlob,
  formatHazeglowJson,
  formatHazeglowReactSnippet,
  parseHazeglowImportInput,
  renderHazeglowThumbnailDataUrl,
  triggerBlobDownload,
} from "../services/hazeglow/exportUtils";
import {
  EFFECT_GROUPS,
  EFFECT_META,
  EFFECT_OPTIONS,
  HAZEGLOW_EXPORT_SIZES,
  HAZEGLOW_PRESETS,
  HAZEGLOW_SOCIAL_PRESETS,
  HOVER_MODE_OPTIONS,
  IMAGE_FORMAT_OPTIONS,
  MOTION_OPTIONS,
  SHAPE_OPTIONS,
  SOCIAL_SCALE_OPTIONS,
  VIDEO_FORMAT_OPTIONS,
  VIDEO_FPS_OPTIONS,
  VIDEO_QUALITY_OPTIONS,
  buildFallbackCssGradient,
  estimateHazeglowVideoBitrate,
  scaleSocialPresetSize,
  type HazeglowImageFormat,
  type HazeglowSocialPlatform,
  type HazeglowSocialScale,
  type HazeglowVideoFormat,
  type HazeglowVideoFps,
  type HazeglowVideoQuality,
} from "../services/hazeglow/studioPresets";
import { cn } from "../lib/utils";

type HazeglowTab = "shape" | "color" | "motion" | "effect" | "export" | "saved";
type HazeglowTheme = "dark" | "light";

interface SavedHazeglowItem {
  id: string;
  name: string;
  updatedAt: number;
  config: GradientConfig;
  thumbUrl?: string;
}

const AUTOSAVE_STORAGE_KEY = "hazeglow:autosave:v1";
const SAVED_STORAGE_KEY = "hazeglow:saved:v1";
const THEME_STORAGE_KEY = "hazeglow:theme";

interface HazeglowStudioProps {
  active: boolean;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function toPickerHex(value: string): string {
  const clean = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(clean)) return clean;
  if (/^#[0-9a-f]{3}$/i.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return "#6a3df5";
}

export default function HazeglowStudio({ active }: HazeglowStudioProps) {
  const [theme, setTheme] = useState<HazeglowTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch {
      // ignore storage errors
    }
    return "dark";
  });

  const [state, setState] = useState<{
    config: GradientConfig;
    past: GradientConfig[];
    future: GradientConfig[];
    lastEdit: { key: string; at: number } | null;
  }>(() => {
    const fallback = parseConfig(hazeglowPresets.dusk);
    if (typeof window !== "undefined") {
      if (window.location.hash.includes("c=")) {
        try {
          const decoded = parseHazeglowImportInput(window.location.hash);
          return { config: decoded, past: [], future: [], lastEdit: null };
        } catch {
          // fallback
        }
      }
      try {
        const saved = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
        if (saved) {
          return {
            config: parseConfig(JSON.parse(saved)),
            past: [],
            future: [],
            lastEdit: null,
          };
        }
      } catch {
        // ignore storage errors
      }
    }
    return { config: fallback, past: [], future: [], lastEdit: null };
  });

  const config = state.config;

  const [exportSize, setExportSize] = useState<{ width: number; height: number }>({
    width: 1920,
    height: 1080,
  });
  const [activeTab, setActiveTab] = useState<HazeglowTab>("shape");
  const [seedDraft, setSeedDraft] = useState<string>(String(config.seed));
  const [restoreValues, setRestoreValues] = useState({ loop: 10, hover: 0.3 });
  const [paused, setPaused] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [desktopPanelOpen, setDesktopPanelOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Mesh point interaction
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [photoStatus, setPhotoStatus] = useState<{ ok: boolean; message: string } | null>(null);

  // Export tab state
  const [imageFormat, setImageFormat] = useState<HazeglowImageFormat>("png");
  const [imageQuality, setImageQuality] = useState(100);
  const [videoFormat, setVideoFormat] = useState<HazeglowVideoFormat>("auto");
  const [videoQuality, setVideoQuality] = useState<HazeglowVideoQuality>("ultra");
  const [videoFps, setVideoFps] = useState<HazeglowVideoFps>(30);
  const [videoSeconds, setVideoSeconds] = useState(5);
  const [socialPresetsOpen, setSocialPresetsOpen] = useState(false);
  const [socialScale, setSocialScale] = useState<HazeglowSocialScale>(1);
  const [selectedSocialPresetId, setSelectedSocialPresetId] = useState<string | null>(null);
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [videoStatusLabel, setVideoStatusLabel] = useState<string | null>(null);
  const [videoCompletedLabel, setVideoCompletedLabel] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedKind, setCopiedKind] = useState<string | null>(null);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const videoAbortRef = useRef<AbortController | null>(null);

  // Saved tab state
  const [savedItems, setSavedItems] = useState<SavedHazeglowItem[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed
            .filter(
              (item: any): item is Record<string, any> =>
                Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.name === "string")
            )
            .slice(0, 100)
            .map((item) => {
              const safeThumb =
                typeof item.thumbUrl === "string" &&
                /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(item.thumbUrl)
                  ? item.thumbUrl
                  : undefined;
              return {
                id: item.id,
                name: item.name.slice(0, 120),
                config: parseConfig(item.config),
                updatedAt:
                  typeof item.updatedAt === "number" && Number.isFinite(item.updatedAt)
                    ? item.updatedAt
                    : typeof item.createdAt === "number" && Number.isFinite(item.createdAt)
                      ? item.createdAt
                      : Date.now(),
                thumbUrl: safeThumb,
              };
            });
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [saveName, setSaveName] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const hazeglowRef = useRef<HazeglowHandle | null>(null);
  const draggingIdxRef = useRef<number | null>(null);
  const stageRectRef = useRef<DOMRect | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const photoInputId = useId();

  // Persist theme & autosave config
  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    setSeedDraft(String(config.seed));
  }, [config.seed]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      videoAbortRef.current?.abort();
    };
  }, []);

  const flashCopied = (kind: string) => {
    setCopiedKind(kind);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => {
      setCopiedKind((prev) => (prev === kind ? null : prev));
    }, 1500);
  };

  const commitConfig = useCallback((nextConfig: GradientConfig, coalesceKey?: string) => {
    const normalized = parseConfig(nextConfig);
    const now = Date.now();
    setState((prev) => {
      if (JSON.stringify(prev.config) === JSON.stringify(normalized)) return prev;
      const canCoalesce =
        Boolean(coalesceKey) &&
        prev.lastEdit?.key === coalesceKey &&
        now - prev.lastEdit.at < 600 &&
        prev.past.length > 0;
      const past = canCoalesce ? prev.past : [...prev.past, prev.config].slice(-80);
      return {
        config: normalized,
        past,
        future: [],
        lastEdit: coalesceKey ? { key: coalesceKey, at: now } : null,
      };
    });
  }, []);

  const patchConfig = useCallback((patch: Partial<GradientConfig>, coalesceKey?: string) => {
    setState((prev) => {
      const next = parseConfig({ ...prev.config, ...patch });
      if (JSON.stringify(prev.config) === JSON.stringify(next)) return prev;
      const now = Date.now();
      const canCoalesce =
        Boolean(coalesceKey) &&
        prev.lastEdit?.key === coalesceKey &&
        now - prev.lastEdit.at < 600 &&
        prev.past.length > 0;
      const past = canCoalesce ? prev.past : [...prev.past, prev.config].slice(-80);
      return {
        config: next,
        past,
        future: [],
        lastEdit: coalesceKey ? { key: coalesceKey, at: now } : null,
      };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setState((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1]!;
      return {
        config: previous,
        past: prev.past.slice(0, -1),
        future: [prev.config, ...prev.future].slice(0, 80),
        lastEdit: null,
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setState((prev) => {
      if (prev.future.length === 0) return prev;
      const [next, ...rest] = prev.future;
      return {
        config: next!,
        past: [...prev.past, prev.config].slice(-80),
        future: rest,
        lastEdit: null,
      };
    });
  }, []);

  // Scoped Undo / Redo keyboard shortcuts (only active when this tab is visible)
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, handleRedo, handleUndo]);

  const handleApplyPreset = useCallback(
    (presetCfg: GradientConfig) => {
      setPhotoStatus(null);
      setSelectedPoint(null);
      commitConfig(presetCfg);
    },
    [commitConfig]
  );

  const handleRandomize = useCallback(() => {
    setPhotoStatus(null);
    setSelectedPoint(null);
    const seed = Math.floor(Math.random() * 999999) + 1;
    setState((prev) => {
      const generated = randomConfig(seed);
      const next = parseConfig({
        ...generated,
        motion: prev.config.motion,
        speed: prev.config.speed,
        loop: prev.config.loop,
        hover: prev.config.hover,
        hoverMode: prev.config.hoverMode,
        effect: prev.config.effect,
        effectSize: prev.config.effectSize,
        effectAmount: prev.config.effectAmount,
      });
      return {
        config: next,
        past: [...prev.past, prev.config].slice(-80),
        future: [],
        lastEdit: null,
      };
    });
  }, []);

  const handleSetSeed = useCallback((seed: number) => {
    setState((prev) => {
      const cur = prev.config;
      const nextMesh =
        cur.shape === "mesh"
          ? randomMesh(seed, [...cur.palette, cur.background], cur.mesh.length || 8).map(
              (pt, i) => [pt[0], pt[1], cur.mesh[i]?.[2] ?? pt[2]] as MeshPoint
            )
          : cur.mesh;
      const next = parseConfig({ ...cur, seed, mesh: nextMesh });
      return {
        config: next,
        past: [...prev.past, prev.config].slice(-80),
        future: [],
        lastEdit: null,
      };
    });
  }, []);

  const handleSetShape = useCallback((shape: Shape) => {
    setSelectedPoint(null);
    setState((prev) => {
      const cur = prev.config;
      const nextMesh =
        shape === "mesh" && cur.mesh.length === 0
          ? randomMesh(cur.seed, [...cur.palette, cur.background], 8)
          : cur.mesh;
      const next = parseConfig({ ...cur, shape, mesh: nextMesh });
      return {
        config: next,
        past: [...prev.past, prev.config].slice(-80),
        future: [],
        lastEdit: null,
      };
    });
  }, []);

  const handlePhotoUpload = useCallback(async (file: File) => {
    setPhotoStatus(null);
    try {
      const extracted = await extractMeshFromPhoto(file, 8);
      setSelectedPoint(null);
      setState((prev) => {
        const next = parseConfig({
          ...prev.config,
          shape: "mesh",
          mesh: extracted.mesh,
          palette: extracted.palette,
          background: extracted.background,
        });
        return {
          config: next,
          past: [...prev.past, prev.config].slice(-80),
          future: [],
          lastEdit: null,
        };
      });
      setPhotoStatus({ ok: true, message: "Mesh extracted locally from photo." });
    } catch (err: any) {
      setPhotoStatus({
        ok: false,
        message: err?.message || "Could not extract mesh from photo.",
      });
    }
  }, []);

  const commitSeedDraft = () => {
    const parsed = Number(seedDraft.trim());
    if (Number.isFinite(parsed) && parsed >= 0) {
      handleSetSeed(Math.min(0xffffffff, Math.max(0, Math.round(parsed))));
    } else {
      setSeedDraft(String(config.seed));
    }
  };

  // Interactive Mesh Canvas Dragging
  const updatePointPos = useCallback(
    (idx: number, nx: number, ny: number) => {
      const clampedX = round3(clamp01(nx));
      const clampedY = round3(clamp01(ny));
      patchConfig(
        {
          mesh: config.mesh.map((pt, i) => (i === idx ? [clampedX, clampedY, pt[2]] : pt)),
        },
        "mesh-drag"
      );
    },
    [config.mesh, patchConfig]
  );

  const handlePointPointerDown = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingIdxRef.current = idx;
    stageRectRef.current = stageRef.current?.getBoundingClientRect() ?? null;
    setSelectedPoint(idx);
  };

  const handlePointPointerMove = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
    if (draggingIdxRef.current !== idx) return;
    const rect = stageRectRef.current;
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    updatePointPos(idx, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
  };

  const handlePointPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    draggingIdxRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number,
    pt: MeshPoint
  ) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -step;
    else if (e.key === "ArrowRight") dx = step;
    else if (e.key === "ArrowUp") dy = -step;
    else if (e.key === "ArrowDown") dy = step;
    else return;
    e.preventDefault();
    updatePointPos(idx, pt[0] + dx, pt[1] + dy);
  };

  // Drag-and-drop photo onto full-bleed stage
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (Array.from(e.dataTransfer.types).includes("Files")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      if (!isDraggingFile) setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handlePhotoUpload(file);
    }
  };

  // Motion / Effect / Point / Stop helpers
  const handleToggleLoop = (checked: boolean) => {
    if (checked) {
      patchConfig({ loop: restoreValues.loop > 0 ? restoreValues.loop : 10 });
    } else {
      if (config.loop > 0) setRestoreValues((r) => ({ ...r, loop: config.loop }));
      patchConfig({ loop: 0 });
    }
  };

  const handleToggleHover = (checked: boolean) => {
    if (checked) {
      patchConfig({ hover: restoreValues.hover > 0 ? restoreValues.hover : 0.3 });
    } else {
      if (config.hover > 0) setRestoreValues((r) => ({ ...r, hover: config.hover }));
      patchConfig({ hover: 0 });
    }
  };

  const handleSelectEffect = (effect: Effect) => {
    if (effect === "none") {
      patchConfig({ effect: "none" });
      return;
    }
    const meta = EFFECT_META[effect];
    patchConfig({
      effect,
      effectSize: meta.defaultSize,
      effectAmount: meta.defaultAmount,
    });
  };

  const updateMeshPoint = (idx: number, patch: { x?: number; y?: number; color?: string }) => {
    setSelectedPoint(idx);
    patchConfig(
      {
        mesh: config.mesh.map((pt, i) =>
          i === idx
            ? [
                patch.x !== undefined ? round3(clamp01(patch.x)) : pt[0],
                patch.y !== undefined ? round3(clamp01(patch.y)) : pt[1],
                patch.color !== undefined ? patch.color : pt[2],
              ]
            : pt
        ),
      },
      patch.color !== undefined ? `mesh-color-${idx}` : `mesh-pos-${idx}`
    );
  };

  const addMeshPoint = () => {
    if (config.mesh.length >= MAX_MESH_POINTS) return;
    const lastColor =
      config.mesh[config.mesh.length - 1]?.[2] ??
      config.palette[config.mesh.length % config.palette.length] ??
      "#6a3df5";
    const nextPt: MeshPoint = [
      round2(0.15 + Math.random() * 0.7),
      round2(0.15 + Math.random() * 0.7),
      lastColor,
    ];
    const nextMesh = [...config.mesh, nextPt];
    patchConfig({ mesh: nextMesh });
    setSelectedPoint(nextMesh.length - 1);
  };

  const removeMeshPoint = (idx: number) => {
    if (config.mesh.length <= 3) return;
    patchConfig({ mesh: config.mesh.filter((_, i) => i !== idx) });
    if (selectedPoint === idx) setSelectedPoint(null);
    else if (selectedPoint !== null && selectedPoint > idx) setSelectedPoint(selectedPoint - 1);
  };

  const updateStop = (idx: number, color: string) => {
    patchConfig({ palette: config.palette.map((c, i) => (i === idx ? color : c)) }, `stop-${idx}`);
  };

  const addStop = () => {
    if (config.palette.length >= MAX_STOPS) return;
    const last = config.palette[config.palette.length - 1] ?? config.background;
    patchConfig({ palette: [...config.palette, last] });
  };

  const removeStop = (idx: number) => {
    if (config.palette.length <= MIN_STOPS) return;
    patchConfig({ palette: config.palette.filter((_, i) => i !== idx) });
  };

  const moveStop = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= config.palette.length) return;
    const next = [...config.palette];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved!);
    patchConfig({ palette: next });
  };

  // Export actions
  const handleExportImage = async () => {
    if (isExportingImage) return;
    setExportError(null);
    setIsExportingImage(true);
    try {
      const time = hazeglowRef.current?.getTime() ?? 0;
      const res = await exportHazeglowImageBlob(
        config,
        exportSize.width,
        exportSize.height,
        time,
        {
          format: imageFormat,
          quality: imageQuality / 100,
        }
      );
      triggerBlobDownload(
        res.blob,
        `hazeglow-${config.shape}-${config.seed}-${exportSize.width}x${exportSize.height}.${res.ext}`
      );
    } catch (err: any) {
      setExportError(err?.message || "Image export failed.");
    } finally {
      setIsExportingImage(false);
    }
  };

  const handleExportVideo = async () => {
    if (videoProgress !== null) return;
    setExportError(null);
    setVideoCompletedLabel(null);
    setVideoStatusLabel("Preparing encoder...");
    const controller = new AbortController();
    videoAbortRef.current = controller;
    setVideoProgress(0);
    try {
      const startTime = hazeglowRef.current?.getTime() ?? 0;
      const res = await exportHazeglowVideoBlob(config, {
        width: exportSize.width,
        height: exportSize.height,
        seconds: videoSeconds,
        startTime,
        quality: videoQuality,
        fps: videoFps,
        format: videoFormat,
        onProgress: (p) => setVideoProgress(p),
        onStatus: (label) => setVideoStatusLabel(label),
        signal: controller.signal,
      });
      triggerBlobDownload(
        res.blob,
        `hazeglow-${config.shape}-${config.seed}-${exportSize.width}x${exportSize.height}-${res.fps}fps.${res.ext}`
      );
      const mbps = (res.bitrate / 1_000_000).toFixed(0);
      const verb = res.engine === "webcodecs" ? "Rendered" : "Saved";
      setVideoCompletedLabel(
        `${verb} ${res.ext.toUpperCase()} · ${exportSize.width}×${exportSize.height} · ${res.codecLabel} · ${res.fps} fps · ~${mbps} Mbps`
      );
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        setExportError(err?.message || "Video export failed.");
      }
    } finally {
      setVideoProgress(null);
      setVideoStatusLabel(null);
      videoAbortRef.current = null;
    }
  };

  const handleCopy = async (kind: "react" | "json" | "link" | "install") => {
    setExportError(null);
    try {
      const text =
        kind === "react"
          ? formatHazeglowReactSnippet(config)
          : kind === "json"
            ? formatHazeglowJson(config)
            : kind === "link"
              ? buildHazeglowShareUrl(config)
              : "npm i hazeglow";
      await navigator.clipboard.writeText(text);
      flashCopied(kind);
    } catch {
      setExportError("Clipboard permission was denied.");
    }
  };

  const handleImportPaste = () => {
    setPasteError(null);
    try {
      const parsed = parseHazeglowImportInput(pasteText);
      commitConfig(parsed);
      setPasteModalOpen(false);
      setPasteText("");
    } catch (err: any) {
      setPasteError(err?.message || "Could not parse config or share link.");
    }
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    const label = saveName.trim() || `${config.shape} · ${config.seed}`;
    let thumbUrl: string | undefined;
    try {
      const time = hazeglowRef.current?.getTime() ?? 0;
      thumbUrl = await renderHazeglowThumbnailDataUrl(config, 160, 120, time);
    } catch {
      thumbUrl = undefined;
    }
    const item: SavedHazeglowItem = {
      id: `hg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: label.slice(0, 60),
      updatedAt: Date.now(),
      config: JSON.parse(JSON.stringify(config)) as GradientConfig,
      thumbUrl,
    };
    const next = [item, ...savedItems];
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
      setSavedItems(next);
      setSaveName("");
      flashCopied("saved");
    } catch {
      setSaveError("Could not save to browser storage (quota may be full).");
    }
  };

  const handleRemoveSaved = (id: string) => {
    const next = savedItems.filter((item) => item.id !== id);
    setSavedItems(next);
    setConfirmDeleteId(null);
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const isExportBusy = isExportingImage || videoProgress !== null;
  const activeConfig = useMemo<GradientConfig>(
    () =>
      paused || !active || isExportBusy
        ? { ...config, motion: "none", hover: 0 }
        : config,
    [active, config, isExportBusy, paused]
  );

  const activePresetId = useMemo(() => {
    const found = HAZEGLOW_PRESETS.find(
      (p) =>
        p.config.shape === config.shape &&
        p.config.seed === config.seed &&
        JSON.stringify(p.config.palette) === JSON.stringify(config.palette) &&
        p.config.background === config.background
    );
    return found?.id ?? "";
  }, [config]);

  const activeSizePresetId = useMemo(() => {
    const found = HAZEGLOW_EXPORT_SIZES.find(
      (s) => s.width === exportSize.width && s.height === exportSize.height
    );
    return found?.id ?? "custom";
  }, [exportSize.height, exportSize.width]);

  const activeImageFormatMeta = useMemo(
    () => IMAGE_FORMAT_OPTIONS.find((f) => f.value === imageFormat) ?? IMAGE_FORMAT_OPTIONS[0],
    [imageFormat]
  );

  const estimatedVideoMbps = useMemo(() => {
    const bps = estimateHazeglowVideoBitrate(
      exportSize.width,
      exportSize.height,
      videoFps,
      videoQuality
    );
    return Math.round(bps / 1_000_000);
  }, [exportSize.height, exportSize.width, videoFps, videoQuality]);

  const isUltraHighRes = Math.max(exportSize.width, exportSize.height) >= 7680;

  const activeSocialPreset = useMemo(() => {
    if (selectedSocialPresetId) {
      const exact = HAZEGLOW_SOCIAL_PRESETS.find((p) => p.id === selectedSocialPresetId);
      if (exact) {
        const scaled = scaleSocialPresetSize(exact, socialScale);
        if (scaled.width === exportSize.width && scaled.height === exportSize.height) {
          return exact;
        }
      }
    }
    return null;
  }, [exportSize.height, exportSize.width, selectedSocialPresetId, socialScale]);

  const renderSocialBrandIcon = (platform: HazeglowSocialPlatform) => {
    const cls = "w-3.5 h-3.5 shrink-0";
    switch (platform) {
      case "instagram":
        return <InstagramLogo className={cls} />;
      case "youtube":
        return <YoutubeLogo className={cls} />;
      case "tiktok":
        return <TiktokLogo className={cls} />;
      case "facebook":
        return <FacebookLogo className={cls} />;
      case "x":
        return <XTwitterLogo className={cls} />;
      case "linkedin":
        return <LinkedinLogo className={cls} />;
      case "pinterest":
        return <PinterestLogo className={cls} />;
      case "threads":
        return <ThreadsLogo className={cls} />;
      case "snapchat":
        return <SnapchatLogo className={cls} />;
      case "twitch":
        return <TwitchLogo className={cls} />;
      case "discord":
        return <DiscordLogo className={cls} />;
      case "whatsapp":
        return <WhatsappLogo className={cls} />;
    }
  };

  const renderAspectIcon = (width: number, height: number) => {
    const ratio = width / Math.max(1, height);
    let boxW = 14;
    let boxH = 14;
    if (ratio > 1) {
      boxW = 16;
      boxH = Math.max(6, Math.round(16 / ratio));
    } else if (ratio < 1) {
      boxH = 16;
      boxW = Math.max(6, Math.round(16 * ratio));
    }
    return (
      <span
        className="inline-flex items-center justify-center w-5 h-5 shrink-0"
        aria-hidden="true"
      >
        <span
          className="rounded-[2px] border border-current opacity-65"
          style={{ width: `${boxW}px`, height: `${boxH}px` }}
        />
      </span>
    );
  };

  const tabs: Array<{ id: HazeglowTab; label: string }> = [
    { id: "shape", label: "Shape" },
    { id: "color", label: "Color" },
    { id: "motion", label: "Motion" },
    { id: "effect", label: "Effect" },
    { id: "export", label: "Export" },
    { id: "saved", label: "Saved" },
  ];

  // Shared panel body so desktop floating panel and mobile bottom sheet render identical controls
  const renderPanelContent = () => (
    <>
      {/* Top Action Header */}
      <div
        className="px-4 pt-3.5 pb-3.5 space-y-2.5 shrink-0 border-b"
        style={{ borderColor: "var(--hg-line-soft)" }}
      >
        {/* Preset Select + Undo / Redo / Reset */}
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Preset"
            value={activePresetId}
            onChange={(e) => {
              const found = HAZEGLOW_PRESETS.find((p) => p.id === e.target.value);
              if (found) handleApplyPreset(found.config);
            }}
            className="hg-bevel-well h-9 flex-1 min-w-0 px-3 rounded-xl text-xs font-medium outline-none cursor-pointer border"
            style={{
              borderColor: "var(--hg-line)",
              color: "var(--hg-fg)",
              backgroundColor: "var(--hg-surface-2)",
            }}
          >
            <option value="" disabled>
              Preset: Custom
            </option>
            <optgroup label="Core">
              {HAZEGLOW_PRESETS.filter((p) => p.group === "Core").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Showcase">
              {HAZEGLOW_PRESETS.filter((p) => p.group === "Showcase").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Signature (20 New)">
              {HAZEGLOW_PRESETS.filter((p) => p.group === "Signature").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Premium (25 New)">
              {HAZEGLOW_PRESETS.filter((p) => p.group === "Premium").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
          </select>

          <HgIconButton
            onClick={handleUndo}
            disabled={state.past.length === 0}
            title="Undo (Ctrl/Cmd+Z)"
            ariaLabel="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </HgIconButton>
          <HgIconButton
            onClick={handleRedo}
            disabled={state.future.length === 0}
            title="Redo (Shift+Ctrl/Cmd+Z)"
            ariaLabel="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </HgIconButton>
          <HgIconButton
            onClick={() => handleApplyPreset(parseConfig(hazeglowPresets.dusk))}
            title="Reset to Dusk preset"
            ariaLabel="Reset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </HgIconButton>
        </div>

        {/* Randomize + Mesh from photo */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleRandomize}
            className="h-9 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            style={{
              backgroundColor: "var(--hg-accent)",
              color: "var(--hg-accent-ink)",
            }}
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" />
            <span>Randomize</span>
          </button>

          <label
            htmlFor={photoInputId}
            title="Processed locally in your browser"
            className="hg-bevel h-9 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border"
            style={{
              backgroundColor: "var(--hg-surface-2)",
              borderColor: "var(--hg-line)",
              color: "var(--hg-fg)",
            }}
          >
            <Upload className="w-3.5 h-3.5 shrink-0 opacity-75" />
            <span>From photo</span>
            <input
              id={photoInputId}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) handlePhotoUpload(file);
              }}
            />
          </label>
        </div>

        {/* Seed Row */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium" style={{ color: "var(--hg-muted-fg)" }}>
            Seed
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              aria-label="Seed"
              value={seedDraft}
              onChange={(e) => setSeedDraft(e.target.value.replace(/[^0-9]/g, ""))}
              onBlur={commitSeedDraft}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitSeedDraft();
              }}
              className="hg-bevel-well w-28 h-7 px-2 rounded-md text-right font-mono text-xs tabular-nums border outline-none"
              style={{
                borderColor: "var(--hg-line)",
                color: "var(--hg-fg)",
              }}
            />
            <button
              type="button"
              onClick={() => handleSetSeed(Math.floor(Math.random() * 999999) + 1)}
              title="Roll random seed"
              aria-label="Roll random seed"
              className="hg-bevel-raised h-7 w-7 rounded-md flex items-center justify-center border cursor-pointer transition-colors hover:brightness-110"
              style={{
                backgroundColor: "var(--hg-surface-2)",
                borderColor: "var(--hg-line)",
                color: "var(--hg-accent)",
              }}
            >
              <Dices className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {photoStatus && (
          <p
            role={photoStatus.ok ? "status" : "alert"}
            className="text-[11px] font-medium"
            style={{ color: photoStatus.ok ? "var(--hg-accent)" : "#fb7185" }}
          >
            {photoStatus.message}
          </p>
        )}
      </div>

      {/* 6-Tab Rail */}
      <div
        className="grid grid-cols-6 shrink-0 border-b px-2"
        style={{ borderColor: "var(--hg-line-soft)" }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="py-2.5 text-[11px] font-semibold relative transition-colors cursor-pointer whitespace-nowrap shrink-0 text-center"
              style={{ color: isActive ? "var(--hg-fg)" : "var(--hg-muted-fg)" }}
            >
              {tab.label}
              {isActive && (
                <span
                  className="absolute inset-x-1.5 bottom-0 h-[2px] rounded-full"
                  style={{
                    backgroundColor: "var(--hg-accent)",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="hg-scrollbar flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-5">
        {/* ==================== SHAPE ==================== */}
        {activeTab === "shape" && (
          <>
            <HgSection
              title="Shape"
              right={
                <span
                  className="font-mono text-[10px] tabular-nums"
                  style={{ color: "var(--hg-muted-fg)" }}
                >
                  {SHAPE_OPTIONS.findIndex((o) => o.value === config.shape) + 1} /{" "}
                  {SHAPE_OPTIONS.length}
                </span>
              }
            >
              <div className="hg-bevel-well grid grid-cols-3 gap-1 p-1 rounded-xl border" style={{ borderColor: "var(--hg-line-soft)" }}>
                {SHAPE_OPTIONS.map((opt) => {
                  const selected = config.shape === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSetShape(opt.value)}
                      className={cn(
                        "py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap truncate",
                        selected && "hg-bevel-raised"
                      )}
                      style={{
                        backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                        color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </HgSection>

            {config.shape === "mesh" ? (
              <HgSection
                title="Mesh points"
                right={
                  <button
                    type="button"
                    onClick={addMeshPoint}
                    disabled={config.mesh.length >= MAX_MESH_POINTS}
                    className="text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                    style={{ color: "var(--hg-accent)" }}
                  >
                    <Plus className="w-3 h-3" />
                    Add ({config.mesh.length}/{MAX_MESH_POINTS})
                  </button>
                }
              >
                <div className="space-y-2">
                  {config.mesh.map((pt, idx) => {
                    const isSelected = selectedPoint === idx;
                    const isHovered = hoveredPoint === idx;
                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedPoint(idx)}
                        onMouseEnter={() => setHoveredPoint(idx)}
                        onMouseLeave={() => setHoveredPoint(null)}
                        className="hg-bevel p-2 rounded-xl border space-y-2 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: isSelected
                            ? "var(--hg-surface-2)"
                            : "transparent",
                          borderColor: isSelected
                            ? "var(--hg-accent)"
                            : isHovered
                              ? "var(--hg-muted-fg)"
                              : "var(--hg-line)",
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-4 text-center font-mono text-[10px] tabular-nums"
                            style={{ color: "var(--hg-muted-fg)" }}
                          >
                            {idx + 1}
                          </span>
                          <input
                            type="color"
                            aria-label={`Point ${idx + 1} picker`}
                            value={toPickerHex(pt[2])}
                            onChange={(e) => updateMeshPoint(idx, { color: e.target.value })}
                            className="w-6 h-6 rounded-md border cursor-pointer bg-transparent p-0 shrink-0"
                            style={{ borderColor: "var(--hg-line)" }}
                          />
                          <input
                            type="text"
                            aria-label={`Point ${idx + 1} color`}
                            value={pt[2]}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (isColor(val)) updateMeshPoint(idx, { color: val });
                              else {
                                patchConfig(
                                  {
                                    mesh: config.mesh.map((m, i) =>
                                      i === idx ? [m[0], m[1], val] : m
                                    ),
                                  },
                                  `mesh-text-${idx}`
                                );
                              }
                            }}
                            className="hg-bevel-well flex-1 min-w-0 h-7 px-2 rounded-md font-mono text-[11px] border outline-none"
                            style={{
                              borderColor: "var(--hg-line)",
                              color: "var(--hg-fg)",
                            }}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeMeshPoint(idx);
                            }}
                            disabled={config.mesh.length <= 3}
                            aria-label={`Remove point ${idx + 1}`}
                            className="p-1 disabled:opacity-30 cursor-pointer hover:text-rose-400"
                            style={{ color: "var(--hg-muted-fg)" }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pl-6">
                          <label className="flex items-center gap-1.5 text-[10px]">
                            <span className="font-mono" style={{ color: "var(--hg-muted-fg)" }}>
                              X
                            </span>
                            <input
                              type="number"
                              step={0.01}
                              min={0}
                              max={1}
                              value={round2(pt[0])}
                              onChange={(e) =>
                                updateMeshPoint(idx, { x: Number(e.target.value) || 0 })
                              }
                              className="hg-bevel-well w-full h-6 px-2 rounded-md text-right font-mono text-[11px] tabular-nums border outline-none"
                              style={{
                                borderColor: "var(--hg-line)",
                                color: "var(--hg-fg)",
                              }}
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-[10px]">
                            <span className="font-mono" style={{ color: "var(--hg-muted-fg)" }}>
                              Y
                            </span>
                            <input
                              type="number"
                              step={0.01}
                              min={0}
                              max={1}
                              value={round2(pt[1])}
                              onChange={(e) =>
                                updateMeshPoint(idx, { y: Number(e.target.value) || 0 })
                              }
                              className="hg-bevel-well w-full h-6 px-2 rounded-md text-right font-mono text-[11px] tabular-nums border outline-none"
                              style={{
                                borderColor: "var(--hg-line)",
                                color: "var(--hg-fg)",
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </HgSection>
            ) : (
              <HgSection title="Position and size">
                <HgSlider
                  label="Center x"
                  value={config.center[0]}
                  min={RANGES.center[0]}
                  max={RANGES.center[1]}
                  step={0.01}
                  onChange={(v) => patchConfig({ center: [v, config.center[1]] }, "centerX")}
                />
                <HgSlider
                  label="Center y"
                  value={config.center[1]}
                  min={RANGES.center[0]}
                  max={RANGES.center[1]}
                  step={0.01}
                  onChange={(v) => patchConfig({ center: [config.center[0], v] }, "centerY")}
                />
                <HgSlider
                  label="Width"
                  value={config.size[0]}
                  min={RANGES.size[0]}
                  max={RANGES.size[1]}
                  step={0.01}
                  onChange={(v) => patchConfig({ size: [v, config.size[1]] }, "width")}
                />
                <HgSlider
                  label="Height"
                  value={config.size[1]}
                  min={RANGES.size[0]}
                  max={RANGES.size[1]}
                  step={0.01}
                  onChange={(v) => patchConfig({ size: [config.size[0], v] }, "height")}
                />
                {config.shape !== "band" && config.shape !== "mesh" && (
                  <HgSlider
                    label={
                      config.shape === "rays"
                        ? "Ray count"
                        : config.shape === "wave"
                          ? "Wave frequency"
                          : config.shape === "crescent"
                            ? "Crescent curve"
                            : "Roundness"
                    }
                    value={config.roundness}
                    min={RANGES.roundness[0]}
                    max={RANGES.roundness[1]}
                    step={0.01}
                    onChange={(v) => patchConfig({ roundness: v }, "roundness")}
                  />
                )}
                {config.shape !== "band" && (
                  <HgSlider
                    label="Rotation"
                    value={config.rotation}
                    min={RANGES.rotation[0]}
                    max={RANGES.rotation[1]}
                    step={1}
                    format={(v) => `${Math.round(v)}°`}
                    onChange={(v) => patchConfig({ rotation: v }, "rotation")}
                  />
                )}
              </HgSection>
            )}

            <HgSection title="Softness and warp">
              <HgSlider
                label="Softness"
                value={config.softness}
                min={RANGES.softness[0]}
                max={RANGES.softness[1]}
                step={0.01}
                onChange={(v) => patchConfig({ softness: v }, "softness")}
              />
              {config.shape !== "mesh" && (
                <>
                  <HgSlider
                    label="Ramp, radial to linear"
                    value={config.rampDirection}
                    min={RANGES.rampDirection[0]}
                    max={RANGES.rampDirection[1]}
                    step={0.01}
                    onChange={(v) => patchConfig({ rampDirection: v }, "rampDirection")}
                  />
                  <HgSlider
                    label="Angle"
                    value={config.angle}
                    min={RANGES.angle[0]}
                    max={RANGES.angle[1]}
                    step={1}
                    format={(v) => `${Math.round(v)}°`}
                    onChange={(v) => patchConfig({ angle: v }, "angle")}
                  />
                </>
              )}
              <HgSlider
                label="Warp"
                value={config.warp}
                min={RANGES.warp[0]}
                max={RANGES.warp[1]}
                step={0.01}
                onChange={(v) => patchConfig({ warp: v }, "warp")}
              />
              <HgSlider
                label="Warp scale"
                value={config.warpScale}
                min={RANGES.warpScale[0]}
                max={RANGES.warpScale[1]}
                step={0.05}
                onChange={(v) => patchConfig({ warpScale: v }, "warpScale")}
              />
            </HgSection>
          </>
        )}

        {/* ==================== COLOR ==================== */}
        {activeTab === "color" && (
          <>
            <HgSection
              title="Palette"
              right={
                config.shape !== "mesh" ? (
                  <button
                    type="button"
                    onClick={() => patchConfig({ palette: [...config.palette].reverse() })}
                    className="text-[11px] font-semibold cursor-pointer hover:opacity-100 opacity-75 whitespace-nowrap shrink-0"
                    style={{ color: "var(--hg-accent)" }}
                  >
                    Reverse
                  </button>
                ) : undefined
              }
            >
              {config.shape !== "mesh" ? (
                <div className="space-y-2">
                  {config.palette.map((stop, idx) => (
                    <div
                      key={idx}
                      className="hg-bevel flex items-center gap-1.5 p-1.5 rounded-xl border"
                      style={{ borderColor: "var(--hg-line)" }}
                    >
                      <span
                        className="w-4 text-center font-mono text-[10px] tabular-nums"
                        style={{ color: "var(--hg-muted-fg)" }}
                      >
                        {idx + 1}
                      </span>
                      <input
                        type="color"
                        aria-label={`Color stop ${idx + 1} picker`}
                        value={toPickerHex(stop)}
                        onChange={(e) => updateStop(idx, e.target.value)}
                        className="w-6 h-6 rounded-md border cursor-pointer bg-transparent p-0 shrink-0"
                        style={{ borderColor: "var(--hg-line)" }}
                      />
                      <input
                        type="text"
                        aria-label={`Color stop ${idx + 1}`}
                        value={stop}
                        onChange={(e) => updateStop(idx, e.target.value)}
                        placeholder="#rrggbb or oklch(...)"
                        className="hg-bevel-well flex-1 min-w-0 h-7 px-2 rounded-md font-mono text-[11px] border outline-none"
                        style={{
                          borderColor: "var(--hg-line)",
                          color: "var(--hg-fg)",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => moveStop(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        className="p-1 disabled:opacity-25 cursor-pointer"
                        style={{ color: "var(--hg-muted-fg)" }}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStop(idx, 1)}
                        disabled={idx === config.palette.length - 1}
                        title="Move down"
                        className="p-1 disabled:opacity-25 cursor-pointer"
                        style={{ color: "var(--hg-muted-fg)" }}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStop(idx)}
                        disabled={config.palette.length <= MIN_STOPS}
                        title="Remove stop"
                        className="p-1 disabled:opacity-25 cursor-pointer hover:text-rose-400"
                        style={{ color: "var(--hg-muted-fg)" }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addStop}
                    disabled={config.palette.length >= MAX_STOPS}
                    className="hg-bevel w-full h-8 border border-dashed rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer hover:brightness-110"
                    style={{
                      borderColor: "var(--hg-line)",
                      color: "var(--hg-fg)",
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add stop ({config.palette.length}/{MAX_STOPS})
                  </button>
                </div>
              ) : (
                <p className="text-xs" style={{ color: "var(--hg-muted-fg)" }}>
                  Mesh point colors are edited in the Shape tab.
                </p>
              )}

              <div className="pt-1 space-y-1.5">
                <span className="text-[11px] font-medium block" style={{ color: "var(--hg-muted-fg)" }}>
                  Background
                </span>
                <div
                  className="hg-bevel flex items-center gap-2 p-1.5 rounded-xl border"
                  style={{ borderColor: "var(--hg-line)" }}
                >
                  <input
                    type="color"
                    aria-label="Background color picker"
                    value={toPickerHex(config.background)}
                    onChange={(e) => patchConfig({ background: e.target.value }, "background")}
                    className="w-6 h-6 rounded-md border cursor-pointer bg-transparent p-0 shrink-0"
                    style={{ borderColor: "var(--hg-line)" }}
                  />
                  <input
                    type="text"
                    aria-label="Background color"
                    value={config.background}
                    onChange={(e) => patchConfig({ background: e.target.value }, "background")}
                    placeholder="#000000 or oklch(...)"
                    className="hg-bevel-well flex-1 min-w-0 h-7 px-2 rounded-md font-mono text-[11px] border outline-none"
                    style={{
                      borderColor: "var(--hg-line)",
                      color: "var(--hg-fg)",
                    }}
                  />
                </div>
              </div>
            </HgSection>

            <HgSection title="Texture">
              <HgSlider
                label="Grain"
                value={config.grain}
                min={RANGES.grain[0]}
                max={RANGES.grain[1]}
                step={0.01}
                onChange={(v) => patchConfig({ grain: v }, "grain")}
              />
            </HgSection>
          </>
        )}

        {/* ==================== MOTION ==================== */}
        {activeTab === "motion" && (
          <>
            <HgSection
              title="Motion"
              right={
                <span
                  className="font-mono text-[10px] tabular-nums"
                  style={{ color: "var(--hg-muted-fg)" }}
                >
                  {MOTION_OPTIONS.findIndex((o) => o.value === config.motion) + 1} /{" "}
                  {MOTION_OPTIONS.length}
                </span>
              }
            >
              <div
                className="hg-bevel-well grid grid-cols-3 gap-1 p-1 rounded-xl border"
                style={{ borderColor: "var(--hg-line-soft)" }}
              >
                {MOTION_OPTIONS.map((opt) => {
                  const selected = config.motion === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      title={opt.label}
                      onClick={() => patchConfig({ motion: opt.value as Motion })}
                      className={cn(
                        "py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap truncate",
                        selected && "hg-bevel-raised"
                      )}
                      style={{
                        backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                        color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {config.motion !== "none" && (
                <>
                  <HgSlider
                    label="Speed"
                    value={config.speed}
                    min={RANGES.speed[0]}
                    max={RANGES.speed[1]}
                    step={0.05}
                    onChange={(v) => patchConfig({ speed: v }, "speed")}
                  />

                  <HgLedToggle
                    label="Seamless loop"
                    checked={config.loop > 0}
                    onChange={handleToggleLoop}
                  />

                  {config.loop > 0 ? (
                    <HgSlider
                      label="Loop length"
                      value={config.loop}
                      min={0.5}
                      max={RANGES.loop[1]}
                      step={0.5}
                      format={(v) => `${v.toFixed(1)}s`}
                      onChange={(v) => patchConfig({ loop: v }, "loop")}
                    />
                  ) : (
                    <p className="text-[11px]" style={{ color: "var(--hg-muted-fg)" }}>
                      Without a loop it evolves continuously without repeating.
                    </p>
                  )}
                </>
              )}
            </HgSection>

            <HgSection title="Hover">
              <HgLedToggle
                label="React to cursor"
                checked={config.hover > 0}
                onChange={handleToggleHover}
              />

              {config.hover > 0 && (
                <>
                  <HgSlider
                    label="Hover strength"
                    value={config.hover}
                    min={0.01}
                    max={RANGES.hover[1]}
                    step={0.01}
                    onChange={(v) => patchConfig({ hover: v }, "hover")}
                  />

                  <div
                    className="hg-bevel-well grid grid-cols-2 gap-1 p-1 rounded-xl border"
                    style={{ borderColor: "var(--hg-line-soft)" }}
                  >
                    {HOVER_MODE_OPTIONS.map((opt) => {
                      const selected = config.hoverMode === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => patchConfig({ hoverMode: opt.value as HoverMode })}
                          className={cn(
                            "py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-all cursor-pointer whitespace-nowrap shrink-0",
                            selected && "hg-bevel-raised"
                          )}
                          style={{
                            backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                            color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[11px]" style={{ color: "var(--hg-muted-fg)" }}>
                    Move over the live canvas to try it. Not baked into exports.
                  </p>
                </>
              )}
            </HgSection>
          </>
        )}

        {/* ==================== EFFECT ==================== */}
        {activeTab === "effect" && (
          <HgSection
            title="Effect"
            right={
              <span
                className="font-mono text-[10px] tabular-nums"
                style={{ color: "var(--hg-muted-fg)" }}
              >
                {Math.max(
                  1,
                  EFFECT_OPTIONS.findIndex((o) => o.value === config.effect) + 1
                )}{" "}
                / {EFFECT_OPTIONS.length}
              </span>
            }
          >
            <HgEffectDropdown
              value={config.effect}
              onChange={handleSelectEffect}
            />

            {config.effect !== "none" && (
              <>
                <HgSlider
                  label={EFFECT_META[config.effect].sizeLabel}
                  value={config.effectSize}
                  min={RANGES.effectSize[0]}
                  max={RANGES.effectSize[1]}
                  step={1}
                  format={(v) => formatEffectSizeValue(config.effect, v)}
                  onChange={(v) => patchConfig({ effectSize: v }, "effectSize")}
                />
                {EFFECT_META[config.effect].amountLabel && (
                  <HgSlider
                    label={EFFECT_META[config.effect].amountLabel!}
                    value={config.effectAmount}
                    min={RANGES.effectAmount[0]}
                    max={RANGES.effectAmount[1]}
                    step={0.01}
                    onChange={(v) => patchConfig({ effectAmount: v }, "effectAmount")}
                  />
                )}
              </>
            )}
          </HgSection>
        )}

        {/* ==================== EXPORT ==================== */}
        {activeTab === "export" && (
          <>
            <HgSection title="Dimensions">
              <div
                className="hg-bevel-well grid grid-cols-3 gap-1 p-1 rounded-xl border"
                style={{ borderColor: "var(--hg-line-soft)" }}
              >
                {HAZEGLOW_EXPORT_SIZES.map((preset) => {
                  const selected = !activeSocialPreset && activeSizePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSelectedSocialPresetId(null);
                        setExportSize({ width: preset.width, height: preset.height });
                      }}
                      className={cn(
                        "py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0",
                        selected && "hg-bevel-raised"
                      )}
                      style={{
                        backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                        color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSocialPresetId(null);
                    setExportSize((s) => ({ ...s }));
                  }}
                  className={cn(
                    "py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0",
                    !activeSocialPreset && activeSizePresetId === "custom" && "hg-bevel-raised"
                  )}
                  style={{
                    backgroundColor:
                      !activeSocialPreset && activeSizePresetId === "custom"
                        ? "var(--hg-surface)"
                        : "transparent",
                    color:
                      !activeSocialPreset && activeSizePresetId === "custom"
                        ? "var(--hg-fg)"
                        : "var(--hg-muted-fg)",
                  }}
                >
                  Custom
                </button>
              </div>

              {/* Social Media Preset Sizes Picker */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSocialPresetsOpen((open) => !open)}
                  className={cn(
                    "w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer",
                    socialPresetsOpen || activeSocialPreset ? "hg-bevel-raised" : "hg-bevel-well"
                  )}
                  style={{
                    backgroundColor:
                      socialPresetsOpen || activeSocialPreset ? "var(--hg-surface)" : "transparent",
                    borderColor: activeSocialPreset ? "var(--hg-accent)" : "var(--hg-line-soft)",
                    color: "var(--hg-fg)",
                  }}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="flex items-center -space-x-1 shrink-0" style={{ color: "var(--hg-accent)" }}>
                      <InstagramLogo className="w-3.5 h-3.5" />
                      <YoutubeLogo className="w-3.5 h-3.5" />
                      <TiktokLogo className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[11px] font-semibold truncate">
                      {activeSocialPreset
                        ? `${activeSocialPreset.platformLabel} · ${activeSocialPreset.label} (${socialScale}×)`
                        : "Social Media Presets"}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="text-[10px] font-mono tabular-nums"
                      style={{ color: "var(--hg-muted-fg)" }}
                    >
                      {HAZEGLOW_SOCIAL_PRESETS.length} sizes
                    </span>
                    {socialPresetsOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" style={{ color: "var(--hg-muted-fg)" }} />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" style={{ color: "var(--hg-muted-fg)" }} />
                    )}
                  </span>
                </button>

                {socialPresetsOpen && (
                  <div
                    className="hg-bevel-well p-2 rounded-xl border space-y-2"
                    style={{ borderColor: "var(--hg-line-soft)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wide"
                        style={{ color: "var(--hg-muted-fg)" }}
                      >
                        Quality Scale
                      </span>
                      <div
                        className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg border"
                        style={{ borderColor: "var(--hg-line-soft)" }}
                      >
                        {SOCIAL_SCALE_OPTIONS.map((opt) => {
                          const isScaleActive = socialScale === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              title={opt.hint}
                              onClick={() => {
                                setSocialScale(opt.value);
                                if (activeSocialPreset) {
                                  setExportSize(scaleSocialPresetSize(activeSocialPreset, opt.value));
                                }
                              }}
                              className={cn(
                                "px-2 py-1 rounded-md text-[10px] font-mono font-semibold cursor-pointer transition-all whitespace-nowrap",
                                isScaleActive && "hg-bevel-raised"
                              )}
                              style={{
                                backgroundColor: isScaleActive ? "var(--hg-surface)" : "transparent",
                                color: isScaleActive ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                      {HAZEGLOW_SOCIAL_PRESETS.map((preset) => {
                        const scaled = scaleSocialPresetSize(preset, socialScale);
                        const isSelected = activeSocialPreset?.id === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setSelectedSocialPresetId(preset.id);
                              setExportSize(scaled);
                            }}
                            className={cn(
                              "p-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1 min-w-0",
                              isSelected && "hg-bevel-raised"
                            )}
                            style={{
                              backgroundColor: isSelected ? "var(--hg-surface)" : "transparent",
                              borderColor: isSelected ? "var(--hg-accent)" : "var(--hg-line-soft)",
                              color: isSelected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                            }}
                          >
                            <div className="flex items-center justify-between gap-1.5 w-full">
                              <span
                                className="flex items-center gap-1.5 min-w-0"
                                style={{ color: isSelected ? "var(--hg-accent)" : "var(--hg-fg)" }}
                              >
                                {renderSocialBrandIcon(preset.platform)}
                                <span className="text-[10.5px] font-semibold truncate">
                                  {preset.platformLabel}
                                </span>
                              </span>
                              {renderAspectIcon(preset.width, preset.height)}
                            </div>
                            <div className="flex items-center justify-between gap-1 w-full">
                              <span className="text-[10px] truncate">{preset.label}</span>
                              <span className="text-[9.5px] font-mono tabular-nums shrink-0 opacity-80">
                                {preset.ratio}
                              </span>
                            </div>
                            <span className="text-[9.5px] font-mono tabular-nums opacity-75">
                              {scaled.width}×{scaled.height}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-medium block" style={{ color: "var(--hg-muted-fg)" }}>
                    Width (px)
                  </span>
                  <input
                    type="number"
                    min={16}
                    max={16384}
                    value={exportSize.width}
                    onChange={(e) => {
                      setSelectedSocialPresetId(null);
                      setExportSize((s) => ({
                        ...s,
                        width: Math.min(16384, Math.max(16, Math.round(Number(e.target.value) || 16))),
                      }));
                    }}
                    className="hg-bevel-well w-full h-8 px-2.5 rounded-lg font-mono text-xs tabular-nums border outline-none"
                    style={{ borderColor: "var(--hg-line)", color: "var(--hg-fg)" }}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-medium block" style={{ color: "var(--hg-muted-fg)" }}>
                    Height (px)
                  </span>
                  <input
                    type="number"
                    min={16}
                    max={16384}
                    value={exportSize.height}
                    onChange={(e) => {
                      setSelectedSocialPresetId(null);
                      setExportSize((s) => ({
                        ...s,
                        height: Math.min(
                          16384,
                          Math.max(16, Math.round(Number(e.target.value) || 16))
                        ),
                      }));
                    }}
                    className="hg-bevel-well w-full h-8 px-2.5 rounded-lg font-mono text-xs tabular-nums border outline-none"
                    style={{ borderColor: "var(--hg-line)", color: "var(--hg-fg)" }}
                  />
                </label>
              </div>

              {isUltraHighRes && (
                <p className="text-[10.5px] leading-snug" style={{ color: "var(--hg-muted-fg)" }}>
                  True 8K native rendering (auto-tiled if GPU limits backbuffer). Auto video uses VP9/AV1 constant-quality BT.709 for razor-sharp, banding-free 8K.
                </p>
              )}
            </HgSection>

            <HgSection title="Image Export">
              <div
                className="hg-bevel-well grid grid-cols-3 gap-1 p-1 rounded-xl border"
                style={{ borderColor: "var(--hg-line-soft)" }}
              >
                {IMAGE_FORMAT_OPTIONS.map((opt) => {
                  const selected = imageFormat === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setImageFormat(opt.value)}
                      className={cn(
                        "py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0",
                        selected && "hg-bevel-raised"
                      )}
                      style={{
                        backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                        color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {imageFormat === "png" ? (
                <div className="flex items-center justify-between text-[11px]">
                  <span style={{ color: "var(--hg-muted-fg)" }}>Quality</span>
                  <span className="font-mono tabular-nums font-medium" style={{ color: "var(--hg-fg)" }}>
                    Lossless (100%)
                  </span>
                </div>
              ) : (
                <HgSlider
                  label="Quality"
                  value={imageQuality}
                  min={80}
                  max={100}
                  step={1}
                  format={(v) => `${Math.round(v)}%`}
                  onChange={setImageQuality}
                />
              )}

              <button
                type="button"
                onClick={handleExportImage}
                disabled={isExportingImage}
                className="hg-bevel-raised w-full h-9 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                style={{
                  backgroundColor: "var(--hg-fg)",
                  color: "var(--hg-bg)",
                }}
              >
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isExportingImage
                    ? `Rendering ${activeImageFormatMeta.label}...`
                    : `Export ${activeImageFormatMeta.label} (${exportSize.width}×${exportSize.height})`}
                </span>
              </button>
            </HgSection>

            <HgSection
              title="Video Export"
              right={
                config.motion !== "none" ? (
                  <span
                    className="font-mono text-[10px] tabular-nums"
                    style={{ color: "var(--hg-muted-fg)" }}
                  >
                    ~{estimatedVideoMbps} Mbps · {videoFps} fps
                  </span>
                ) : undefined
              }
            >
              {config.motion !== "none" ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium block" style={{ color: "var(--hg-muted-fg)" }}>
                      Quality
                    </span>
                    <div
                      className="hg-bevel-well grid grid-cols-4 gap-1 p-1 rounded-xl border"
                      style={{ borderColor: "var(--hg-line-soft)" }}
                    >
                      {VIDEO_QUALITY_OPTIONS.map((opt) => {
                        const selected = videoQuality === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setVideoQuality(opt.value)}
                            className={cn(
                              "py-1.5 rounded-lg text-[10.5px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0",
                              selected && "hg-bevel-raised"
                            )}
                            style={{
                              backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                              color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-medium whitespace-nowrap" style={{ color: "var(--hg-muted-fg)" }}>
                        Frame rate
                      </span>
                      <div
                        className="hg-bevel-well grid grid-cols-2 gap-1 p-1 rounded-xl border w-40 shrink-0"
                        style={{ borderColor: "var(--hg-line-soft)" }}
                      >
                        {VIDEO_FPS_OPTIONS.map((fpsVal) => {
                          const selected = videoFps === fpsVal;
                          return (
                            <button
                              key={fpsVal}
                              type="button"
                              onClick={() => setVideoFps(fpsVal)}
                              className={cn(
                                "py-1.5 rounded-lg text-[11px] font-semibold font-mono tabular-nums transition-all cursor-pointer whitespace-nowrap shrink-0",
                                selected && "hg-bevel-raised"
                              )}
                              style={{
                                backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                                color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                              }}
                            >
                              {fpsVal} fps
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-medium whitespace-nowrap" style={{ color: "var(--hg-muted-fg)" }}>
                        Format
                      </span>
                      <div
                        className="hg-bevel-well grid grid-cols-3 gap-1 p-1 rounded-xl border w-44 shrink-0"
                        style={{ borderColor: "var(--hg-line-soft)" }}
                      >
                        {VIDEO_FORMAT_OPTIONS.map((opt) => {
                          const selected = videoFormat === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setVideoFormat(opt.value)}
                              className={cn(
                                "py-1.5 rounded-lg text-[10.5px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0",
                                selected && "hg-bevel-raised"
                              )}
                              style={{
                                backgroundColor: selected ? "var(--hg-surface)" : "transparent",
                                color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <HgSlider
                    label="Video length"
                    value={videoSeconds}
                    min={1}
                    max={20}
                    step={0.5}
                    format={(v) => `${v.toFixed(1)}s`}
                    onChange={setVideoSeconds}
                  />

                  {videoProgress === null ? (
                    <button
                      type="button"
                      onClick={handleExportVideo}
                      className="hg-bevel-raised w-full h-9 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border whitespace-nowrap"
                      style={{
                        backgroundColor: "var(--hg-accent)",
                        color: "var(--hg-accent-ink)",
                        borderColor: "transparent",
                      }}
                    >
                      <Film className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Export Video ({exportSize.width}×{exportSize.height})
                      </span>
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <div
                        className="flex items-center justify-between text-[11px] font-semibold"
                        style={{ color: "var(--hg-accent)" }}
                      >
                        <span>
                          {videoStatusLabel?.startsWith("Finalizing")
                            ? "Finalizing video..."
                            : "Rendering frames..."}
                        </span>
                        <span className="font-mono tabular-nums">
                          {Math.round(videoProgress * 100)}%
                        </span>
                      </div>
                      <div className="hg-bevel-well w-full h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all duration-100"
                          style={{
                            width: `${Math.max(4, Math.round(videoProgress * 100))}%`,
                            backgroundColor: "var(--hg-accent)",
                          }}
                        />
                      </div>
                      {videoStatusLabel && (
                        <p
                          className="font-mono text-[10px] tabular-nums"
                          style={{ color: "var(--hg-muted-fg)" }}
                        >
                          {videoStatusLabel}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => videoAbortRef.current?.abort()}
                        className="w-full h-7 rounded-lg text-[11px] font-semibold border cursor-pointer"
                        style={{
                          borderColor: "rgba(251,113,133,0.45)",
                          color: "#fb7185",
                          backgroundColor: "rgba(251,113,133,0.08)",
                        }}
                      >
                        Cancel Video
                      </button>
                    </div>
                  )}

                  {videoCompletedLabel && videoProgress === null && !exportError && (
                    <p
                      className="font-mono text-[10.5px] tabular-nums"
                      style={{ color: "var(--hg-accent)" }}
                    >
                      {videoCompletedLabel}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[11px]" style={{ color: "var(--hg-muted-fg)" }}>
                  Pick a motion mode to export video.
                </p>
              )}

              {exportError && (
                <p role="alert" className="text-[11px] font-medium" style={{ color: "#fb7185" }}>
                  {exportError}
                </p>
              )}
            </HgSection>

            <HgSection title="Share & Code">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "react", label: "React", icon: <Code2 className="w-3 h-3 shrink-0" /> },
                    { id: "json", label: "JSON", icon: <FileJson className="w-3 h-3 shrink-0" /> },
                    { id: "link", label: "Link", icon: <Link2 className="w-3 h-3 shrink-0" /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleCopy(item.id)}
                    className="hg-bevel-raised h-8 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer border whitespace-nowrap shrink-0 hover:brightness-110"
                    style={{
                      backgroundColor: "var(--hg-surface-2)",
                      borderColor: "var(--hg-line)",
                      color: "var(--hg-fg)",
                    }}
                  >
                    {copiedKind === item.id ? (
                      <Check className="w-3 h-3 shrink-0" style={{ color: "var(--hg-accent)" }} />
                    ) : (
                      item.icon
                    )}
                    <span>{copiedKind === item.id ? "Copied" : item.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy("install")}
                className="hg-bevel-well w-full h-8 px-3 rounded-lg font-mono text-[11px] flex items-center justify-between border cursor-pointer"
                style={{ borderColor: "var(--hg-line)", color: "var(--hg-fg)" }}
              >
                <span>npm i hazeglow</span>
                {copiedKind === "install" ? (
                  <Check className="w-3.5 h-3.5" style={{ color: "var(--hg-accent)" }} />
                ) : (
                  <Copy className="w-3.5 h-3.5" style={{ color: "var(--hg-muted-fg)" }} />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPasteError(null);
                  setPasteModalOpen(true);
                }}
                className="text-xs font-semibold cursor-pointer text-left hover:underline"
                style={{ color: "var(--hg-accent)" }}
              >
                Paste JSON or Share Link
              </button>
            </HgSection>
          </>
        )}

        {/* ==================== SAVED ==================== */}
        {activeTab === "saved" && (
          <HgSection title="My gradients">
            <form onSubmit={handleSavePreset} className="flex items-end gap-2">
              <label className="flex-1 min-w-0 space-y-1">
                <span className="text-[10px] font-medium block" style={{ color: "var(--hg-muted-fg)" }}>
                  Name
                </span>
                <input
                  type="text"
                  maxLength={60}
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Untitled"
                  className="hg-bevel-well w-full h-8 px-2.5 rounded-lg text-xs border outline-none"
                  style={{ borderColor: "var(--hg-line)", color: "var(--hg-fg)" }}
                />
              </label>
              <button
                type="submit"
                className="hg-bevel-raised h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                style={{ backgroundColor: "var(--hg-fg)", color: "var(--hg-bg)" }}
              >
                {copiedKind === "saved" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{copiedKind === "saved" ? "Saved" : "Save"}</span>
              </button>
            </form>

            {saveError && (
              <p role="alert" className="text-[11px] font-medium" style={{ color: "#fb7185" }}>
                {saveError}
              </p>
            )}

            {savedItems.length === 0 ? (
              <p className="text-xs py-3" style={{ color: "var(--hg-muted-fg)" }}>
                Nothing saved yet. Gradients stay in this browser.
              </p>
            ) : (
              <ul className="space-y-2">
                {savedItems.map((item) => (
                  <li
                    key={item.id}
                    className="hg-bevel flex gap-3 p-2 rounded-xl border"
                    style={{ borderColor: "var(--hg-line)" }}
                  >
                    <div
                      className="w-16 h-12 rounded-lg shrink-0 overflow-hidden border"
                      style={{
                        borderColor: "var(--hg-line)",
                        ...(item.thumbUrl
                          ? {}
                          : { background: buildFallbackCssGradient(item.config) }),
                      }}
                    >
                      {item.thumbUrl && (
                        <img
                          src={item.thumbUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-2.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleRemoveSaved(item.id)}
                            className="font-semibold text-rose-400 cursor-pointer whitespace-nowrap"
                          >
                            Delete it
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="font-medium cursor-pointer whitespace-nowrap"
                            style={{ color: "var(--hg-muted-fg)" }}
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => commitConfig(item.config)}
                            className="font-semibold cursor-pointer whitespace-nowrap"
                            style={{ color: "var(--hg-accent)" }}
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="font-medium cursor-pointer hover:text-rose-400 whitespace-nowrap"
                            style={{ color: "var(--hg-muted-fg)" }}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </HgSection>
        )}
      </div>
    </>
  );

  return (
    <div
      data-hazeglow-theme={theme}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="hg-root relative w-full h-full overflow-hidden select-none"
    >
      {/* Full-bleed Live WebGL2 Canvas Stage */}
      <div
        ref={stageRef}
        onClick={() => setSelectedPoint(null)}
        className="absolute inset-0 w-full h-full"
      >
        {!unsupported ? (
          <Hazeglow
            ref={hazeglowRef}
            config={activeConfig}
            onUnsupported={() => setUnsupported(true)}
            className="w-full h-full block"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center p-6"
            style={{ background: buildFallbackCssGradient(config) }}
          >
            <span className="hg-chip px-3 py-1.5 rounded-lg text-xs font-medium">
              No WebGL2 available — showing a static CSS gradient preview.
            </span>
          </div>
        )}

        {/* Interactive Mesh Point Handles */}
        {config.shape === "mesh" && config.mesh.length > 0 && (
          <div className="pointer-events-none absolute inset-0">
            {config.mesh.map((pt, idx) => {
              const isSelected = selectedPoint === idx;
              const isHovered = hoveredPoint === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Mesh point ${idx + 1}`}
                  aria-pressed={isSelected}
                  onClick={(e) => e.stopPropagation()}
                  onFocus={() => setSelectedPoint(idx)}
                  onPointerEnter={() => setHoveredPoint(idx)}
                  onPointerLeave={() => setHoveredPoint(null)}
                  onPointerDown={(e) => handlePointPointerDown(e, idx)}
                  onPointerMove={(e) => handlePointPointerMove(e, idx)}
                  onPointerUp={handlePointPointerUp}
                  onPointerCancel={handlePointPointerUp}
                  onKeyDown={(e) => handlePointKeyDown(e, idx, pt)}
                  style={{
                    left: `${Math.min(RANGES.center[1], Math.max(RANGES.center[0], pt[0])) * 100}%`,
                    top: `${Math.min(RANGES.center[1], Math.max(RANGES.center[0], pt[1])) * 100}%`,
                  }}
                  className={cn(
                    "group pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 size-9 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none outline-none focus-visible:z-20",
                    (isSelected || isHovered) && "z-10"
                  )}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: pt[2],
                      boxShadow: isSelected
                        ? "0 0 0 2px var(--hg-accent), 0 0 14px var(--hg-led-glow)"
                        : "0 4px 12px rgba(0,0,0,0.45)",
                    }}
                    className={cn(
                      "block rounded-full border-2 border-white transition-transform",
                      isSelected
                        ? "size-6 scale-110"
                        : isHovered
                          ? "size-5 scale-105"
                          : "size-4.5 opacity-90 group-hover:scale-110"
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Top-Left Floating Brand + Play/Pause Pill */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-20 flex items-center gap-2">
        <div className="hg-chip pointer-events-auto h-9 px-3.5 rounded-full flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2">
            <span
              className="hg-switch-led"
              data-on={config.motion !== "none" && !paused ? "true" : "false"}
              aria-hidden="true"
            />
            <span className="text-xs font-bold tracking-tight whitespace-nowrap">
              Soft Diffusion Mesh
            </span>
          </span>
          <span
            className="w-px h-3.5"
            style={{ backgroundColor: "var(--hg-line)" }}
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            disabled={config.motion === "none"}
            title={paused ? "Resume animation" : "Pause animation"}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
            style={{ color: "var(--hg-fg)" }}
          >
            {paused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
            <span>{paused ? "Play" : "Pause"}</span>
          </button>
        </div>
      </div>

      {/* Top-Right Floating Theme Switch + Panel Toggle (desktop shifts left when panel is open) */}
      <div
        className={cn(
          "pointer-events-none absolute top-3.5 sm:top-4 z-20 flex items-center gap-2 transition-all duration-200 right-3.5 sm:right-4",
          desktopPanelOpen ? "lg:right-[372px] xl:right-[388px]" : "lg:right-4"
        )}
      >
        {/* Scoped Light / Dark Theme Segmented Switch */}
        <div
          className="hg-chip pointer-events-auto h-9 p-1 rounded-full flex items-center gap-0.5"
          role="group"
          aria-label="Soft Diffusion Mesh theme"
        >
          <button
            type="button"
            onClick={() => setTheme("light")}
            aria-pressed={theme === "light"}
            title="Light theme"
            className="h-7 w-7 rounded-full flex items-center justify-center cursor-pointer transition-all"
            style={{
              backgroundColor: theme === "light" ? "var(--hg-accent)" : "transparent",
              color: theme === "light" ? "var(--hg-accent-ink)" : "var(--hg-muted-fg)",
            }}
          >
            <Sun className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            aria-pressed={theme === "dark"}
            title="Dark theme"
            className="h-7 w-7 rounded-full flex items-center justify-center cursor-pointer transition-all"
            style={{
              backgroundColor: theme === "dark" ? "var(--hg-accent)" : "transparent",
              color: theme === "dark" ? "var(--hg-accent-ink)" : "var(--hg-muted-fg)",
            }}
          >
            <Moon className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Desktop Panel Collapse Toggle */}
        <button
          type="button"
          onClick={() => setDesktopPanelOpen((o) => !o)}
          title={desktopPanelOpen ? "Hide controls" : "Show controls"}
          aria-label={desktopPanelOpen ? "Hide controls" : "Show controls"}
          className="hg-chip pointer-events-auto hidden lg:flex h-9 w-9 rounded-full items-center justify-center cursor-pointer transition-opacity hover:opacity-80"
          style={{ color: "var(--hg-fg)" }}
        >
          {desktopPanelOpen ? (
            <PanelRightClose className="w-3.5 h-3.5" />
          ) : (
            <PanelRightOpen className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Bottom-Left Floating Mono Readout Pill */}
      <div className="pointer-events-none hidden sm:flex absolute bottom-4 left-4 z-20 items-center">
        <div
          className="hg-chip h-8 px-3.5 rounded-full flex items-center gap-2 font-mono text-[10.5px] tabular-nums"
          style={{ color: "var(--hg-muted-fg)" }}
        >
          <span style={{ color: "var(--hg-fg)" }} className="font-semibold">
            {config.shape}
          </span>
          <span aria-hidden="true">·</span>
          <span>seed {config.seed}</span>
          <span aria-hidden="true">·</span>
          <span>
            {exportSize.width} × {exportSize.height}
          </span>
          <span aria-hidden="true">·</span>
          <span>{paused ? "paused" : config.motion}</span>
          {config.effect !== "none" && (
            <>
              <span aria-hidden="true">·</span>
              <span>{config.effect}</span>
            </>
          )}
        </div>
      </div>

      {/* Desktop Floating Minimal Glass Right Control Panel */}
      {desktopPanelOpen && (
        <aside className="hg-panel hidden lg:flex flex-col absolute top-4 right-4 bottom-4 w-[340px] xl:w-[356px] rounded-2xl overflow-hidden z-20">
          {renderPanelContent()}
        </aside>
      )}

      {/* Mobile Collapsible Bottom Sheet Controls */}
      <div
        className={cn(
          "hg-panel lg:hidden absolute inset-x-2.5 bottom-2.5 rounded-2xl overflow-hidden z-20 flex flex-col transition-all duration-200",
          mobileSheetOpen ? "h-[68%]" : "h-11"
        )}
      >
        <button
          type="button"
          onClick={() => setMobileSheetOpen((v) => !v)}
          className="h-11 px-3.5 shrink-0 flex items-center justify-between gap-2 cursor-pointer"
          style={{ color: "var(--hg-fg)" }}
        >
          <span className="flex items-center gap-2 font-mono text-[11px] tabular-nums min-w-0 truncate">
            <span className="font-semibold">{config.shape}</span>
            <span style={{ color: "var(--hg-muted-fg)" }}>·</span>
            <span style={{ color: "var(--hg-muted-fg)" }}>seed {config.seed}</span>
            <span style={{ color: "var(--hg-muted-fg)" }}>·</span>
            <span style={{ color: "var(--hg-muted-fg)" }}>
              {paused ? "paused" : config.motion}
            </span>
          </span>
          <span
            className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 whitespace-nowrap"
            style={{ color: "var(--hg-accent)" }}
          >
            {mobileSheetOpen ? (
              <>
                <span>Hide</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Controls</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            )}
          </span>
        </button>

        {mobileSheetOpen && <div className="flex-1 min-h-0 flex flex-col">{renderPanelContent()}</div>}
      </div>

      {/* Drag-and-Drop Photo Overlay */}
      {isDraggingFile && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 pointer-events-none border-2 border-dashed backdrop-blur-sm"
          style={{
            backgroundColor: "rgba(0,0,0,0.68)",
            borderColor: "var(--hg-accent)",
            color: "#ffffff",
          }}
        >
          <Upload className="w-8 h-8" style={{ color: "var(--hg-accent)" }} />
          <p className="text-sm font-semibold">Drop photo to extract mesh gradient</p>
          <p className="text-xs opacity-75">Processed locally on your device</p>
        </div>
      )}

      {/* Paste JSON / Share Link Modal */}
      {pasteModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPasteModalOpen(false)}
        >
          <div
            className="hg-panel w-full max-w-md rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold" style={{ color: "var(--hg-fg)" }}>
                  Paste JSON or Share Link
                </h4>
                <p className="text-xs mt-0.5" style={{ color: "var(--hg-muted-fg)" }}>
                  Replaces the current gradient. Undo brings it back.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="p-1 cursor-pointer"
                style={{ color: "var(--hg-muted-fg)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={8}
              spellCheck={false}
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value);
                setPasteError(null);
              }}
              placeholder='Paste { "version": 1, ... } or https://...#c=...'
              className="hg-bevel-well w-full p-2.5 rounded-xl font-mono text-xs border outline-none resize-none"
              style={{ borderColor: "var(--hg-line)", color: "var(--hg-fg)" }}
            />

            {pasteError && (
              <p role="alert" className="text-xs font-medium" style={{ color: "#fb7185" }}>
                {pasteError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="hg-bevel-raised px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                style={{
                  backgroundColor: "var(--hg-surface-2)",
                  borderColor: "var(--hg-line)",
                  color: "var(--hg-fg)",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportPaste}
                className="hg-bevel-raised px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--hg-accent)", color: "var(--hg-accent-ink)" }}
              >
                Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HgIconButton({
  onClick,
  disabled,
  title,
  ariaLabel,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      className="hg-bevel h-9 w-9 rounded-xl flex items-center justify-center border disabled:opacity-35 cursor-pointer shrink-0 transition-colors"
      style={{
        backgroundColor: "var(--hg-surface-2)",
        borderColor: "var(--hg-line)",
        color: "var(--hg-fg)",
      }}
    >
      {children}
    </button>
  );
}

function HgSection({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3
          className="text-[11px] font-semibold uppercase tracking-[0.06em]"
          style={{ color: "var(--hg-muted-fg)" }}
        >
          {title}
        </h3>
        {right}
      </div>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function HgSlider({
  label,
  value,
  min,
  max,
  step = 0.01,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (val: number) => string;
  onChange: (val: number) => void;
}) {
  const formatted = format ? format(value) : value.toFixed(2);
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium" style={{ color: "var(--hg-muted-fg)" }}>
          {label}
        </span>
        <span
          className="font-mono text-[11px] tabular-nums font-semibold"
          style={{ color: "var(--hg-fg)" }}
        >
          {formatted}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="hg-slider w-full"
      />
    </label>
  );
}

function HgLedToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="hg-bevel w-full h-10 px-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer"
      style={{
        backgroundColor: checked ? "var(--hg-surface-2)" : "transparent",
        borderColor: checked ? "var(--hg-accent)" : "var(--hg-line)",
        color: "var(--hg-fg)",
      }}
    >
      <span className="text-xs font-medium">{label}</span>
      <span
        aria-hidden="true"
        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200"
        style={{
          backgroundColor: checked ? "var(--hg-accent)" : "var(--hg-track)",
        }}
      >
        <span
          className={cn(
            "inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200",
            checked ? "translate-x-[18px]" : "translate-x-[3px]"
          )}
        />
      </span>
    </button>
  );
}

function formatEffectSizeValue(effect: Effect, value: number): string {
  const t = (value - 2) / 62;
  switch (effect) {
    case "contour":
      return `${Math.max(3, Math.round(4 + t * 22))} lvl`;
    case "kaleido":
      return `${Math.max(3, Math.round(3 + t * 13))}×`;
    case "posterize":
      return `${Math.max(2, Math.round(2 + t * 12))} bands`;
    case "duotone":
      return `${(0.85 + t * 1.25).toFixed(2)}`;
    case "thermal":
      return `${(0.85 + t * 1.05).toFixed(2)}`;
    case "iridescent":
      return `${(1.4 + t * 2.8).toFixed(1)}×`;
    case "solarize":
      return `${(0.2 + t * 0.65).toFixed(2)}`;
    case "vignette":
      return `${Math.round((1 - t * 0.6) * 100)}%`;
    default:
      return `${Math.round(value)}px`;
  }
}

function HgEffectDropdown({
  value,
  onChange,
}: {
  value: Effect;
  onChange: (effect: Effect) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const activeOptionRef = useRef<HTMLButtonElement>(null);

  const currentIndex = Math.max(
    0,
    EFFECT_OPTIONS.findIndex((o) => o.value === value)
  );
  const currentOption = EFFECT_OPTIONS[currentIndex] ?? EFFECT_OPTIONS[0];

  const handleStep = (delta: number) => {
    const nextIdx =
      (currentIndex + delta + EFFECT_OPTIONS.length) % EFFECT_OPTIONS.length;
    const next = EFFECT_OPTIONS[nextIdx];
    if (next) onChange(next.value);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    const raf = requestAnimationFrame(() => {
      activeOptionRef.current?.scrollIntoView({ block: "nearest" });
      searchInputRef.current?.focus();
    });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const normalizedQuery = query.trim().toLowerCase();
  const groupedOptions = useMemo(() => {
    return EFFECT_GROUPS.map((group) => {
      const items = EFFECT_OPTIONS.filter((opt) => {
        if (opt.group !== group) return false;
        if (!normalizedQuery) return true;
        return (
          opt.label.toLowerCase().includes(normalizedQuery) ||
          opt.group.toLowerCase().includes(normalizedQuery) ||
          opt.value.toLowerCase().includes(normalizedQuery)
        );
      });
      return { group, items };
    }).filter((entry) => entry.items.length > 0);
  }, [normalizedQuery]);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-stretch gap-1.5">
        <button
          type="button"
          onClick={() => {
            setOpen((prev) => {
              if (!prev) setQuery("");
              return !prev;
            });
          }}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="hg-bevel-well flex-1 min-w-0 h-10 px-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors hover:brightness-110 text-left"
          style={{
            borderColor: open ? "var(--hg-accent)" : "var(--hg-line-soft)",
            color: "var(--hg-fg)",
          }}
        >
          <span className="min-w-0 flex flex-col leading-tight">
            <span className="text-xs font-semibold truncate">
              {currentOption.label}
            </span>
            <span
              className="font-mono text-[9px] uppercase tracking-[0.06em] truncate"
              style={{ color: "var(--hg-muted-fg)" }}
            >
              {currentOption.value === "none" ? "No shader" : currentOption.group}
            </span>
          </span>
          <ChevronDown
            size={14}
            className={cn(
              "shrink-0 transition-transform duration-150",
              open && "rotate-180"
            )}
            style={{ color: "var(--hg-muted-fg)" }}
          />
        </button>

        <button
          type="button"
          onClick={() => handleStep(-1)}
          aria-label="Previous effect"
          title="Previous effect"
          className="hg-bevel w-9 h-10 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:brightness-110"
          style={{
            borderColor: "var(--hg-line)",
            color: "var(--hg-muted-fg)",
          }}
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          onClick={() => handleStep(1)}
          aria-label="Next effect"
          title="Next effect"
          className="hg-bevel w-9 h-10 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:brightness-110"
          style={{
            borderColor: "var(--hg-line)",
            color: "var(--hg-muted-fg)",
          }}
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Select shader effect"
          className="hg-panel absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-xl border overflow-hidden shadow-2xl backdrop-blur-xl"
          style={{
            borderColor: "var(--hg-line)",
            backgroundColor: "var(--hg-surface)",
          }}
        >
          <div
            className="flex items-center gap-2 px-2.5 py-2 border-b"
            style={{ borderColor: "var(--hg-line-soft)" }}
          >
            <Search
              size={13}
              className="shrink-0"
              style={{ color: "var(--hg-muted-fg)" }}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${EFFECT_OPTIONS.length} effects...`}
              className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:opacity-60"
              style={{ color: "var(--hg-fg)" }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="p-0.5 rounded cursor-pointer hover:brightness-125"
                style={{ color: "var(--hg-muted-fg)" }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="hg-scrollbar max-h-72 overflow-y-auto p-1.5 space-y-2">
            {groupedOptions.length === 0 ? (
              <div
                className="py-5 text-center text-[11px]"
                style={{ color: "var(--hg-muted-fg)" }}
              >
                No matching effects
              </div>
            ) : (
              groupedOptions.map(({ group, items }) => (
                <div key={group} className="space-y-0.5">
                  <div
                    className="px-2 pt-1 pb-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em]"
                    style={{ color: "var(--hg-muted-fg)" }}
                  >
                    {group}
                  </div>
                  {items.map((opt) => {
                    const selected = opt.value === value;
                    return (
                      <button
                        key={opt.value}
                        ref={selected ? activeOptionRef : undefined}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={cn(
                          "w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer transition-all text-left",
                          selected ? "hg-bevel-raised font-semibold" : "hover:brightness-110"
                        )}
                        style={{
                          backgroundColor: selected
                            ? "var(--hg-surface)"
                            : "transparent",
                          color: selected ? "var(--hg-fg)" : "var(--hg-muted-fg)",
                        }}
                      >
                        <span className="truncate">{opt.label}</span>
                        {selected && (
                          <Check
                            size={13}
                            className="shrink-0"
                            style={{ color: "var(--hg-accent)" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

