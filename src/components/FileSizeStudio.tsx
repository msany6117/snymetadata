import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  CloudUpload,
  Download,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HardDrive,
  FolderArchive,
  Plus,
  Image as ImageIcon,
  FileCode2,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
} from './Icons';
import { cn } from '../lib/utils';
import { formatBytes } from '../services/freepikService';
import {
  MIN_1MB_BYTES,
  STRICT_MAX_UNDER_30MB_BYTES,
  parseImageDimensionsFromBytes,
  buildSingleStoreZipBlob,
} from '../services/fileSizeService';
import { FileSizeWorkerPool } from '../services/fileSizeWorkerClient';

type OperationMode = 'increase' | 'decrease';
type SizeMode = 'range' | 'fixed';
type ReduceStrategy = 'max' | 'metadata_only';

interface QueuedSizeFile {
  id: string;
  file: File;
  ext: string;
  previewUrl: string | null;
  width?: number;
  height?: number;
  originalBytes: number;
  targetBytes: number;
  finalBytes?: number;
  method?: string;
  skipped?: boolean;
  verified?: boolean;
  status: 'idle' | 'processing' | 'done' | 'error';
  error?: string;
  outputBlob?: Blob;
}

interface ZipInfo {
  url: string;
  fileName: string;
  sizeFormatted: string;
  count: number;
}

const MB = 1024 * 1024;
const MAX_SAFE_MB = 29.5;
const MIN_SAFE_MB = 1.1;
const MIN_DECREASE_INPUT_BYTES = 39 * MB;
const TARGET_UNDER_40MB_BYTES = 40 * MB;
const MAX_THUMBNAILS = 60;
const HEADER_SLICE_BYTES = 65536;

const HEADER_DIM_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'psd', 'psb']);
const THUMB_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg']);
const VECTOR_ICON_EXTS = new Set(['eps', 'ai', 'pdf', 'svg', 'psd', 'psb']);

function clampMb(val: number): number {
  if (!Number.isFinite(val)) return 2;
  return Math.max(MIN_SAFE_MB, Math.min(MAX_SAFE_MB, Math.round(val * 10) / 10));
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

let sharedThumbCanvas: HTMLCanvasElement | null = null;
function getThumbCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!sharedThumbCanvas) {
    sharedThumbCanvas = document.createElement('canvas');
    sharedThumbCanvas.width = 88;
    sharedThumbCanvas.height = 88;
  }
  return sharedThumbCanvas;
}

async function generateTinyThumbnail(file: File, ext: string): Promise<{
  previewUrl: string | null;
  width?: number;
  height?: number;
}> {
  const canvas = getThumbCanvas();
  if (!canvas) return { previewUrl: null };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { previewUrl: null };

  // Fast native downsampled decode via createImageBitmap (does NOT keep full-res bitmap)
  if (ext !== 'svg' && typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file, {
        resizeWidth: 88,
        resizeHeight: 88,
        resizeQuality: 'low',
      });
      ctx.clearRect(0, 0, 88, 88);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 88, 88);
      const scale = Math.max(88 / Math.max(1, bitmap.width), 88 / Math.max(1, bitmap.height));
      const dw = bitmap.width * scale;
      const dh = bitmap.height * scale;
      ctx.drawImage(bitmap, (88 - dw) / 2, (88 - dh) / 2, dw, dh);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      return { previewUrl: dataUrl };
    } catch {
      // Fallback below
    } finally {
      if (bitmap) {
        try {
          bitmap.close();
        } catch {
          // ignore
        }
      }
    }
  }

  // Fallback for SVG or browsers without ImageBitmap resize options
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 0;
        const h = img.naturalHeight || img.height || 0;
        if (w > 0 && h > 0) {
          ctx.clearRect(0, 0, 88, 88);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(0, 0, 88, 88);
          const scale = Math.max(88 / w, 88 / h);
          const dw = w * scale;
          const dh = h * scale;
          ctx.drawImage(img, (88 - dw) / 2, (88 - dh) / 2, dw, dh);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          resolve({ previewUrl: dataUrl, width: w, height: h });
        } else {
          resolve({ previewUrl: null });
        }
      } catch {
        resolve({ previewUrl: null });
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ previewUrl: null });
    };
    img.src = url;
  });
}

