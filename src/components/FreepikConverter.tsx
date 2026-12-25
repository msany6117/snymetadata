import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { 
  Package, 
  Upload, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  FileCheck, 
  RefreshCw, 
  Sparkles,
  Image as ImageIcon,
  Check,
  Grid,
  Sliders,
  CheckCheck,
  FolderArchive,
  Plus,
  Trash2,
  X,
  Palette,
  ChevronDown,
  CloudUpload
} from './Icons';
import { useDropzone } from 'react-dropzone';
import { 
  convertFileToFreepikPsdPack, 
  detectTransparency, 
  formatBytes,
  loadImage, 
  sanitizeFileName,
  type FreepikPackResult 
} from '../services/freepikService';
import { loadVectorPreview } from '../services/vectorService';
import type { ExportColorMode } from '../utils/srgbProfile';

type BatchPackagingMode = 'single-folder' | 'separate-zips';

interface BatchPackageItem {
  id: string;
  file: File;
  previewUrl: string | null;
  width?: number;
  height?: number;
  isTransparent?: boolean;
  status: 'idle' | 'processing' | 'done' | 'error';
  error?: string;
  pairName?: string;
  assetSizeFormatted?: string;
  jpgSizeFormatted?: string;
  isCompliant?: boolean;
}

interface BatchZipResult {
  zipUrl: string;
  zipFileName: string;
  folderName: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
  zipSizeFormatted: string;
  dpi: number;
  colorModeLabel: string;
  packagingMode: BatchPackagingMode;
}

function formatBatchPairName(index: number, total: number, prefix?: string): string {
  const padLen = total >= 100 ? 3 : 2;
  const num = String(index + 1).padStart(padLen, '0');
  const trimmed = (prefix || '').trim();
  if (!trimmed) return num;
  return `${sanitizeFileName(trimmed)}_${num}`;
}

export interface DetectedDimensionInfo {
  width: number;
  height: number;
  aspect: string;
}

export function getAspectRatioLabel(w: number, h: number): string {
  if (!w || !h) return 'Original Ratio';
  const ratio = w / h;
  if (Math.abs(ratio - 1) < 0.02) return '1:1 Square';
  if (Math.abs(ratio - 16 / 9) < 0.04) return '16:9 Landscape';
  if (Math.abs(ratio - 9 / 16) < 0.04) return '9:16 Portrait';
  if (Math.abs(ratio - 3 / 2) < 0.03) return '3:2 Landscape';
  if (Math.abs(ratio - 2 / 3) < 0.03) return '2:3 Portrait';
  if (Math.abs(ratio - 4 / 3) < 0.03) return '4:3 Standard';
  if (Math.abs(ratio - 3 / 4) < 0.03) return '3:4 Standard';
  if (Math.abs(ratio - 21 / 9) < 0.05) return '21:9 UltraWide';
  return ratio > 1 ? `${ratio.toFixed(2)}:1 Landscape` : `1:${(1 / ratio).toFixed(2)} Portrait`;
}

