import React, { useState, useCallback, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { useDropzone } from 'react-dropzone';
import {
  Upload,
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
} from 'lucide-react';
import { cn } from '../lib/utils';
import { formatBytes } from '../services/freepikService';
import {
  expandFileSizeLossless,
  MIN_1MB_BYTES,
  STRICT_MAX_UNDER_30MB_BYTES,
} from '../services/fileSizeService';

type SizeMode = 'range' | 'fixed';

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
  outputUrl?: string;
}

const MB = 1024 * 1024;
const MAX_SAFE_MB = 29.5;
const MIN_SAFE_MB = 1.1;

function clampMb(val: number): number {
  if (!Number.isFinite(val)) return 2;
  return Math.max(MIN_SAFE_MB, Math.min(MAX_SAFE_MB, Math.round(val * 10) / 10));
}

function getPreviewDimensions(file: File): Promise<{ previewUrl: string | null; width?: number; height?: number }> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext);
  if (!isImage) {
    return Promise.resolve({ previewUrl: null });
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        previewUrl: url,
        width: img.naturalWidth || img.width || undefined,
        height: img.naturalHeight || img.height || undefined,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ previewUrl: null });
    };
    img.src = url;
  });
}

export default function FileSizeStudio() {
  const [items, setItems] = useState<QueuedSizeFile[]>([]);
  const itemsRef = useRef<QueuedSizeFile[]>(items);
  itemsRef.current = items;

  const [sizeMode, setSizeMode] = useState<SizeMode>('range');
  const [fixedMb, setFixedMb] = useState<number>(3.0);
  const [minRangeMb, setMinRangeMb] = useState<number>(1.5);
  const [maxRangeMb, setMaxRangeMb] = useState<number>(8.0);
  const [skipAlreadyLarger, setSkipAlreadyLarger] = useState<boolean>(true);
  const [includeSkippedInZip, setIncludeSkippedInZip] = useState<boolean>(true);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ completed: number; total: number; currentName: string } | null>(null);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [zipInfo, setZipInfo] = useState<{ url: string; fileName: string; sizeFormatted: string; count: number } | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);
  const zipUrlRef = useRef<string | null>(null);
  const mountedRef = useRef<boolean>(true);
  const dropSeqRef = useRef<number>(0);
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Revoke all allocated object URLs and clear timers on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (progressTimerRef.current) {
        clearTimeout(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      itemsRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
      });
      if (zipUrlRef.current) URL.revokeObjectURL(zipUrlRef.current);
    };
  }, []);

  const clearZipResult = useCallback(() => {
    if (zipUrlRef.current) {
      URL.revokeObjectURL(zipUrlRef.current);
      zipUrlRef.current = null;
    }
    setZipInfo(null);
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
      const mySeq = dropSeqRef.current;

      const loadBatch = async () => {
        const added: QueuedSizeFile[] = [];
        const CONCURRENCY = 6;
        for (let i = 0; i < acceptedFiles.length; i += CONCURRENCY) {
          if (!mountedRef.current || dropSeqRef.current !== mySeq) {
            added.forEach((a) => {
              if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
            });
            return;
          }
          const chunk = acceptedFiles.slice(i, i + CONCURRENCY);
          const resolved = await Promise.all(
            chunk.map(async (file) => {
              const ext = (file.name.split('.').pop() || '').toLowerCase();
              const info = await getPreviewDimensions(file);
              return {
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                file,
                ext,
                previewUrl: info.previewUrl,
                width: info.width,
                height: info.height,
                originalBytes: file.size,
                targetBytes: pickTargetBytes(),
                status: 'idle' as const,
              };
            })
          );
          added.push(...resolved);
        }
        if (!mountedRef.current || dropSeqRef.current !== mySeq) {
          added.forEach((a) => {
            if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
          });
          return;
        }
        setItems((prev) => [...prev, ...added]);
      };

      loadBatch().catch((err) => {
        console.error('Failed to read dropped files:', err);
      });
    },
    [clearZipResult, pickTargetBytes]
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

  const removeItem = (id: string) => {
    clearZipResult();
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      if (target?.outputUrl) URL.revokeObjectURL(target.outputUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    dropSeqRef.current++;
    clearZipResult();
    itemsRef.current.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    });
    setItems([]);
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

    // Assign fresh target sizes per current settings before starting
    const targetMap = new Map<string, number>();
    targets.forEach((item) => {
      targetMap.set(item.id, pickTargetBytes());
    });

    const queue = [...targets];
    let completedCount = 0;
    const CONCURRENCY = 3;

    const worker = async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        const targetBytes = targetMap.get(item.id) || pickTargetBytes();

        setProgress((p) => (p ? { ...p, currentName: item.file.name } : null));
        setItems((prev) =>
          prev.map((x) =>
            x.id === item.id ? { ...x, status: 'processing', error: undefined, targetBytes } : x
          )
        );

        try {
          const result = await expandFileSizeLossless(item.file, {
            targetBytes,
            skipIfAlreadyLargerOrEqual: skipAlreadyLarger,
            maxAllowedBytes: STRICT_MAX_UNDER_30MB_BYTES,
          });

          const nextOutputUrl = URL.createObjectURL(result.blob);
          setItems((prev) =>
            prev.map((x) => {
              if (x.id !== item.id) return x;
              if (x.outputUrl) URL.revokeObjectURL(x.outputUrl);
              return {
                ...x,
                status: 'done',
                width: result.width ?? x.width,
                height: result.height ?? x.height,
                finalBytes: result.finalBytes,
                method: result.method,
                skipped: result.skipped,
                verified: result.verified,
                outputBlob: result.blob,
                outputUrl: nextOutputUrl,
              };
            })
          );
        } catch (err: any) {
          setItems((prev) =>
            prev.map((x) =>
              x.id === item.id
                ? { ...x, status: 'error', error: err?.message || 'Could not process file.' }
                : x
            )
          );
        }

        completedCount++;
        setProgress((p) => (p ? { ...p, completed: completedCount } : null));
        // Brief yield so UI stays completely smooth during large 4K/6K batches
        await new Promise((r) => setTimeout(r, 15));
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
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

    try {
      const zip = new JSZip();
      const folderName = `SNYMETADATA_Files_${new Date().toISOString().slice(0, 10)}`;
      const folder = zip.folder(folderName);
      const usedNames = new Map<string, number>();

      readyItems.forEach((item) => {
        if (!item.outputBlob) return;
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
        folder?.file(name, item.outputBlob);
      });

      const zipBlob = await zip.generateAsync({
        type: 'blob',
        compression: 'STORE', // STORE preserves speed & zero overhead on already large binary files
      });
      const url = URL.createObjectURL(zipBlob);
      if (!mountedRef.current) {
        URL.revokeObjectURL(url);
        return;
      }
      zipUrlRef.current = url;
      const zipFileName = `${folderName}.zip`;
      setZipInfo({
        url,
        fileName: zipFileName,
        sizeFormatted: formatBytes(zipBlob.size),
        count: readyItems.length,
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
      }
    }
  };

  const doneItems = items.filter((i) => i.status === 'done');
  const pendingOrErrorItems = items.filter((i) => i.status === 'idle' || i.status === 'error');
  const under1MbCount = items.filter((i) => i.originalBytes < MIN_1MB_BYTES).length;
  const totalOriginalBytes = items.reduce((acc, i) => acc + i.originalBytes, 0);
  const totalFinalBytes = items.reduce((acc, i) => acc + (i.finalBytes ?? i.originalBytes), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">File Size Expander</h2>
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
              className="min-h-[42px] sm:min-h-0 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {isProcessing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {pendingOrErrorItems.length === items.length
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
                Download All ZIP ({doneItems.length})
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

      {/* Target File Size Controls */}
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

      {zipError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-xs text-rose-700 shadow-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{zipError}</span>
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
            <Upload
              className={cn(
                'w-6 h-6 sm:w-7 sm:h-7 transition-colors duration-200',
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
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Under 1 MB</p>
              <p className="text-lg sm:text-xl font-extrabold text-amber-600 mt-1 font-mono">{under1MbCount}</p>
            </div>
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
                <span className="text-indigo-600">{formatBytes(totalFinalBytes)}</span>
              </p>
            </div>
          </div>

          {/* File Queue List */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden divide-y divide-slate-100 shadow-xs">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="w-full h-full object-cover"
                      />
                    ) : ['eps', 'ai', 'pdf', 'svg', 'psd', 'psb'].includes(item.ext) ? (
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
                      Boosting...
                    </span>
                  )}
                  {item.status === 'done' && item.outputUrl && (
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
                        {item.skipped ? 'Untouched' : 'Ready'}
                      </span>
                      <a
                        href={item.outputUrl}
                        download={item.file.name}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        Save
                      </a>
                    </>
                  )}
                  {item.status === 'error' && (
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold">
                      Failed
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={isProcessing}
                    title="Remove file"
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