async function readQuickMetadataAndThumb(
  file: File,
  ext: string,
  includeThumb: boolean
): Promise<{ previewUrl: string | null; width?: number; height?: number }> {
  let width: number | undefined;
  let height: number | undefined;

  if (HEADER_DIM_EXTS.has(ext)) {
    try {
      const sliceLen = Math.min(file.size, HEADER_SLICE_BYTES);
      const buf = await file.slice(0, sliceLen).arrayBuffer();
      const dims = parseImageDimensionsFromBytes(new Uint8Array(buf), ext);
      if (dims) {
        width = dims.width;
        height = dims.height;
      }
    } catch {
      // Non-fatal
    }
  }

  let previewUrl: string | null = null;
  if (includeThumb && THUMB_EXTS.has(ext)) {
    const thumb = await generateTinyThumbnail(file, ext);
    previewUrl = thumb.previewUrl;
    if (!width && thumb.width) width = thumb.width;
    if (!height && thumb.height) height = thumb.height;
  }

  return { previewUrl, width, height };
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 3000);
}

interface QueueFileRowProps {
  item: QueuedSizeFile;
  operationMode: OperationMode;
  isProcessing: boolean;
  onDownload: (item: QueuedSizeFile) => void;
  onRemove: (id: string) => void;
}

const QueueFileRow = React.memo(function QueueFileRow({
  item,
  operationMode,
  isProcessing,
  onDownload,
  onRemove,
}: QueueFileRowProps) {
  return (
    <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-slate-50/70 transition-colors [content-visibility:auto] [contain-intrinsic-size:auto_72px]">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
          {item.previewUrl ? (
            <img
              src={item.previewUrl}
              alt={item.file.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          ) : VECTOR_ICON_EXTS.has(item.ext) ? (
            <FileCode2 className="w-5 h-5 text-indigo-600" />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" />
          )}
        </div>

        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">{item.file.name}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
            <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono font-bold text-slate-700 uppercase text-[10px]">
              {item.ext || 'FILE'}
            </span>
            {item.width && item.height && (
              <span className="font-mono text-slate-600">
                {item.width} &times; {item.height} px (Unchanged)
              </span>
            )}
            <span className="font-mono">
              Original:{' '}
              <strong
                className={
                  item.originalBytes < MIN_1MB_BYTES ? 'text-amber-600' : 'text-slate-700'
                }
              >
                {formatBytes(item.originalBytes)}
              </strong>
            </span>
            {item.finalBytes !== undefined && (
              <span className="font-mono text-emerald-700 font-bold">
                &rarr; {formatBytes(item.finalBytes)}
                {operationMode === 'decrease' && item.finalBytes < item.originalBytes && (
                  <span className="ml-1 text-[10px] text-emerald-600">
                    (-{(((item.originalBytes - item.finalBytes) / item.originalBytes) * 100).toFixed(1)}%)
                  </span>
                )}
              </span>
            )}
          </div>
          {item.method && item.status === 'done' && (
            <p className="text-[10px] text-slate-400 mt-0.5">
              {item.method}
              {item.verified ? ' · Integrity Verified' : ''}
            </p>
          )}
          {item.error && (
            <p className="text-[11px] text-rose-600 font-medium mt-0.5 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{item.error}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        {item.status === 'idle' && (
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
            Queued
          </span>
        )}
        {item.status === 'processing' && (
          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold inline-flex items-center gap-1.5">
            <RefreshCw className="w-3 h-3 animate-spin" />
            {operationMode === 'decrease' ? 'Optimizing...' : 'Boosting...'}
          </span>
        )}
        {item.status === 'done' && item.outputBlob && (
          <>
            <span
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1',
                item.skipped
                  ? 'bg-slate-100 text-slate-600'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              )}
            >
              <CheckCircle2 className="w-3 h-3" />
              {item.skipped
                ? 'Untouched'
                : operationMode === 'decrease'
                  ? item.finalBytes !== undefined && item.finalBytes < TARGET_UNDER_40MB_BYTES
                    ? 'Under 40 MB'
                    : 'Reduced'
                  : 'Ready'}
            </span>
            <button
              type="button"
              onClick={() => onDownload(item)}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Save
            </button>
          </>
        )}
        {item.status === 'error' && (
          <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold">
            Failed
          </span>
        )}

        <button
          type="button"
          onClick={() => onRemove(item.id)}
          disabled={isProcessing}
          title="Remove file"
          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});