export default function FreepikConverter() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgError, setImgError] = useState<boolean>(false);
  const [customName, setCustomName] = useState<string>('');

  // Transparency state
  const [isTransparentDetected, setIsTransparentDetected] = useState<boolean>(false);
  const [enableTransparentPsd, setEnableTransparentPsd] = useState<boolean>(true);
  const [previewBgStyle, setPreviewBgStyle] = useState<'checkerboard' | 'solid'>('checkerboard');
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [addEditableBgLayer, setAddEditableBgLayer] = useState<boolean>(true);

  // Auto-detected Dimensions & Resolution state (100% Original Preserved)
  const [detectedDimensions, setDetectedDimensions] = useState<DetectedDimensionInfo | null>(null);
  const [customDpi, setCustomDpi] = useState<number>(300);
  const [dpiMode, setDpiMode] = useState<string>('300');
  const [psdColorMode, setPsdColorMode] = useState<ExportColorMode>('sRGB');

  // Conversion process state
  const [isConverting, setIsConverting] = useState(false);
  const [isParsingPreview, setIsParsingPreview] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [psdResult, setPsdResult] = useState<FreepikPackResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Batch package queue state (activated automatically when 2+ files are uploaded)
  const [batchItems, setBatchItems] = useState<BatchPackageItem[]>([]);
  const [batchPackagingMode, setBatchPackagingMode] = useState<BatchPackagingMode>('single-folder');
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [batchZipResult, setBatchZipResult] = useState<BatchZipResult | null>(null);

  // Track active blob URLs for safe cleanup without leaks
  const previewUrlRef = useRef<string | null>(null);
  const psdZipUrlRef = useRef<string | null>(null);
  const batchZipUrlRef = useRef<string | null>(null);
  const batchPreviewUrlsRef = useRef<Set<string>>(new Set());
  const addMoreInputRef = useRef<HTMLInputElement | null>(null);
  const isMountedRef = useRef(true);
  const inspectSeqRef = useRef(0);
  const convertSeqRef = useRef(0);
  const uploadClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setSafePreviewUrl = (nextUrl: string | null) => {
    const prev = previewUrlRef.current;
    if (prev && prev !== nextUrl && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev);
    }
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (uploadClearTimerRef.current) {
        clearTimeout(uploadClearTimerRef.current);
        uploadClearTimerRef.current = null;
      }
      if (previewUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(previewUrlRef.current);
      if (psdZipUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(psdZipUrlRef.current);
      if (batchZipUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(batchZipUrlRef.current);
      batchPreviewUrlsRef.current.forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
      batchPreviewUrlsRef.current.clear();
    };
  }, []);

  const clearConversionResults = () => {
    if (psdZipUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(psdZipUrlRef.current);
    if (batchZipUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(batchZipUrlRef.current);
    psdZipUrlRef.current = null;
    batchZipUrlRef.current = null;
    setPsdResult(null);
    setBatchZipResult(null);
  };

  const clearBatchQueue = () => {
    inspectSeqRef.current++;
    convertSeqRef.current++;
    batchPreviewUrlsRef.current.forEach((url) => {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    });
    batchPreviewUrlsRef.current.clear();
    setBatchItems([]);
    setBatchProgress(null);
    if (uploadClearTimerRef.current) {
      clearTimeout(uploadClearTimerRef.current);
      uploadClearTimerRef.current = null;
    }
    setUploadProgress(null);
    setIsParsingPreview(false);
    clearConversionResults();
    setSelectedFile(null);
    setSafePreviewUrl(null);
    setDetectedDimensions(null);
    setCustomName('');
    setError(null);
  };

  const applyAlphaUiState = (hasAlpha: boolean) => {
    setIsTransparentDetected(hasAlpha);
    if (hasAlpha) {
      setEnableTransparentPsd(true);
      setPreviewBgStyle('checkerboard');
    } else {
      setEnableTransparentPsd(false);
      setPreviewBgStyle('solid');
    }
  };

  const inspectFileMetadata = async (file: File): Promise<{
    previewUrl: string | null;
    width?: number;
    height?: number;
    isTransparent: boolean;
  }> => {
    try {
      const previewInfo = await loadVectorPreview(file);
      const needsCustom = Boolean(previewInfo.requiresCustomPreview || previewInfo.isPlaceholder);
      return {
        previewUrl: needsCustom ? null : (previewInfo.previewUrl || null),
        width: needsCustom ? undefined : (previewInfo.width || undefined),
        height: needsCustom ? undefined : (previewInfo.height || undefined),
        isTransparent: Boolean(previewInfo.isTransparent),
      };
    } catch {
      const lowerName = file.name.toLowerCase();
      if (file.type && file.type.startsWith('image/') && !lowerName.endsWith('.ai') && !lowerName.endsWith('.eps')) {
        let tempUrl: string | null = null;
        try {
          tempUrl = URL.createObjectURL(file);
          const img = await loadImage(tempUrl);
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          return {
            previewUrl: tempUrl,
            width: w || undefined,
            height: h || undefined,
            isTransparent: detectTransparency(img),
          };
        } catch {
          if (tempUrl) URL.revokeObjectURL(tempUrl);
          return { previewUrl: null, isTransparent: false };
        }
      }
      return { previewUrl: null, isTransparent: false };
    }
  };

  const loadFilesIntoStudio = async (incomingFiles: File[], appendToBatch = false) => {
    if (!incomingFiles || incomingFiles.length === 0) return;

    const myInspectSeq = ++inspectSeqRef.current;
    const targetFiles = incomingFiles;
    const isNowBatch = appendToBatch
      ? (batchItems.length + targetFiles.length > 1 || (selectedFile !== null && targetFiles.length >= 1))
      : targetFiles.length > 1;

    if (uploadClearTimerRef.current) {
      clearTimeout(uploadClearTimerRef.current);
      uploadClearTimerRef.current = null;
    }
    setUploadProgress({ loaded: 0, total: targetFiles.length });

    // Preserve exact original single-file UX whenever total files === 1
    if (!isNowBatch && targetFiles.length === 1) {
      const file = targetFiles[0];
      batchPreviewUrlsRef.current.forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
      batchPreviewUrlsRef.current.clear();
      setBatchItems([]);

      setSelectedFile(file);
      setCustomName(file.name.replace(/\.[^/.]+$/, ''));
      clearConversionResults();
      setError(null);
      setImgError(false);

      setIsParsingPreview(true);
      try {
        const info = await inspectFileMetadata(file);
        if (!isMountedRef.current || inspectSeqRef.current !== myInspectSeq) {
          if (info.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(info.previewUrl);
          return;
        }
        setSafePreviewUrl(info.previewUrl);
        applyAlphaUiState(info.isTransparent);
        if (info.width && info.height) {
          setDetectedDimensions({
            width: info.width,
            height: info.height,
            aspect: getAspectRatioLabel(info.width, info.height)
          });
        } else {
          setDetectedDimensions(null);
        }
      } catch (err: any) {
        if (isMountedRef.current && inspectSeqRef.current === myInspectSeq) {
          setError(err?.message || 'Failed to read file metadata.');
        }
      } finally {
        if (isMountedRef.current && inspectSeqRef.current === myInspectSeq) {
          setIsParsingPreview(false);
          setUploadProgress({ loaded: 1, total: 1 });
          uploadClearTimerRef.current = setTimeout(() => {
            if (isMountedRef.current && inspectSeqRef.current === myInspectSeq) {
              setUploadProgress(null);
            }
          }, 260);
        }
      }
      return;
    }

    // Multi-file Batch Mode
    setError(null);
    setImgError(false);
    clearConversionResults();

    const existingItems: BatchPackageItem[] = appendToBatch
      ? batchItems.length > 0
        ? batchItems
        : selectedFile
          ? [{
              id: `${Date.now()}_0`,
              file: selectedFile,
              previewUrl: previewUrl,
              width: detectedDimensions?.width,
              height: detectedDimensions?.height,
              isTransparent: isTransparentDetected,
              status: 'idle',
            }]
          : []
      : [];

    if (!appendToBatch) {
      batchPreviewUrlsRef.current.forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
      batchPreviewUrlsRef.current.clear();
      // Clear single-file name so automatic sequential numbering (01, 02, 03...) applies by default
      setCustomName('');
    } else {
      if (selectedFile && previewUrl && previewUrl.startsWith('blob:')) {
        batchPreviewUrlsRef.current.add(previewUrl);
        if (previewUrlRef.current === previewUrl) {
          previewUrlRef.current = null;
        }
      }
      if (existingItems.length === 1 && customName === existingItems[0].file.name.replace(/\.[^/.]+$/, '')) {
        setCustomName('');
      }
    }

    setSelectedFile(null);
    setSafePreviewUrl(null);

    const newBatchEntries: BatchPackageItem[] = targetFiles.map((file, idx) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${idx}`,
      file,
      previewUrl: null,
      status: 'idle',
    }));

    const combined = [...existingItems, ...newBatchEntries];
    setBatchItems(combined);
    setIsParsingPreview(true);

    try {
      let appliedFirstAlpha = existingItems.length > 0;
      let loadedCount = 0;
      for (const item of newBatchEntries) {
        if (!isMountedRef.current || inspectSeqRef.current !== myInspectSeq) return;
        const info = await inspectFileMetadata(item.file);
        if (!isMountedRef.current || inspectSeqRef.current !== myInspectSeq) {
          if (info.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(info.previewUrl);
          return;
        }
        if (info.previewUrl && info.previewUrl.startsWith('blob:')) {
          batchPreviewUrlsRef.current.add(info.previewUrl);
        }
        if (!appliedFirstAlpha) {
          appliedFirstAlpha = true;
          applyAlphaUiState(info.isTransparent);
          if (info.width && info.height) {
            setDetectedDimensions({
              width: info.width,
              height: info.height,
              aspect: getAspectRatioLabel(info.width, info.height)
            });
          }
        }
        setBatchItems((prev) =>
          prev.map((row) =>
            row.id === item.id
              ? {
                  ...row,
                  previewUrl: info.previewUrl,
                  width: info.width,
                  height: info.height,
                  isTransparent: info.isTransparent,
                }
              : row
          )
        );
        loadedCount++;
        setUploadProgress({ loaded: loadedCount, total: newBatchEntries.length });
      }
    } catch (err: any) {
      if (isMountedRef.current && inspectSeqRef.current === myInspectSeq) {
        setError(err?.message || 'Failed to inspect batch files.');
      }
    } finally {
      if (isMountedRef.current && inspectSeqRef.current === myInspectSeq) {
        setIsParsingPreview(false);
        setUploadProgress({ loaded: newBatchEntries.length, total: newBatchEntries.length });
        uploadClearTimerRef.current = setTimeout(() => {
          if (isMountedRef.current && inspectSeqRef.current === myInspectSeq) {
            setUploadProgress(null);
          }
        }, 260);
      }
    }
  };

  const onDrop = async (acceptedFiles: File[]) => {
    try {
      await loadFilesIntoStudio(acceptedFiles, false);
    } catch (err: any) {
      if (isMountedRef.current) {
        setError(err?.message || 'Failed to read dropped files.');
      }
    }
  };

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.svg'],
      'application/postscript': ['.eps', '.ai'],
      'application/illustrator': ['.ai'],
      'application/pdf': ['.ai']
    } as any,
    multiple: true
  } as any);

  const removeBatchItem = (id: string) => {
    const target = batchItems.find((i) => i.id === id);
    if (target?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(target.previewUrl);
      batchPreviewUrlsRef.current.delete(target.previewUrl);
    }
    const next = batchItems.filter((i) => i.id !== id);
    if (next.length === 0) {
      setBatchItems([]);
      setDetectedDimensions(null);
    } else if (next.length === 1) {
      const remaining = next[0];
      if (remaining.previewUrl) {
        batchPreviewUrlsRef.current.delete(remaining.previewUrl);
      }
      setBatchItems([]);
      setSelectedFile(remaining.file);
      setCustomName(remaining.file.name.replace(/\.[^/.]+$/, ''));
      setSafePreviewUrl(remaining.previewUrl);
      setImgError(false);
      applyAlphaUiState(Boolean(remaining.isTransparent));
      if (remaining.width && remaining.height) {
        setDetectedDimensions({
          width: remaining.width,
          height: remaining.height,
          aspect: getAspectRatioLabel(remaining.width, remaining.height)
        });
      } else {
        setDetectedDimensions(null);
      }
    } else {
      setBatchItems(next);
    }
    clearConversionResults();
  };

  const handleConvert = async () => {
    const isBatchMode = batchItems.length > 1;
    if (!isBatchMode && !selectedFile && !previewUrl) return;
    if (isBatchMode && batchItems.length === 0) return;

    const myConvertSeq = ++convertSeqRef.current;
    const safeDpi = Math.max(72, Math.min(1200, Math.round(Number(customDpi) || 300)));

    setIsConverting(true);
    setError(null);

    try {
      if (isBatchMode) {
        clearConversionResults();
        const total = batchItems.length;
        const baseFolderName = 'Freepik_PSD_Pack';
        const folderName =
          batchPackagingMode === 'separate-zips' ? `${baseFolderName}_Pair_Zips` : baseFolderName;
        const masterZip = new JSZip();
        const folder = masterZip.folder(folderName)!;

        setBatchItems((prev) => prev.map((it) => ({ ...it, status: 'idle', error: undefined })));

        let successCount = 0;
        let failedCount = 0;

        for (let i = 0; i < total; i++) {
          if (!isMountedRef.current || convertSeqRef.current !== myConvertSeq) return;
          const item = batchItems[i];
          const pairName = formatBatchPairName(i, total, customName);

          setBatchProgress({
            current: i + 1,
            total,
            label:
              batchPackagingMode === 'separate-zips'
                ? `${pairName}.zip (${pairName}.psd + ${pairName}.jpg)`
                : `${pairName}.psd + ${pairName}.jpg (${item.file.name})`
          });
          setBatchItems((prev) =>
            prev.map((row) => (row.id === item.id ? { ...row, status: 'processing', pairName } : row))
          );

          try {
            const pResult = await convertFileToFreepikPsdPack(item.file, pairName, {
              baseName: pairName,
              targetWidth: item.width,
              targetHeight: item.height,
              dpi: safeDpi,
              colorMode: psdColorMode,
              transparentPsd: enableTransparentPsd,
              previewBgStyle,
              backgroundColor: bgColor,
              addEditableBackgroundLayer: addEditableBgLayer,
              returnRawFiles: true,
            });
            if (!isMountedRef.current || convertSeqRef.current !== myConvertSeq) return;
            if (pResult.psdBlob && pResult.jpgBlob) {
              if (batchPackagingMode === 'separate-zips') {
                const pairZip = new JSZip();
                pairZip.file(`${pairName}.psd`, pResult.psdBlob);
                pairZip.file(`${pairName}.jpg`, pResult.jpgBlob);
                const pairZipBlob = await pairZip.generateAsync({
                  type: 'blob',
                  compression: 'DEFLATE',
                  compressionOptions: { level: 3 }
                });
                folder.file(`${pairName}.zip`, pairZipBlob);
              } else {
                folder.file(`${pairName}.psd`, pResult.psdBlob);
                folder.file(`${pairName}.jpg`, pResult.jpgBlob);
              }
            }
            successCount++;
            setBatchItems((prev) =>
              prev.map((row) =>
                row.id === item.id
                  ? {
                      ...row,
                      status: 'done',
                      pairName,
                      assetSizeFormatted: pResult.psdSizeFormatted,
                      jpgSizeFormatted: pResult.jpgSizeFormatted,
                      isCompliant: pResult.isCompliant,
                    }
                  : row
              )
            );
          } catch (itemErr: any) {
            if (!isMountedRef.current || convertSeqRef.current !== myConvertSeq) return;
            failedCount++;
            setBatchItems((prev) =>
              prev.map((row) =>
                row.id === item.id
                  ? { ...row, status: 'error', pairName, error: itemErr?.message || 'Conversion failed' }
                  : row
              )
            );
          }

          // Brief yield so browser UI stays smooth during heavy batch canvas/PSD encoding
          await new Promise((r) => setTimeout(r, 20));
        }

        if (!isMountedRef.current || convertSeqRef.current !== myConvertSeq) return;
        if (successCount === 0) {
          throw new Error('All files failed to package. Please check the file formats and try again.');
        }

        setBatchProgress({
          current: total,
          total,
          label:
            batchPackagingMode === 'separate-zips'
              ? `Bundling ${successCount} separate pair ZIPs into ${folderName}.zip...`
              : `Archiving ${successCount} pairs into ${folderName}/...`
        });
        const masterZipBlob = await masterZip.generateAsync({
          type: 'blob',
          compression: batchPackagingMode === 'separate-zips' ? 'STORE' : 'DEFLATE',
          ...(batchPackagingMode === 'separate-zips' ? {} : { compressionOptions: { level: 3 } })
        });
        const masterZipUrl = URL.createObjectURL(masterZipBlob);
        if (!isMountedRef.current || convertSeqRef.current !== myConvertSeq) {
          URL.revokeObjectURL(masterZipUrl);
          return;
        }
        batchZipUrlRef.current = masterZipUrl;

        setBatchZipResult({
          zipUrl: masterZipUrl,
          zipFileName: `${folderName}.zip`,
          folderName,
          totalCount: total,
          successCount,
          failedCount,
          zipSizeFormatted: formatBytes(masterZipBlob.size),
          dpi: safeDpi,
          colorModeLabel: psdColorMode === 'sRGB' ? 'sRGB IEC61966-2.1' : 'RGB (Standard)',
          packagingMode: batchPackagingMode,
        });
      } else {
        const activeFile = batchItems.length === 1 ? batchItems[0].file : selectedFile;
        const source = activeFile || previewUrl;
        if (!source) {
          throw new Error('No source image available to convert.');
        }
        const baseTitle = customName || 'freepik_asset';

        // Convert to Freepik PSD Pack (2MB - 200MB) with 100% original dimensions
        const pResult = await convertFileToFreepikPsdPack(source, baseTitle, {
          baseName: baseTitle,
          targetWidth: detectedDimensions?.width,
          targetHeight: detectedDimensions?.height,
          dpi: safeDpi,
          colorMode: psdColorMode,
          transparentPsd: enableTransparentPsd,
          previewBgStyle: previewBgStyle,
          backgroundColor: bgColor,
          addEditableBackgroundLayer: addEditableBgLayer
        });
        if (!isMountedRef.current || convertSeqRef.current !== myConvertSeq) {
          if (pResult.zipUrl?.startsWith('blob:')) URL.revokeObjectURL(pResult.zipUrl);
          return;
        }
        clearConversionResults();
        psdZipUrlRef.current = pResult.zipUrl;
        setPsdResult(pResult);
      }
    } catch (err: any) {
      if (isMountedRef.current && convertSeqRef.current === myConvertSeq) {
        console.error('Freepik conversion error:', err);
        setError(err?.message || 'Failed to convert file into PSD ZIP pack.');
      }
    } finally {
      if (isMountedRef.current && convertSeqRef.current === myConvertSeq) {
        setIsConverting(false);
        setBatchProgress(null);
      }
    }
  };

  const handleDownload = () => {
    if (batchZipResult) {
      const a = document.createElement('a');
      a.href = batchZipResult.zipUrl;
      a.download = batchZipResult.zipFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    if (!psdResult) return;
    const a = document.createElement('a');
    a.href = psdResult.zipUrl;
    a.download = psdResult.zipFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const isBatchMode = batchItems.length > 1;

  return (
    <div className="max-w-5xl mx-auto space-y-5 sm:space-y-8 pb-6 sm:pb-12">
      {/* Header Banner */}
      <header className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-indigo-100/60 via-sky-100/35 to-transparent rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-indigo-600" />
            </div>
            <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900">
              PSD File Maker
            </h2>
          </div>

          <span className="text-[11px] font-bold px-3 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
            2MB – 200MB PSD + JPG
          </span>
        </div>
      </header>

      {/* Main Studio Flow */}
      <div className="space-y-6 sm:space-y-8">
        {/* Upload Section */}
        <div className="space-y-4 sm:space-y-6">
          {/* Hidden input for adding more files into batch without replacing existing ones */}
          <input
            ref={addMoreInputRef}
            type="file"
            multiple
            accept="image/*,.eps,.ai"
            className="sr-only"
            onChange={(e) => {
              const files: File[] = e.target.files ? (Array.from(e.target.files) as File[]) : [];
              if (files.length > 0) {
                loadFilesIntoStudio(files, true);
              }
              e.target.value = '';
            }}
          />

          {/* Dropzone */}
          <div 
            {...getRootProps()}
            className="bg-white rounded-3xl border-2 border-dashed border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/20 p-4 sm:p-8 text-center transition-all cursor-pointer shadow-xs group relative overflow-hidden"
          >
            <input {...getInputProps()} />
            
            {isParsingPreview && !isBatchMode ? (
              <div className="py-12 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto border border-indigo-100">
                  <RefreshCw className="w-5 h-5 animate-spin" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {uploadProgress
                      ? `Reading ${uploadProgress.loaded} / ${uploadProgress.total} ${uploadProgress.total === 1 ? 'file' : 'files'}...`
                      : 'Preparing Preview...'}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto truncate">
                    {selectedFile?.name}
                  </p>
                </div>
                {uploadProgress && (
                  <div className="w-full max-w-xs mx-auto space-y-1.5">
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-200 ease-out"
                        style={{ width: `${Math.round((uploadProgress.loaded / Math.max(1, uploadProgress.total)) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[11px] font-mono font-semibold text-indigo-600">
                      {Math.round((uploadProgress.loaded / Math.max(1, uploadProgress.total)) * 100)}%
                    </p>
                  </div>
                )}
              </div>
            ) : isBatchMode ? (
              <div className="space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-indigo-50 text-indigo-600">
                      <FolderArchive className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {batchItems.length} Files Ready for 1-Click Batch Packaging
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {batchPackagingMode === 'separate-zips'
                          ? 'Each PSD + JPG pair is zipped separately (01.zip, 02.zip...) and bundled into one master ZIP'
                          : 'Each PSD + JPG preview pair gets an automatic numbered name inside one folder'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isConverting}
                      onClick={() => addMoreInputRef.current?.click()}
                      className="min-h-[40px] sm:min-h-0 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 text-indigo-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add More
                    </button>
                    <button
                      type="button"
                      disabled={isConverting}
                      onClick={clearBatchQueue}
                      className="min-h-[40px] sm:min-h-0 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear All
                    </button>
                  </div>
                </div>

                {uploadProgress && (
                  <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2 transition-all">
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
                    <div className="w-full bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-200 ease-out"
                        style={{ width: `${Math.round((uploadProgress.loaded / Math.max(1, uploadProgress.total)) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-1">
                  {batchItems.map((item, idx) => {
                    const previewPairName = item.pairName || formatBatchPairName(idx, batchItems.length, customName);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 relative group/item"
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
                          {item.previewUrl ? (
                            <img src={item.previewUrl} alt={item.file.name} className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-indigo-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 shrink-0">
                              #{previewPairName}
                            </span>
                            <p className="text-xs font-bold text-slate-800 truncate">{item.file.name}</p>
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono truncate mt-0.5">
                            {batchPackagingMode === 'separate-zips'
                              ? `→ ${previewPairName}.zip (${previewPairName}.psd + ${previewPairName}.jpg)`
                              : `→ ${previewPairName}.psd & ${previewPairName}.jpg`}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {item.width && item.height && (
                              <span className="text-[9px] text-slate-400 font-mono">
                                {item.width}×{item.height}
                              </span>
                            )}
                            {item.status === 'processing' && (
                              <span className="text-[9px] font-bold text-indigo-600 flex items-center gap-1">
                                <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                                Packaging...
                              </span>
                            )}
                            {item.status === 'done' && (
                              <span className="text-[9px] font-bold text-emerald-700">
                                ✓ {item.assetSizeFormatted}
                              </span>
                            )}
                            {item.status === 'error' && (
                              <span className="text-[9px] font-bold text-rose-600 truncate" title={item.error}>
                                Failed
                              </span>
                            )}
                          </div>
                        </div>
                        {!isConverting && (
                          <button
                            type="button"
                            onClick={() => removeBatchItem(item.id)}
                            className="p-2 sm:p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                            title="Remove file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : selectedFile || previewUrl ? (
              <div className="space-y-4">
                <div className="w-full flex justify-center">
                  <div
                    className={`relative inline-flex items-center justify-center rounded-2xl overflow-hidden border border-slate-200 shadow-md max-w-full ${
                      isTransparentDetected
                        ? 'bg-[linear-gradient(45deg,#f1f5f9_25%,transparent_25%),linear-gradient(-45deg,#f1f5f9_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f1f5f9_75%),linear-gradient(-45deg,transparent_75%,#f1f5f9_75%)] bg-[size:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] bg-white'
                        : 'bg-slate-100'
                    }`}
                  >
                    {previewUrl && !imgError ? (
                      <img
                        src={previewUrl}
                        alt={selectedFile?.name ? `Preview of ${selectedFile.name}` : customName ? `Preview of ${customName}` : 'Uploaded artwork preview for PSD packaging'}
                        className={`block max-w-full max-h-[540px] w-auto h-auto object-contain ${
                          detectedDimensions && detectedDimensions.width < 420 && detectedDimensions.height < 420
                            ? detectedDimensions.width >= detectedDimensions.height
                              ? 'min-w-[200px] sm:min-w-[440px]'
                              : 'min-h-[240px] sm:min-h-[380px]'
                            : ''
                        }`}
                        onError={() => {
                          console.warn('Image load error on previewUrl');
                          setImgError(true);
                        }}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center px-6 sm:px-12 py-10 sm:py-14 text-center min-w-0 w-full sm:min-w-[320px] max-w-md bg-white">
                        <ImageIcon className="w-14 h-14 text-indigo-500 mb-3" />
                        <p className="text-sm font-bold text-slate-800 break-all">{selectedFile?.name || customName}</p>
                        <span className="text-xs text-indigo-600 font-semibold mt-1">
                          Graphic Asset Ready for PSD Packaging
                        </span>
                      </div>
                    )}

                    {isTransparentDetected && previewUrl && !imgError && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-xs text-[10px] font-bold text-white flex items-center gap-1.5 shadow-xs">
                        <Grid className="w-3.5 h-3.5 text-indigo-400" />
                        Transparent Background
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-800 break-all sm:break-normal">{selectedFile?.name || customName || 'Selected Graphic'}</p>
                  {detectedDimensions && (
                    <p className="text-[11px] font-mono font-semibold text-slate-500 mt-0.5">
                      {detectedDimensions.width} × {detectedDimensions.height} px • {detectedDimensions.aspect}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-1.5">
                    <p className="text-[11px] text-indigo-600 font-semibold">Click or drag files to replace</p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addMoreInputRef.current?.click();
                      }}
                      className="min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      Add More for Batch
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform bg-indigo-50 text-indigo-600">
                  <CloudUpload className="w-7 h-7 sm:w-8 sm:h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Upload Image Files
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Drag &amp; drop PNG, JPG, SVG, or WebP files (2MB–200MB).
                </p>
                <span className="inline-block mt-4 px-4 py-2 text-xs font-bold rounded-xl transition-colors bg-indigo-50 text-indigo-700 hover:bg-indigo-100">
                  Browse Files
                </span>
              </div>
            )}
          </div>

        </div>

      {/* Export Settings Panel - Located directly under upload section */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 md:p-8 shadow-xs space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            Export PSD Settings
          </h3>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            2MB – 200MB Limit
          </span>
        </div>

        {/* 2-Column Settings Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Left Column: File Name, DPI, Color Mode */}
          <div className="space-y-5">
            {/* Base File Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                {isBatchMode ? 'Batch Name Prefix (PSD & JPG)' : 'Asset Name (PSD & JPG)'}
              </label>
              <input 
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={isBatchMode ? 'Optional prefix (leave blank for 01, 02, 03...)' : 'e.g. isometric_vector_elements'}
                className="w-full min-h-[42px] sm:min-h-0 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Resolution (DPI / PPI) Dropdown Selection */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  Resolution (DPI / PPI)
                </label>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                  {customDpi} DPI
                </span>
              </div>

              <div className="relative">
                <select
                  value={dpiMode}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDpiMode(val);
                    if (val !== 'custom') {
                      setCustomDpi(parseInt(val, 10));
                    }
                  }}
                  className="w-full min-h-[42px] sm:min-h-0 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer appearance-none pr-8"
                >
                  <option value="300">300 DPI — High-Res Print / Standard</option>
                  <option value="150">150 DPI — Medium / Digital Display</option>
                  <option value="72">72 DPI — Web & Screen Resolution</option>
                  <option value="600">600 DPI — Ultra High-Res Print</option>
                  <option value="custom">Custom DPI...</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500">
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </div>

              {dpiMode === 'custom' && (
                <div className="flex flex-wrap items-center gap-2 pt-1 animate-in fade-in">
                  <span className="text-[10px] text-slate-500 font-medium">Custom DPI:</span>
                  <input
                    type="number"
                    min={72}
                    max={1200}
                    step={1}
                    value={customDpi}
                    onChange={(e) => setCustomDpi(Math.max(72, Math.min(1200, parseInt(e.target.value) || 300)))}
                    className="w-24 min-h-[38px] sm:min-h-0 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400">(72 – 1200)</span>
                </div>
              )}
            </div>

            {/* Color Mode Selection (sRGB for PSD file) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-indigo-600" />
                  Color Mode
                </label>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border font-mono bg-indigo-50 text-indigo-700 border-indigo-200">
                  {psdColorMode === 'sRGB' ? 'sRGB (PSD File)' : 'RGB'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPsdColorMode('sRGB')}
                  className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    psdColorMode === 'sRGB'
                      ? 'bg-indigo-50 border-indigo-400 text-indigo-950 ring-1 ring-indigo-200'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold leading-tight">sRGB (PSD File)</p>
                    <p className="text-[9px] text-slate-500 truncate">sRGB IEC61966-2.1</p>
                  </div>
                  {psdColorMode === 'sRGB' && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={() => setPsdColorMode('RGB')}
                  className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    psdColorMode === 'RGB'
                      ? 'bg-indigo-50 border-indigo-400 text-indigo-950 ring-1 ring-indigo-200'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold leading-tight">RGB</p>
                    <p className="text-[9px] text-slate-500 truncate">Standard RGB</p>
                  </div>
                  {psdColorMode === 'RGB' && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: PSD Options & Batch Output Structure */}
          <div className="space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                    <Grid className="w-3.5 h-3.5 text-indigo-600" />
                    Transparent PSD Canvas
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {isTransparentDetected ? 'Transparent PNG detected' : 'Alpha channel transparency'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={enableTransparentPsd}
                    onChange={(e) => setEnableTransparentPsd(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {/* Preview JPG Background Style */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Preview JPG Background
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewBgStyle('checkerboard')}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      previewBgStyle === 'checkerboard'
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-900 ring-1 ring-indigo-200'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="w-6 h-6 rounded-md border border-slate-300 shrink-0 bg-[linear-gradient(45deg,#cbd5e1_25%,transparent_25%),linear-gradient(-45deg,#cbd5e1_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#cbd5e1_75%),linear-gradient(-45deg,transparent_75%,#cbd5e1_75%)] bg-[size:8px_8px] bg-[position:0_0,0_4px,4px_-4px,-4px_0px] bg-white" />
                    <div>
                      <p className="text-[11px] font-bold leading-tight">Checkerboard</p>
                      <p className="text-[9px] text-slate-400">Shows transparency</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewBgStyle('solid')}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      previewBgStyle === 'solid'
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-900 ring-1 ring-indigo-200'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="w-6 h-6 rounded-md border border-slate-300 shrink-0 bg-white" />
                    <div>
                      <p className="text-[11px] font-bold leading-tight">Solid Background</p>
                      <p className="text-[9px] text-slate-400">Opaque preview</p>
                    </div>
                  </button>
                </div>
              </div>

              {previewBgStyle === 'solid' && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] text-slate-500 font-semibold block">Solid Color:</span>
                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                    {[
                      { name: 'White', hex: '#ffffff' },
                      { name: 'Dark', hex: '#0f172a' },
                      { name: 'Warm Cream', hex: '#fdfbf7' },
                      { name: 'Light Gray', hex: '#f1f5f9' }
                    ].map((col) => (
                      <button
                        key={col.hex}
                        type="button"
                        onClick={() => setBgColor(col.hex)}
                        className={`sm:flex-1 min-h-[40px] sm:min-h-0 py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          bgColor === col.hex 
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-900 ring-1 ring-indigo-200' 
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0" style={{ backgroundColor: col.hex }} />
                        <span>{col.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-slate-600 font-medium">Include toggleable background layer in PSD</span>
                <input 
                  type="checkbox"
                  checked={addEditableBgLayer}
                  onChange={(e) => setAddEditableBgLayer(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                />
              </div>
            </div>

            {/* Batch Output Packaging Mode Selector (shown only in batch mode) */}
            {isBatchMode && (
              <div className="space-y-1.5 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Batch Output Structure
                  </span>
                  <span className="text-[10px] font-bold text-indigo-700 font-mono">
                    {batchItems.length} Pairs
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isConverting}
                    onClick={() => setBatchPackagingMode('single-folder')}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 disabled:opacity-50 ${
                      batchPackagingMode === 'single-folder'
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-950 ring-1 ring-indigo-200'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <FolderArchive className={`w-4 h-4 shrink-0 ${batchPackagingMode === 'single-folder' ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold leading-tight">All Pairs in 1 Folder</p>
                      <p className="text-[9px] text-slate-500 truncate">01.psd + 01.jpg ... in 1 ZIP</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isConverting}
                    onClick={() => setBatchPackagingMode('separate-zips')}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 disabled:opacity-50 ${
                      batchPackagingMode === 'separate-zips'
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-950 ring-1 ring-indigo-200'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Package className={`w-4 h-4 shrink-0 ${batchPackagingMode === 'separate-zips' ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold leading-tight">Separate ZIP per Pair</p>
                      <p className="text-[9px] text-slate-500 truncate">01.zip, 02.zip ... in 1 ZIP</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Compact Output Spec Readout (shown only when a single file is loaded) */}
            {!isBatchMode && detectedDimensions && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px]">
                <span className="font-mono font-bold text-slate-800">
                  {detectedDimensions.width} × {detectedDimensions.height} px
                </span>
                <span className="text-slate-500 font-medium">
                  {detectedDimensions.aspect} • {customDpi} DPI •{' '}
                  {psdColorMode === 'sRGB' ? 'sRGB (PSD)' : 'RGB'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Convert Trigger Button & Error Banner */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          {batchProgress && (
            <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-indigo-950 truncate">
                  Packaging {batchProgress.current} of {batchProgress.total}: {batchProgress.label}
                </span>
                <span className="font-mono font-bold text-indigo-700 shrink-0 ml-2">
                  {Math.round((batchProgress.current / Math.max(1, batchProgress.total)) * 100)}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-indigo-200/60 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${(batchProgress.current / Math.max(1, batchProgress.total)) * 100}%` }}
                />
              </div>
            </div>
          )}

          <button
            onClick={handleConvert}
            disabled={(!isBatchMode && !selectedFile && !previewUrl) || (isBatchMode && batchItems.length === 0) || isConverting}
            className="w-full min-h-[48px] py-3.5 px-4 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20"
          >
            {isConverting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                {isBatchMode
                  ? batchPackagingMode === 'separate-zips'
                    ? `Generating Separate Pair ZIPs (${batchProgress?.current || 1}/${batchItems.length})...`
                    : `Generating Batch Folder (${batchProgress?.current || 1}/${batchItems.length})...`
                  : 'Generating 2MB–200MB Layered PSD Pack...'}
              </>
            ) : (
              <>
                {isBatchMode ? <FolderArchive className="w-4 h-4 shrink-0" /> : <Package className="w-4 h-4 shrink-0" />}
                <span>
                  {isBatchMode
                    ? batchPackagingMode === 'separate-zips'
                      ? `Zip Each ${batchItems.length} PSD & Preview Separately into 1 Master ZIP`
                      : `Generate All ${batchItems.length} PSD & Previews in 1 Folder (ZIP)`
                    : 'Generate PSD Pack (ZIP)'}
                </span>
              </>
            )}
          </button>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Batch Results Box */}
      {batchZipResult && (
        <div className="bg-emerald-50/60 border border-emerald-200 rounded-3xl p-4 sm:p-6 shadow-xs space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {batchZipResult.packagingMode === 'separate-zips'
                ? `All ${batchZipResult.successCount} Separate Pair ZIPs Ready! (PSD + JPG Pairs)`
                : `Batch Folder Ready! (${batchZipResult.successCount} PSD + JPG Pairs)`}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white text-indigo-700 border border-emerald-200 font-mono">
                {batchZipResult.colorModeLabel}
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 font-mono">
                <FolderArchive className="w-3 h-3 text-emerald-600" />
                {batchZipResult.folderName}/ • {batchZipResult.zipSizeFormatted}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-100 p-3.5 sm:p-4 space-y-2 max-h-64 overflow-y-auto text-xs">
            {batchItems.filter((it) => it.status === 'done').map((it) => (
              <div key={it.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-b-0">
                {batchZipResult.packagingMode === 'separate-zips' ? (
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="font-mono font-bold text-slate-800 break-all">
                      {batchZipResult.folderName}/{it.pairName}.zip
                    </span>
                    <span className="text-[11px] font-mono text-indigo-700">
                      ({it.pairName}.psd + {it.pairName}.jpg)
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="font-mono font-bold text-slate-800 break-all">
                      {batchZipResult.folderName}/{it.pairName}.psd
                    </span>
                    <span className="text-slate-400">+</span>
                    <span className="font-mono font-semibold text-indigo-700">
                      {it.pairName}.jpg
                    </span>
                  </div>
                )}
                <div className="text-right font-mono text-[11px] text-slate-600 shrink-0">
                  {it.assetSizeFormatted} + {it.jpgSizeFormatted}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={handleDownload}
            className="w-full min-h-[46px] py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {batchZipResult.packagingMode === 'separate-zips'
                ? `Download All Separate Pair ZIPs (${batchZipResult.zipFileName})`
                : `Download All in One Folder (${batchZipResult.zipFileName})`}
            </span>
          </button>
        </div>
      )}

      {/* Results Box */}
      {!batchZipResult && psdResult && (
        <div className="bg-emerald-50/60 border border-emerald-200 rounded-3xl p-4 sm:p-6 shadow-xs space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              PSD Pack Ready!
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              <CheckCheck className="w-3 h-3 text-emerald-600" />
              Compliant (2MB – 200MB)
            </span>
          </div>

          {/* Package File Details */}
          <div className="bg-white rounded-2xl border border-emerald-100 p-3.5 sm:p-4 space-y-2.5 text-xs">
            {/* Main Asset File */}
            <div className="flex items-start sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <FileCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5 sm:mt-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-slate-800 break-all block">
                    {`${customName || 'asset'}.psd`}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {`${psdResult.isTransparent ? 'Transparent Canvas' : 'Layered'} • ${psdResult.dpi} PPI • ${psdResult.colorModeLabel}`}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono font-bold text-slate-800">
                  {psdResult.psdSizeFormatted}
                </span>
                <span className="text-[9px] text-emerald-600 font-bold block">
                  ✓ 2MB–200MB
                </span>
              </div>
            </div>

            {/* JPG File */}
            <div className="flex items-start sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-slate-800 break-all block">
                    {`${customName || 'asset'}.jpg`}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    Matching Preview Image • {psdResult.dpi} PPI • {psdResult.colorModeLabel}
                  </span>
                </div>
              </div>
              <span className="font-mono text-slate-500 shrink-0">
                {psdResult.jpgSizeFormatted}
              </span>
            </div>

            {/* Metadata Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-slate-600">
              <div className="bg-slate-50 p-2 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Dimensions</span>
                <span className="font-mono font-bold text-slate-800">
                  {psdResult.dimensions.width} × {psdResult.dimensions.height} px
                </span>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Resolution</span>
                <span className="font-mono font-bold text-indigo-600">
                  {psdResult.dpi} PPI / DPI
                </span>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Color Mode</span>
                <span className="font-mono font-bold text-slate-800">
                  {psdResult.colorModeLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Download Action */}
          <button
            onClick={handleDownload}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download PSD ZIP Pack
          </button>
        </div>
      )}
      </div>
    </div>
  );
}