export default function FileSizeStudio() {
  const [items, setItems] = useState<QueuedSizeFile[]>([]);
  const itemsRef = useRef<QueuedSizeFile[]>(items);
  itemsRef.current = items;

  const [operationMode, setOperationMode] = useState<OperationMode>('increase');
  const [sizeMode, setSizeMode] = useState<SizeMode>('range');
  const [fixedMb, setFixedMb] = useState<number>(3.0);
  const [minRangeMb, setMinRangeMb] = useState<number>(1.5);
  const [maxRangeMb, setMaxRangeMb] = useState<number>(8.0);
  const [skipAlreadyLarger, setSkipAlreadyLarger] = useState<boolean>(true);
  const [includeSkippedInZip, setIncludeSkippedInZip] = useState<boolean>(true);

  const [reduceStrategy, setReduceStrategy] = useState<ReduceStrategy>('max');
  const [preserveColorProfile, setPreserveColorProfile] = useState<boolean>(true);
  const [preserveMetadata, setPreserveMetadata] = useState<boolean>(false);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ completed: number; total: number; currentName: string } | null>(null);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [zipProgress, setZipProgress] = useState<{ completed: number; total: number } | null>(null);
  const [zipInfo, setZipInfo] = useState<ZipInfo | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);
  const [filterNotice, setFilterNotice] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ loaded: number; total: number } | null>(null);
  const zipUrlRef = useRef<string | null>(null);
  const mountedRef = useRef<boolean>(true);
  const dropSeqRef = useRef<number>(0);
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const uploadClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workerPoolRef = useRef<FileSizeWorkerPool | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (progressTimerRef.current) {
        clearTimeout(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      if (uploadClearTimerRef.current) {
        clearTimeout(uploadClearTimerRef.current);
        uploadClearTimerRef.current = null;
      }
      if (workerPoolRef.current) {
        workerPoolRef.current.dispose();
        workerPoolRef.current = null;
      }
      if (zipUrlRef.current) {
        URL.revokeObjectURL(zipUrlRef.current);
        zipUrlRef.current = null;
      }
    };
  }, []);

  const clearZipResult = useCallback(() => {
    if (zipUrlRef.current) {
      URL.revokeObjectURL(zipUrlRef.current);
      zipUrlRef.current = null;
    }
    setZipInfo(null);
    setZipProgress(null);
    setZipError(null);
  }, []);

  const pickTargetBytes = useCallback((): number => {
    if (sizeMode === 'fixed') {
      const clamped = clampMb(fixedMb);
      return Math.min(STRICT_MAX_UNDER_30MB_BYTES, Math.max(MIN_1MB_BYTES, Math.round(clamped * MB)));
    }
    const low = clampMb(Math.min(minRangeMb, maxRangeMb));
    const high = clampMb(Math.max(minRangeMb, maxRangeMb));
    const chosenMb = low + Math.random() * Math.max(0.1, high - low);
    return Math.min(STRICT_MAX_UNDER_30MB_BYTES, Math.max(MIN_1MB_BYTES, Math.round(chosenMb * MB)));
  }, [sizeMode, fixedMb, minRangeMb, maxRangeMb]);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (!acceptedFiles.length) return;
      clearZipResult();

      let filesToQueue = acceptedFiles;
      if (operationMode === 'decrease') {
        const eligible = acceptedFiles.filter((f) => f.size >= MIN_DECREASE_INPUT_BYTES);
        const skippedSmall = acceptedFiles.length - eligible.length;
        if (skippedSmall > 0) {
          setFilterNotice(
            `${skippedSmall} file${skippedSmall > 1 ? 's' : ''} under 39 MB skipped automatically (39 MB+ only).`
          );
        } else {
          setFilterNotice(null);
        }
        if (eligible.length === 0) return;
        filesToQueue = eligible;
      } else {
        setFilterNotice(null);
      }

      const mySeq = dropSeqRef.current;
      const baseStamp = Date.now();
      if (uploadClearTimerRef.current) {
        clearTimeout(uploadClearTimerRef.current);
        uploadClearTimerRef.current = null;
      }
      setUploadProgress({ loaded: 0, total: filesToQueue.length });

      // Immediately queue every dropped file in one state update (<5ms, zero UI lag)
      const immediateItems: QueuedSizeFile[] = filesToQueue.map((file, idx) => {
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        return {
          id: `${baseStamp}_${idx}_${Math.random().toString(36).slice(2, 8)}`,
          file,
          ext,
          previewUrl: null,
          originalBytes: file.size,
          targetBytes: pickTargetBytes(),
          status: 'idle',
        };
      });

      const existingThumbCount = itemsRef.current.reduce(
        (acc, it) => acc + (it.previewUrl ? 1 : 0),
        0
      );
      setItems((prev) => [...prev, ...immediateItems]);

      // Background progressive lightweight header & tiny thumbnail loader
      const runMetaQueue = async () => {
        const pendingPatches = new Map<
          string,
          { previewUrl?: string | null; width?: number; height?: number }
        >();
        let lastFlush = 0;
        let thumbsBudget = Math.max(0, MAX_THUMBNAILS - existingThumbCount);

        const flushPatches = () => {
          if (pendingPatches.size === 0 || !mountedRef.current || dropSeqRef.current !== mySeq) {
            pendingPatches.clear();
            return;
          }
          const snapshot = new Map(pendingPatches);
          pendingPatches.clear();
          lastFlush = performance.now();
          setItems((prev) => {
            let changed = false;
            const next = prev.map((it) => {
              const patch = snapshot.get(it.id);
              if (!patch) return it;
              changed = true;
              return {
                ...it,
                previewUrl: patch.previewUrl ?? it.previewUrl,
                width: patch.width ?? it.width,
                height: patch.height ?? it.height,
              };
            });
            return changed ? next : prev;
          });
        };

        let cursor = 0;
        let loadedCount = 0;
        const worker = async () => {
          while (cursor < immediateItems.length) {
            if (!mountedRef.current || dropSeqRef.current !== mySeq) return;
            const target = immediateItems[cursor++];
            const canThumb = thumbsBudget > 0 && THUMB_EXTS.has(target.ext);
            if (canThumb) thumbsBudget--;

            if (HEADER_DIM_EXTS.has(target.ext) || canThumb) {
              const info = await readQuickMetadataAndThumb(target.file, target.ext, canThumb);
              if (info.previewUrl || info.width || info.height) {
                pendingPatches.set(target.id, info);
              }
              if (performance.now() - lastFlush >= 100) {
                flushPatches();
              }
              await yieldToMain();
            }
            loadedCount++;
            if (mountedRef.current && dropSeqRef.current === mySeq) {
              setUploadProgress({ loaded: loadedCount, total: immediateItems.length });
            }
          }
        };

        await Promise.all([worker(), worker()]);
        flushPatches();
      };

      runMetaQueue()
        .catch((err) => {
          console.error('Failed to read file metadata:', err);
        })
        .finally(() => {
          if (mountedRef.current && dropSeqRef.current === mySeq) {
            setUploadProgress({ loaded: immediateItems.length, total: immediateItems.length });
            uploadClearTimerRef.current = setTimeout(() => {
              if (mountedRef.current && dropSeqRef.current === mySeq) {
                setUploadProgress(null);
              }
            }, 260);
          }
        });
    },
    [clearZipResult, operationMode, pickTargetBytes]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'],
      'application/postscript': ['.eps', '.ai', '.ps'],
      'application/eps': ['.eps'],
      'application/x-eps': ['.eps'],
      'image/eps': ['.eps'],
      'application/pdf': ['.pdf'],
      'image/vnd.adobe.photoshop': ['.psd', '.psb'],
      'application/x-photoshop': ['.psd'],
      'application/photoshop': ['.psd'],
      'application/psd': ['.psd'],
    } as any,
    multiple: true,
  } as any);

  const removeItem = useCallback(
    (id: string) => {
      clearZipResult();
      setItems((prev) => prev.filter((i) => i.id !== id));
    },
    [clearZipResult]
  );

  const handleDownloadItem = useCallback((item: QueuedSizeFile) => {
    const blob = item.outputBlob ?? item.file;
    triggerBrowserDownload(blob, item.file.name);
  }, []);

  const clearAll = () => {
    dropSeqRef.current++;
    if (workerPoolRef.current) {
      workerPoolRef.current.dispose();
      workerPoolRef.current = null;
    }
    clearZipResult();
    setFilterNotice(null);
    if (uploadClearTimerRef.current) {
      clearTimeout(uploadClearTimerRef.current);
      uploadClearTimerRef.current = null;
    }
    setUploadProgress(null);
    setItems([]);
  };

  const handleSwitchOperationMode = (nextMode: OperationMode) => {
    if (nextMode === operationMode || isProcessing) return;
    clearZipResult();
    setOperationMode(nextMode);

    if (nextMode === 'decrease') {
      const prevItems = itemsRef.current;
      const eligible = prevItems.filter((item) => item.originalBytes >= MIN_DECREASE_INPUT_BYTES);
      const removedCount = prevItems.length - eligible.length;
      if (removedCount > 0) {
        setFilterNotice(
          `${removedCount} file${removedCount > 1 ? 's' : ''} under 39 MB removed automatically (39 MB+ only).`
        );
      } else {
        setFilterNotice(null);
      }
      setItems(
        eligible.map((item) => ({
          ...item,
          finalBytes: undefined,
          method: undefined,
          skipped: undefined,
          verified: undefined,
          status: 'idle',
          error: undefined,
          outputBlob: undefined,
        }))
      );
      return;
    }

    setFilterNotice(null);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        finalBytes: undefined,
        method: undefined,
        skipped: undefined,
        verified: undefined,
        status: 'idle',
        error: undefined,
        outputBlob: undefined,
      }))
    );
  };

  const handleProcessAll = async (onlyPending = false) => {
    const currentList = itemsRef.current;
    const targets = onlyPending
      ? currentList.filter((i) => i.status === 'idle' || i.status === 'error')
      : currentList;

    if (targets.length === 0 || isProcessing) return;

    clearZipResult();
    setIsProcessing(true);
    setProgress({ completed: 0, total: targets.length, currentName: targets[0].file.name });

    if (!workerPoolRef.current) {
      workerPoolRef.current = new FileSizeWorkerPool(2);
    }
    const pool = workerPoolRef.current;
    const myRunSeq = dropSeqRef.current;

    const targetMap = new Map<string, number>();
    targets.forEach((item) => {
      targetMap.set(item.id, pickTargetBytes());
    });

    const pendingPatches = new Map<string, Partial<QueuedSizeFile>>();
    let completedCount = 0;
    let latestName = targets[0].file.name;
    let lastFlush = 0;

    const flushBatchUpdates = (force = false) => {
      if (!mountedRef.current || dropSeqRef.current !== myRunSeq) {
        pendingPatches.clear();
        return;
      }
      if (!force && performance.now() - lastFlush < 80) return;
      lastFlush = performance.now();

      if (pendingPatches.size > 0) {
        const snapshot = new Map(pendingPatches);
        pendingPatches.clear();
        setItems((prev) =>
          prev.map((x) => {
            const patch = snapshot.get(x.id);
            return patch ? { ...x, ...patch } : x;
          })
        );
      }
      setProgress({
        completed: completedCount,
        total: targets.length,
        currentName: latestName,
      });
    };

    const queue = [...targets];
    const hasLargeFiles = targets.some((t) => t.originalBytes >= 30 * MB);
    const CONCURRENCY = hasLargeFiles ? 1 : 2;

    const worker = async () => {
      while (queue.length > 0) {
        if (!mountedRef.current || dropSeqRef.current !== myRunSeq) break;
        const item = queue.shift();
        if (!item) break;
        const targetBytes = targetMap.get(item.id) || pickTargetBytes();

        latestName = item.file.name;
        pendingPatches.set(item.id, {
          status: 'processing',
          error: undefined,
          targetBytes,
        });
        flushBatchUpdates(false);

        try {
          const result =
            operationMode === 'decrease'
              ? await pool.runReduce(item.file, {
                  strategy: reduceStrategy,
                  preserveColorProfile,
                  preserveMetadata,
                })
              : await pool.runExpand(item.file, {
                  targetBytes,
                  skipIfAlreadyLargerOrEqual: skipAlreadyLarger,
                  maxAllowedBytes: STRICT_MAX_UNDER_30MB_BYTES,
                });

          pendingPatches.set(item.id, {
            status: 'done',
            width: result.width ?? item.width,
            height: result.height ?? item.height,
            finalBytes: result.finalBytes,
            method: result.method,
            skipped: result.skipped,
            verified: result.verified,
            outputBlob: result.blob,
          });
        } catch (err: any) {
          pendingPatches.set(item.id, {
            status: 'error',
            error: err?.message || 'Could not process file.',
          });
        }

        completedCount++;
        flushBatchUpdates(false);
        await yieldToMain();
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
    flushBatchUpdates(true);

    if (mountedRef.current) {
      setIsProcessing(false);
      if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
      progressTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setProgress(null);
      }, 1800);
    }
  };

  const handleBuildBatchZip = async () => {
    const readyItems = itemsRef.current.filter(
      (i) => i.status === 'done' && i.outputBlob && (includeSkippedInZip || !i.skipped)
    );
    if (readyItems.length === 0 || isZipping) return;

    clearZipResult();
    setIsZipping(true);
    setZipProgress({ completed: 0, total: readyItems.length });

    const prefix = operationMode === 'decrease' ? 'SNYMETADATA_Reduced_Files' : 'SNYMETADATA_Files';
    const dateTag = new Date().toISOString().slice(0, 10);
    const folderName = `${prefix}_${dateTag}`;

    const usedNames = new Map<string, number>();
    const entries: Array<{ path: string; blob: Blob }> = [];
    for (const item of readyItems) {
      if (!item.outputBlob) continue;
      let name = item.file.name;
      const count = usedNames.get(name) || 0;
      if (count > 0) {
        const dotIdx = name.lastIndexOf('.');
        name =
          dotIdx > 0
            ? `${name.slice(0, dotIdx)}_${count + 1}${name.slice(dotIdx)}`
            : `${name}_${count + 1}`;
      }
      usedNames.set(item.file.name, count + 1);
      entries.push({ path: `${folderName}/${name}`, blob: item.outputBlob });
    }

    try {
      let lastProgUpdate = 0;
      const zipBlob = await buildSingleStoreZipBlob(entries, (completed, total) => {
        const now = performance.now();
        if (completed === total || now - lastProgUpdate >= 90) {
          lastProgUpdate = now;
          if (mountedRef.current) setZipProgress({ completed, total });
        }
      });

      const url = URL.createObjectURL(zipBlob);
      if (!mountedRef.current) {
        URL.revokeObjectURL(url);
        return;
      }

      const zipFileName = `${folderName}.zip`;
      zipUrlRef.current = url;
      setZipInfo({
        url,
        fileName: zipFileName,
        sizeFormatted: formatBytes(zipBlob.size),
        count: entries.length,
      });

      const link = document.createElement('a');
      link.href = url;
      link.download = zipFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      if (mountedRef.current) {
        setZipError(err?.message || 'Failed to build ZIP archive.');
      }
    } finally {
      if (mountedRef.current) {
        setIsZipping(false);
        setZipProgress(null);
      }
    }
  };

  const {
    doneItems,
    pendingOrErrorItems,
    under1MbCount,
    totalOriginalBytes,
    totalFinalBytes,
    totalSavedBytes,
    totalSavedPct,
  } = useMemo(() => {
    const done: QueuedSizeFile[] = [];
    const pending: QueuedSizeFile[] = [];
    let under1Mb = 0;
    let orig = 0;
    let fin = 0;
    for (const item of items) {
      if (item.status === 'done') done.push(item);
      if (item.status === 'idle' || item.status === 'error') pending.push(item);
      if (item.originalBytes < MIN_1MB_BYTES) under1Mb++;
      orig += item.originalBytes;
      fin += item.finalBytes ?? item.originalBytes;
    }
    const saved = Math.max(0, orig - fin);
    const pct = orig > 0 ? Math.round((saved / orig) * 1000) / 10 : 0;
    return {
      doneItems: done,
      pendingOrErrorItems: pending,
      under1MbCount: under1Mb,
      totalOriginalBytes: orig,
      totalFinalBytes: fin,
      totalSavedBytes: saved,
      totalSavedPct: pct,
    };
  }, [items]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            File Size Expander
          </h2>
        </div>

        {items.length > 0 && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 w-full sm:w-auto">
            <div
              {...getRootProps()}
              role="button"
              tabIndex={0}
              className="min-h-[42px] sm:min-h-0 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <input {...getInputProps()} />
              <Plus className="w-3.5 h-3.5" />
              Add More Files
            </div>

            <button
              type="button"
              onClick={() => handleProcessAll(false)}
              disabled={isProcessing}
              className={cn(
                'min-h-[42px] sm:min-h-0 px-4 py-2.5 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer',
                operationMode === 'decrease'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              )}
            >
              {isProcessing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {operationMode === 'decrease'
                ? pendingOrErrorItems.length === items.length
                  ? `Decrease All Sizes (${items.length})`
                  : `Re-Optimize All (${items.length})`
                : pendingOrErrorItems.length === items.length
                  ? `Increase All Sizes (${items.length})`
                  : `Re-Process All (${items.length})`}
            </button>

            {doneItems.length > 0 && (
              <button
                type="button"
                onClick={handleBuildBatchZip}
                disabled={isZipping || isProcessing}
                className="min-h-[42px] sm:min-h-0 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {isZipping ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FolderArchive className="w-3.5 h-3.5" />
                )}
                {isZipping && zipProgress
                  ? `Zipping (${zipProgress.completed}/${zipProgress.total})...`
                  : `Download All ZIP (${doneItems.length})`}
              </button>
            )}

            <button
              type="button"
              onClick={clearAll}
              disabled={isProcessing}
              className="min-h-[42px] sm:min-h-0 px-3 py-2.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200/80 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          </div>
        )}
      </header>

      {/* Operation Mode Switcher */}
      <div className="inline-flex p-1 bg-slate-100 rounded-2xl border border-slate-200/90 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => handleSwitchOperationMode('increase')}
          disabled={isProcessing}
          className={cn(
            'flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2',
            operationMode === 'increase'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Increase Size</span>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchOperationMode('decrease')}
          disabled={isProcessing}
          className={cn(
            'flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2',
            operationMode === 'decrease'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <ArrowDownRight className="w-4 h-4" />
          <span>Decrease Size (Lossless)</span>
        </button>
      </div>

      {/* Controls Card */}
      {operationMode === 'increase' ? (
      <section className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-indigo-600" />
            Target Size (1 MB – Under 30 MB)
          </h3>

          <div className="flex sm:inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 w-full sm:w-auto self-start">
            <button
              type="button"
              onClick={() => setSizeMode('range')}
              className={cn(
                'flex-1 sm:flex-none min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center',
                sizeMode === 'range'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Organic Range (Min–Max)
            </button>
            <button
              type="button"
              onClick={() => setSizeMode('fixed')}
              className={cn(
                'flex-1 sm:flex-none min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center',
                sizeMode === 'fixed'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Fixed Target Size
            </button>
          </div>
        </div>

        {sizeMode === 'range' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Minimum Target Size</span>
                <span className="font-mono text-indigo-600">{minRangeMb.toFixed(1)} MB</span>
              </div>
              <input
                type="range"
                min={MIN_SAFE_MB}
                max={MAX_SAFE_MB}
                step={0.1}
                value={minRangeMb}
                onChange={(e) => {
                  const val = clampMb(parseFloat(e.target.value));
                  setMinRangeMb(val);
                  if (val > maxRangeMb) setMaxRangeMb(val);
                }}
                className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>1.1 MB</span>
                <span>15 MB</span>
                <span>29.5 MB</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Maximum Target Size (&lt; 30 MB)</span>
                <span className="font-mono text-indigo-600">{maxRangeMb.toFixed(1)} MB</span>
              </div>
              <input
                type="range"
                min={MIN_SAFE_MB}
                max={MAX_SAFE_MB}
                step={0.1}
                value={maxRangeMb}
                onChange={(e) => {
                  const val = clampMb(parseFloat(e.target.value));
                  setMaxRangeMb(val);
                  if (val < minRangeMb) setMinRangeMb(val);
                }}
                className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>1.1 MB</span>
                <span>15 MB</span>
                <span>29.5 MB</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">Quick Safe Ranges</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '1.5 – 4 MB', min: 1.5, max: 4.0 },
                  { label: '2 – 8 MB', min: 2.0, max: 8.0 },
                  { label: '5 – 15 MB', min: 5.0, max: 15.0 },
                  { label: '10 – 25 MB', min: 10.0, max: 25.0 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMinRangeMb(preset.min);
                      setMaxRangeMb(preset.max);
                    }}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer',
                      minRangeMb === preset.min && maxRangeMb === preset.max
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Exact Target Size (Under 30 MB)</span>
                <span className="font-mono text-indigo-600">{fixedMb.toFixed(1)} MB</span>
              </div>
              <input
                type="range"
                min={MIN_SAFE_MB}
                max={MAX_SAFE_MB}
                step={0.1}
                value={fixedMb}
                onChange={(e) => setFixedMb(clampMb(parseFloat(e.target.value)))}
                className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>1.1 MB</span>
                <span>10 MB</span>
                <span>20 MB</span>
                <span>29.5 MB</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">Quick Target Presets</span>
              <div className="flex flex-wrap gap-2">
                {[1.5, 2, 3, 5, 10, 15, 20, 25, 29].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setFixedMb(val)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer font-mono',
                      fixedMb === val
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    )}
                  >
                    {val} MB
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={skipAlreadyLarger}
              onChange={(e) => setSkipAlreadyLarger(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 accent-indigo-600 cursor-pointer"
            />
            <span>Skip files already &ge; target size</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={includeSkippedInZip}
              onChange={(e) => setIncludeSkippedInZip(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 accent-indigo-600 cursor-pointer"
            />
            <span>Include skipped files in ZIP</span>
          </label>
        </div>
      </section>
      ) : (
      <section className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Lossless Size Reduction</span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
              39 MB+ Only
            </span>
          </h3>

          <div className="flex sm:inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 w-full sm:w-auto self-start">
            <button
              type="button"
              onClick={() => setReduceStrategy('max')}
              className={cn(
                'flex-1 sm:flex-none min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center',
                reduceStrategy === 'max'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Max Lossless
            </button>
            <button
              type="button"
              onClick={() => setReduceStrategy('metadata_only')}
              className={cn(
                'flex-1 sm:flex-none min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center',
                reduceStrategy === 'metadata_only'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Metadata &amp; Padding Only
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={preserveColorProfile}
              onChange={(e) => setPreserveColorProfile(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer"
            />
            <span>Preserve Color Profile (ICC / sRGB)</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={preserveMetadata}
              onChange={(e) => setPreserveMetadata(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer"
            />
            <span>Keep EXIF / XMP Metadata</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={includeSkippedInZip}
              onChange={(e) => setIncludeSkippedInZip(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer"
            />
            <span>Include untouched files in ZIP</span>
          </label>
        </div>
      </section>
      )}

      {/* Progress Bar */}
      {progress && (
        <div className="p-4 bg-indigo-50/80 border border-indigo-200/80 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
              <span className="font-bold text-indigo-950">
                Processing {progress.completed} of {progress.total}:
              </span>
              <span className="text-indigo-700 font-medium truncate max-w-xs">
                {progress.currentName}
              </span>
            </div>
            <span className="font-mono font-bold text-indigo-700">
              {Math.round((progress.completed / Math.max(1, progress.total)) * 100)}%
            </span>
          </div>
          <div className="w-full bg-indigo-200/60 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-300"
              style={{
                width: `${(progress.completed / Math.max(1, progress.total)) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Batch ZIP Ready Banner */}
      {zipInfo && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-950">
                Batch ZIP Ready: {zipInfo.fileName}
              </p>
              <p className="text-[11px] text-emerald-700">
                {zipInfo.count} files packaged with exact original filenames &amp; dimensions · Total {zipInfo.sizeFormatted}
              </p>
            </div>
          </div>
          <a
            href={zipInfo.url}
            download={zipInfo.fileName}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            Download Again
          </a>
        </div>
      )}

      {filterNotice && (
        <div className="px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-800 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span className="font-medium">{filterNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setFilterNotice(null)}
            className="text-[11px] font-bold text-amber-700 hover:text-amber-900 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {zipError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-xs text-rose-700 shadow-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{zipError}</span>
        </div>
      )}

      {/* Live File Upload Progress Indicator */}
      {uploadProgress && (
        <div className="p-3.5 sm:p-4 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2.5 transition-all">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600 shrink-0" />
              <span className="font-semibold text-slate-800 truncate">
                Reading {uploadProgress.loaded} / {uploadProgress.total}{' '}
                {uploadProgress.total === 1 ? 'file' : 'files'}...
              </span>
            </div>
            <span className="font-mono text-indigo-600 font-bold text-xs shrink-0">
              {Math.round((uploadProgress.loaded / Math.max(1, uploadProgress.total)) * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-200 ease-out"
              style={{ width: `${Math.round((uploadProgress.loaded / Math.max(1, uploadProgress.total)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Dropzone or Batch Table */}
      {items.length === 0 ? (
        <div
          {...getRootProps()}
          className={cn(
            'relative group min-h-[240px] sm:h-[310px] p-5 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center transition-all duration-200 cursor-pointer bg-white shadow-xs',
            isDragActive
              ? 'border-indigo-500 bg-indigo-50/40 shadow-lg shadow-indigo-500/10'
              : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/60 hover:shadow-md'
          )}
        >
          <input {...getInputProps()} />
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-50 group-hover:bg-indigo-100 flex items-center justify-center mb-4 sm:mb-5 transition-all duration-200">
            <CloudUpload
              className={cn(
                'w-7 h-7 sm:w-8 sm:h-8 transition-colors duration-200',
                isDragActive ? 'text-indigo-600' : 'text-indigo-500'
              )}
            />
          </div>
          <div className="text-center px-2 sm:px-4">
            <p className="text-base sm:text-lg font-bold text-slate-800">
              Drag &amp; drop files here
            </p>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              or{' '}
              <span className="text-indigo-600 font-semibold underline underline-offset-2">
                browse files
              </span>{' '}
              from your computer
            </p>
          </div>
          <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 sm:px-4">
            <span>JPG / JPEG</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span>PNG</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span>WebP</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span>EPS / AI / PDF</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span>PSD</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span>SVG</span>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Batch Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Uploaded Files</p>
              <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1 font-mono">{items.length}</p>
            </div>
            {operationMode === 'decrease' ? (
              <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Space Saved</p>
                <p className="text-base sm:text-lg font-extrabold text-emerald-600 mt-1 font-mono">
                  {totalSavedBytes > 0 ? `-${formatBytes(totalSavedBytes)} (-${totalSavedPct}%)` : '0 B'}
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Under 1 MB</p>
                <p className="text-lg sm:text-xl font-extrabold text-amber-600 mt-1 font-mono">{under1MbCount}</p>
              </div>
            )}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completed</p>
              <p className="text-lg sm:text-xl font-extrabold text-emerald-600 mt-1 font-mono">
                {doneItems.length} / {items.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Batch Size</p>
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 mt-1.5 font-mono break-words">
                {formatBytes(totalOriginalBytes)} &rarr;{' '}
                <span className={operationMode === 'decrease' ? 'text-emerald-600' : 'text-indigo-600'}>
                  {formatBytes(totalFinalBytes)}
                </span>
              </p>
            </div>
          </div>

          {/* File Queue List */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden divide-y divide-slate-100 shadow-xs">
            {items.map((item) => (
              <QueueFileRow
                key={item.id}
                item={item}
                operationMode={operationMode}
                isProcessing={isProcessing}
                onDownload={handleDownloadItem}
                onRemove={removeItem}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
