import React, { useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { 
  Upload, 
  Settings, 
  Image as ImageIcon, 
  Plus, 
  Download, 
  RefreshCw, 
  Trash2, 
  AlertCircle,
  Copy,
  Search,
  Check,
  Video as VideoIcon,
  Key,
  Shield,
  RotateCcw,
  Sparkles,
  Layers,
  Sliders,
  Cpu,
  Eye,
  EyeOff,
  Globe,
  HardDrive,
  Menu,
  X,
  Home,
  Tag,
  SunHorizon,
  WhatsappLogo,
  YoutubeLogo,
  CloudUpload
} from './components/Icons';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import { cn, compressToDataUrl } from './lib/utils';
import { generateMetadata as generateMetadataService, getHealthyApiKeys, isApiKeyHealthy } from './services/aiService';
import { loadVectorPreview } from './services/vectorService';
import { loadPsdPreview } from './services/freepikService';
import type { GenerationSettings, ImageMetadata, AssetType } from './types';

import { saveUserProfile, getApiUrl, ensureGuestSession, verifyAuthSession, setAuthToken, logoutSession } from './services/dbService';
import AuthScreen from './components/AuthScreen';
import AdminPanel from './components/AdminPanel';
import FreepikConverter from './components/FreepikConverter';
import BgStudio from './components/BgStudio';
import HazeglowStudio from './components/HazeglowStudio';
import FileSizeStudio from './components/FileSizeStudio';
import HomePage from './components/HomePage';
import AboutPage from './components/AboutPage';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [images, setImages] = useState<ImageMetadata[]>([]);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'about' | 'metadata' | 'studio' | 'techbg' | 'hazeglow' | 'filesize' | 'settings' | 'admin'>(() => {
    if (typeof window !== 'undefined' && window.location.hash.includes('c=')) {
      return 'hazeglow';
    }
    return 'home';
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [studioMounted, setStudioMounted] = useState(false);
  const [techBgMounted, setTechBgMounted] = useState(false);
  const [hazeglowMounted, setHazeglowMounted] = useState(() =>
    typeof window !== 'undefined' && window.location.hash.includes('c=')
  );
  const [fileSizeMounted, setFileSizeMounted] = useState(false);
  const [studioSessionKey, setStudioSessionKey] = useState(0);
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ total: number; completed: number; currentName: string; isRateLimited: boolean } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [autoSwitchNotice, setAutoSwitchNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [visibleKeyIds, setVisibleKeyIds] = useState<Record<string, boolean>>({});
  const imagesRef = useRef<ImageMetadata[]>(images);
  imagesRef.current = images;
  const mountedRef = useRef(true);
  const dropEpochRef = useRef(0);
  const batchRunIdRef = useRef(0);
  const autoSwitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const batchClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const uploadClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const generateSafeId = (prefix = ''): string => {
    try {
      if (typeof crypto !== 'undefined') {
        if (typeof crypto.randomUUID === 'function') {
          return `${prefix}${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
        }
        if (typeof crypto.getRandomValues === 'function') {
          const buf = new Uint8Array(6);
          crypto.getRandomValues(buf);
          return `${prefix}${Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')}`;
        }
      }
    } catch {
      // Fallback if crypto is restricted
    }
    return `${prefix}${Date.now().toString(36)}${Math.floor(performance.now() * 1000).toString(36)}`;
  };

  const normalizeSettings = (raw: any): GenerationSettings => {
    const base: GenerationSettings = {
      platform: 'Adobe Stock',
      titleLength: '20-200',
      keywordCount: 30,
      prefix: '',
      suffix: '',
      negativeKeywords: '',
      transparentBackground: false,
      includeFormatInTitle: false,
      apiKeys: [],
      activeKeyId: null,
      batchSpeed: 'safe',
      geminiModel: 'gemini-3.1-flash-lite',
      groqModel: 'auto'
    };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    const validKeys = Array.isArray(raw.apiKeys)
      ? raw.apiKeys
          .filter((k: any) => k && typeof k === 'object' && !Array.isArray(k) && typeof k.key === 'string')
          .slice(0, 30)
          .map((k: any, idx: number) => ({
            id: typeof k.id === 'string' && k.id.trim() ? k.id.trim().slice(0, 64) : `key_${idx}`,
            label: typeof k.label === 'string' ? k.label.slice(0, 80) : 'API Key',
            key: k.key.trim().slice(0, 512),
            provider: (k.provider === 'Groq' ? 'Groq' : 'Gemini') as 'Gemini' | 'Groq',
          }))
      : [];
    const rawKw = Number(raw.keywordCount);
    const keywordCount = Number.isFinite(rawKw) ? Math.max(1, Math.min(60, Math.round(rawKw))) : base.keywordCount;
    return {
      ...base,
      platform: typeof raw.platform === 'string' && raw.platform.trim() ? raw.platform.trim().slice(0, 60) : base.platform,
      titleLength: typeof raw.titleLength === 'string' && raw.titleLength.trim() ? raw.titleLength.trim().slice(0, 30) : base.titleLength,
      keywordCount,
      prefix: typeof raw.prefix === 'string' ? raw.prefix.slice(0, 80) : base.prefix,
      suffix: typeof raw.suffix === 'string' ? raw.suffix.slice(0, 80) : base.suffix,
      negativeKeywords: typeof raw.negativeKeywords === 'string' ? raw.negativeKeywords.slice(0, 1000) : base.negativeKeywords,
      apiKeys: validKeys,
      activeKeyId: validKeys.some((k: any) => k.id === raw.activeKeyId) ? raw.activeKeyId : (validKeys[0]?.id || null),
      transparentBackground: Boolean(raw.transparentBackground),
      includeFormatInTitle: Boolean(raw.includeFormatInTitle),
      batchSpeed: raw.batchSpeed === 'turbo' ? 'turbo' : 'safe',
      geminiModel: raw.geminiModel === 'gemini-4-hydrogen' ? 'gemini-4-hydrogen' : 'gemini-3.1-flash-lite',
      groqModel: typeof raw.groqModel === 'string' && raw.groqModel.trim() ? raw.groqModel.trim().slice(0, 120) : 'auto'
    };
  };

  const [settings, setSettings] = useState<GenerationSettings>(() => {
    try {
      const saved = localStorage.getItem('lenslogic_settings');
      if (saved) {
        return normalizeSettings(JSON.parse(saved));
      }
    } catch {}
    return normalizeSettings(null);
  });
  const settingsRef = useRef<GenerationSettings>(settings);
  settingsRef.current = settings;
  const [serverGeminiConfigured, setServerGeminiConfigured] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  const handleSelectTab = (tab: 'home' | 'about' | 'metadata' | 'studio' | 'techbg' | 'hazeglow' | 'filesize' | 'settings' | 'admin') => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  useEffect(() => {
    let active = true;
    fetch(getApiUrl('/api/gemini/status'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.configured === 'boolean') {
          setServerGeminiConfigured(data.configured);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Check auth state on mount and sync assets
  React.useEffect(() => {
    let cancelled = false;
    const initAuth = async () => {
      let currentUser: any = null;
      try {
        const savedUser = localStorage.getItem('lenslogic_user');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.uid === 'string' && parsed.uid.trim()) {
            currentUser = parsed;
          }
        }
      } catch (e) {
        console.error("Error restoring session:", e);
      }

      if (!currentUser) {
        // Auto-initialize persistent guest session immediately so UI renders without blocking
        const guestUid = generateSafeId('guest_');
        currentUser = {
          uid: guestUid,
          email: 'guest@lenslogic.ai',
          role: 'user',
          savedSettings: null,
          createdAt: new Date().toISOString()
        };
        try {
          localStorage.setItem('lenslogic_user', JSON.stringify(currentUser));
        } catch {
          // Ignore storage quota errors
        }
      }

      if (cancelled) return;
      setUser(currentUser);
      setUserProfile(currentUser);
      if (currentUser.savedSettings) {
        setSettings((prev) => {
          const normalized = normalizeSettings(currentUser.savedSettings);
          if (normalized.apiKeys.length === 0 && prev.apiKeys.length > 0) {
            return { ...normalized, apiKeys: prev.apiKeys, activeKeyId: prev.activeKeyId };
          }
          return normalized;
        });
      }
      setLoadingAuth(false);

      // Verify existing backend session (cookie or memory token) or mint a fresh guest session asynchronously
      try {
        const verified = await verifyAuthSession();
        if (cancelled) return;
        if (verified) {
          setUser(verified);
          setUserProfile(verified);
          return;
        }
        setAuthToken(null);
        const isGuest = !currentUser.uid || String(currentUser.uid).startsWith('guest_') || currentUser.email === 'guest@lenslogic.ai';
        if (isGuest) {
          const guestUser = await ensureGuestSession(currentUser.uid);
          if (!cancelled && guestUser) {
            setUser((prev: any) => ({ ...guestUser, savedSettings: prev?.savedSettings ?? guestUser.savedSettings }));
            setUserProfile(guestUser);
          }
        }
      } catch {
        // Offline / serverless fallback uses localStorage cleanly
      }
    };
    initAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  // Revoke any remaining blob URLs and clear timers on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (autoSwitchTimerRef.current) clearTimeout(autoSwitchTimerRef.current);
      if (batchClearTimerRef.current) clearTimeout(batchClearTimerRef.current);
      if (uploadClearTimerRef.current) clearTimeout(uploadClearTimerRef.current);
      imagesRef.current.forEach((img) => {
        if (img.preview && img.preview.startsWith('blob:')) {
          URL.revokeObjectURL(img.preview);
        }
      });
    };
  }, []);

  // Sync settings to localStorage immediately and debounce network profile save
  useEffect(() => {
    try {
      localStorage.setItem('lenslogic_settings', JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
    if (!user) return;

    const { apiKeys, ...nonSecretSettings } = settings;
    const settingsForProfile = {
      ...nonSecretSettings,
      apiKeyCount: Array.isArray(apiKeys)
        ? apiKeys.filter(k => typeof k?.key === 'string' && k.key.trim().length > 0).length
        : 0,
    };
    const updatedUser = { ...user, savedSettings: settingsForProfile };
    try {
      localStorage.setItem('lenslogic_user', JSON.stringify(updatedUser));
    } catch {
      // Ignore storage quota errors
    }

    const timer = setTimeout(() => {
      saveUserProfile(user.uid, user.email || '', {
        savedSettings: settingsForProfile
      }).catch(() => {
        // Settings remain safely stored in localStorage
      });
    }, 600);

    return () => clearTimeout(timer);
  }, [settings, user]);

  const handleSignOut = () => {
    setShowResetConfirm(true);
  };

  useEffect(() => {
    if (activeTab === 'studio') setStudioMounted(true);
    if (activeTab === 'techbg') setTechBgMounted(true);
    if (activeTab === 'hazeglow') setHazeglowMounted(true);
    if (activeTab === 'filesize') setFileSizeMounted(true);
  }, [activeTab]);

  const confirmResetSession = () => {
    batchRunIdRef.current++;
    dropEpochRef.current++;
    imagesRef.current.forEach((img) => {
      if (img.preview && img.preview.startsWith('blob:')) {
        URL.revokeObjectURL(img.preview);
      }
    });
    setIsProcessingAll(false);
    setBatchProgress(null);
    if (uploadClearTimerRef.current) {
      clearTimeout(uploadClearTimerRef.current);
      uploadClearTimerRef.current = null;
    }
    setUploadProgress(null);
    setImages([]);
    setActiveTab('metadata');
    setStudioMounted(false);
    setTechBgMounted(false);
    setHazeglowMounted(false);
    setFileSizeMounted(false);
    setStudioSessionKey(k => k + 1);
    const guestUid = generateSafeId('guest_');
    const guestUser = {
      uid: guestUid,
      email: 'guest@lenslogic.ai',
      role: 'user',
      savedSettings: null,
      createdAt: new Date().toISOString()
    };
    logoutSession()
      .catch(() => {})
      .finally(() => {
        try {
          localStorage.setItem('lenslogic_user', JSON.stringify(guestUser));
        } catch {
          // Ignore storage quota errors
        }
        ensureGuestSession(guestUid).catch(() => {});
      });
    setUser(guestUser);
    setUserProfile(guestUser);
    setShowResetConfirm(false);
  };

  // File Upload Handling
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const filesToProcess = acceptedFiles;
    if (!filesToProcess || filesToProcess.length === 0) return;
    const myDropEpoch = dropEpochRef.current;
    if (uploadClearTimerRef.current) {
      clearTimeout(uploadClearTimerRef.current);
      uploadClearTimerRef.current = null;
    }
    setUploadProgress({ loaded: 0, total: filesToProcess.length });

    const processFiles = async () => {
      let loadedCount = 0;
      const newAssets: ImageMetadata[] = [];
      const referencePreviewCache = new Map<string, string>();
      const referenceFilesFound = new Map<string, File>();

      // Handle normalizing filename for cross-referencing
      const normalize = (name: string) => {
        const parts = name.split('.');
        let base = parts.length > 1 ? parts.slice(0, -1).join('.') : name;
        base = base.replace(/[-_ ]?preview$/i, '')
                   .replace(/[-_ ]?thumb$/i, '')
                   .replace(/[-_ ]?display$/i, '')
                   .replace(/[-_ ]?lowres$/i, '');
        return base.toLowerCase().replace(/[^a-z0-9]/g, '');
      };

      // Index raster files without eagerly allocating unused blob URLs
      acceptedFiles.forEach(f => {
        const ext = f.name.split('.').pop()?.toLowerCase();
        if (['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) {
          referenceFilesFound.set(normalize(f.name), f);
        }
      });

      const getRefUrl = (normBase: string): string | undefined => {
        if (referencePreviewCache.has(normBase)) return referencePreviewCache.get(normBase);
        const refFile = referenceFilesFound.get(normBase);
        if (!refFile) return undefined;
        const url = URL.createObjectURL(refFile);
        referencePreviewCache.set(normBase, url);
        return url;
      };

      // Also index existing images in state to match against newly dropped vectors
      const existingRefs = new Map<string, string>();
      imagesRef.current.forEach(img => {
        const imgName = img.file?.name || img.fileName || '';
        const ext = imgName.split('.').pop()?.toLowerCase();
        if (['jpg', 'jpeg', 'png', 'webp'].includes(ext || '') && img.preview) {
          existingRefs.set(normalize(imgName), img.preview);
        }
      });

      const processSingleFile = async (file: File): Promise<ImageMetadata> => {
        const fileName = file.name;
        const extension = fileName.split('.').pop()?.toLowerCase();
        
        let type: AssetType = 'Photo';
        const vectorExts = ['svg', 'eps', 'ai', 'pdf'];
        const videoExts = ['mp4', 'mov', 'avi', 'mkv', 'webm', 'mpg'];

        if (extension === 'psd') {
          type = 'PSD';
        } else if (vectorExts.includes(extension || '')) {
          type = 'Vector';
        } else if (videoExts.includes(extension || '')) {
          type = 'Video';
        } else if (fileName.toLowerCase().includes('illustration')) {
          type = 'Illustration';
        }

        // Try to find a reference image (JPG/PNG) for this asset
        let preview = '';
        const normBase = normalize(fileName);
        const foundPreview =
          (type === 'Video' || type === 'PSD' || (type === 'Vector' && extension !== 'svg'))
            ? (getRefUrl(normBase) || existingRefs.get(normBase))
            : undefined;

        if (foundPreview) {
          preview = foundPreview;
        } else if (extension === 'svg') {
          try {
            preview = await new Promise((resolve) => {
              let settled = false;
              const finish = (val: string) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve(val);
              };
              const timer = setTimeout(() => finish(URL.createObjectURL(file)), 6000);
              const reader = new FileReader();
              reader.onload = (e) => {
                const rawResult = e.target?.result;
                if (typeof rawResult !== 'string' || !rawResult.startsWith('data:image/svg+xml')) {
                  finish(URL.createObjectURL(file));
                  return;
                }
                const img = new Image();
                img.onload = () => {
                  const canvas = document.createElement('canvas');
                  canvas.width = Math.max(1, img.naturalWidth || img.width || 1024);
                  canvas.height = Math.max(1, img.naturalHeight || img.height || 1024);
                  const ctx = canvas.getContext('2d');
                  if (ctx) {
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    try {
                      const pngUrl = canvas.toDataURL('image/png');
                      canvas.width = 0;
                      canvas.height = 0;
                      finish(pngUrl.startsWith('data:image/png') ? pngUrl : URL.createObjectURL(file));
                      return;
                    } catch {
                      canvas.width = 0;
                      canvas.height = 0;
                    }
                  }
                  finish(URL.createObjectURL(file));
                };
                img.onerror = () => finish(URL.createObjectURL(file));
                img.src = rawResult;
              };
              reader.onerror = () => finish(URL.createObjectURL(file));
              reader.readAsDataURL(file);
            });
          } catch {
            preview = URL.createObjectURL(file);
          }
        } else if (type === 'Video') {
          try {
            preview = await new Promise((resolve) => {
              const video = document.createElement('video');
              const url = URL.createObjectURL(file);
              let settled = false;
              const finish = (res: string) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                URL.revokeObjectURL(url);
                resolve(res);
              };
              const captureFrame = () => {
                try {
                  const canvas = document.createElement('canvas');
                  canvas.width = Math.max(1, video.videoWidth || 640);
                  canvas.height = Math.max(1, video.videoHeight || 360);
                  canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
                  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                  finish(dataUrl.startsWith('data:image/jpeg') ? dataUrl : '');
                } catch {
                  finish('');
                }
              };
              const timer = setTimeout(() => {
                if (video.readyState >= 2) captureFrame();
                else finish('');
              }, 6000);
              video.muted = true;
              video.playsInline = true;
              video.preload = 'auto';
              video.onloadeddata = () => {
                const target = video.duration && isFinite(video.duration) ? Math.min(1, video.duration / 2) : 0;
                if (target > 0.05) {
                  video.currentTime = target;
                } else {
                  captureFrame();
                }
              };
              video.onseeked = captureFrame;
              video.onerror = () => finish('');
              video.src = url;
            });
          } catch { console.warn('Video frame extraction failed'); }
        } else if (['eps', 'ai', 'pdf'].includes(extension || '')) {
          try {
            const previewInfo = await loadVectorPreview(file, { maxDimension: 1024 });
            if (!previewInfo.isPlaceholder && previewInfo.previewUrl) {
              preview = previewInfo.previewUrl;
            }
          } catch (e) {
            console.warn(`Auto preview extraction failed for ${fileName}:`, e);
          }
        } else if (extension === 'psd') {
          try {
            const psdPreview = await loadPsdPreview(file, { maxDimension: 1024 });
            if (psdPreview?.previewUrl) {
              preview = psdPreview.previewUrl;
            }
          } catch (e) {
            console.warn(`Auto PSD preview extraction failed for ${fileName}:`, e);
          }
        } else {
          // Reuse cached blob URL if already created as a reference for a sibling vector/video
          preview = referencePreviewCache.get(normBase) || URL.createObjectURL(file);
          referencePreviewCache.set(normBase, preview);
        }

        return {
          id: generateSafeId('asset_'),
          file,
          fileName,
          userId: user?.uid || '',
          preview,
          type,
          title: '',
          description: '',
          keywords: [],
          status: 'idle',
          createdAt: new Date().toISOString()
        };
      };

      const CONCURRENCY = 4;
      for (let i = 0; i < filesToProcess.length; i += CONCURRENCY) {
        if (!mountedRef.current || dropEpochRef.current !== myDropEpoch) {
          referencePreviewCache.forEach((url) => {
            if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          });
          newAssets.forEach((asset) => {
            if (asset.preview && asset.preview.startsWith('blob:')) URL.revokeObjectURL(asset.preview);
          });
          return;
        }
        const chunk = filesToProcess.slice(i, i + CONCURRENCY);
        const processed = await Promise.all(
          chunk.map(async (f) => {
            try {
              return await processSingleFile(f);
            } catch (err) {
              console.warn(`Failed to process dropped file ${f?.name || 'unknown'}:`, err);
              return null;
            }
          })
        );
        newAssets.push(...processed.filter((item): item is ImageMetadata => item !== null));
        loadedCount = Math.min(filesToProcess.length, loadedCount + chunk.length);
        if (mountedRef.current && dropEpochRef.current === myDropEpoch) {
          setUploadProgress({ loaded: loadedCount, total: filesToProcess.length });
        }
      }

      if (!mountedRef.current || dropEpochRef.current !== myDropEpoch) {
        referencePreviewCache.forEach((url) => {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
        });
        newAssets.forEach((asset) => {
          if (asset.preview && asset.preview.startsWith('blob:')) URL.revokeObjectURL(asset.preview);
        });
        return;
      }

      // Update React state first so UI switches tabs and renders new elements instantly!
      setImages(prev => {
        const updatedPrev = prev.map(img => {
          const imgName = img.file?.name || img.fileName || '';
          if (!img.preview && (img.type === 'Video' || img.type === 'PSD' || (img.type === 'Vector' && !imgName.toLowerCase().endsWith('.svg')))) {
            const normBase = normalize(imgName);
            const newRef = getRefUrl(normBase);
            if (newRef) {
              return { 
                ...img, 
                preview: newRef, 
                status: img.status === 'error' ? 'idle' : img.status 
              };
            }
          }
          return img;
        });
        return [...updatedPrev, ...newAssets];
      });
    };

    processFiles()
      .catch((err) => {
        console.error('Failed to process uploaded files:', err);
      })
      .finally(() => {
        if (mountedRef.current && dropEpochRef.current === myDropEpoch) {
          setUploadProgress({ loaded: filesToProcess.length, total: filesToProcess.length });
          uploadClearTimerRef.current = setTimeout(() => {
            if (mountedRef.current && dropEpochRef.current === myDropEpoch) {
              setUploadProgress(null);
            }
          }, 260);
        }
      });
  }, [user?.uid]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 
      'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.svg'],
      'video/*': ['.mp4', '.mov', '.avi', '.webm'],
      'application/postscript': ['.eps', '.ai'],
      'application/eps': ['.eps'],
      'application/x-eps': ['.eps'],
      'image/eps': ['.eps'],
      'image/x-eps': ['.eps'],
      'application/pdf': ['.pdf'],
      'image/vnd.adobe.photoshop': ['.psd'],
      'application/x-photoshop': ['.psd'],
      'application/photoshop': ['.psd'],
      'application/psd': ['.psd'],
      'image/psd': ['.psd']
    } as any,
    multiple: true
  } as any);

  // Metadata Generation Logic
  const generateMetadata = async (
    image: ImageMetadata,
    overrideKey?: GenerationSettings['apiKeys'][number] | null
  ): Promise<{ completed?: boolean; retryable?: boolean; rateLimited?: boolean; retryAfterMs?: number; isDailyQuota?: boolean }> => {
    if (!image.preview && (image.type === 'Vector' || image.type === 'Video' || image.type === 'PSD')) {
      const updatedImg = { 
        ...image, 
        status: 'error' as const, 
        error: 'Reference image required (JPG/PNG with same filename)' 
      };
      setImages(prev => prev.map(img => img.id === image.id ? updatedImg : img));
      return { completed: false, retryable: false };
    }

    setImages(prev => prev.map(img => 
      img.id === image.id ? { ...img, status: 'processing', error: undefined } : img
    ));

    try {
      const currentSettings = settingsRef.current;
      const activeKey =
        overrideKey ||
        (currentSettings.apiKeys || []).find(k => k.id === currentSettings.activeKeyId) ||
        null;

      let base64 = '';
      if (image.preview) {
        base64 = await compressToDataUrl(image.preview, 160, 160, 0.42);
      }
      if ((!base64 || !/^data:image\/(jpeg|png|webp);base64,/i.test(base64)) && image.file) {
        base64 = await compressToDataUrl(image.file, 160, 160, 0.42);
      }

      if (!base64 || !/^data:image\/(jpeg|png|webp);base64,/i.test(base64)) {
        throw new Error("Could not compress or prepare image data for analysis.");
      }

      const fileExt = (image.fileName || image.file?.name || '').split('.').pop()?.toLowerCase() || '';

      const handleAutoSwitch = (switchedKey: GenerationSettings['apiKeys'][number], shouldPersist: boolean) => {
        if (!switchedKey?.id || !mountedRef.current) return;
        const label = switchedKey.label || switchedKey.provider;
        if (shouldPersist && settingsRef.current.activeKeyId !== switchedKey.id) {
          settingsRef.current = { ...settingsRef.current, activeKeyId: switchedKey.id };
          setSettings(s => s.activeKeyId === switchedKey.id ? s : ({ ...s, activeKeyId: switchedKey.id }));
          setAutoSwitchNotice(`API key auto-switched to "${label}" (${switchedKey.provider})`);
        } else if (!shouldPersist) {
          setAutoSwitchNotice(`Switched to backup key "${label}" (${switchedKey.provider}) for smooth batch speed`);
        }
        if (autoSwitchTimerRef.current) clearTimeout(autoSwitchTimerRef.current);
        autoSwitchTimerRef.current = setTimeout(() => {
          if (mountedRef.current) {
            setAutoSwitchNotice(prev => (prev && prev.includes(label) ? null : prev));
          }
        }, 5000);
      };

      let data;
      const busyBackoffMs = [500];
      for (let attempt = 0; attempt <= busyBackoffMs.length; attempt++) {
        try {
          data = await generateMetadataService(base64, settingsRef.current, activeKey, image.type, fileExt, handleAutoSwitch);
          break;
        } catch (err: any) {
          const msg = String(err?.message || '').toLowerCase();
          const status = Number(err?.upstreamStatus || err?.status || 0);
          const isRateLimit =
            status === 429 ||
            msg.includes('429') ||
            msg.includes('quota') ||
            msg.includes('rate');
          const isAuthPermanent =
            status === 401 ||
            status === 403 ||
            msg.includes('api key required') ||
            msg.includes('invalid api key') ||
            msg.includes('api_key_invalid') ||
            msg.includes('key not valid') ||
            msg.includes('unauthorized') ||
            msg.includes('permission_denied') ||
            msg.includes('html instead of json') ||
            msg.includes('api route not found') ||
            msg.includes('no vision-capable model') ||
            msg.includes('do not have access');
          const isTransientBusy =
            !isRateLimit &&
            !isAuthPermanent &&
            (status === 503 ||
              status === 504 ||
              msg.includes('503') ||
              msg.includes('504') ||
              msg.includes('high demand') ||
              msg.includes('busy') ||
              msg.includes('unavailable') ||
              msg.includes('timed out') ||
              msg.includes('aborted') ||
              msg.includes('failed to fetch') ||
              msg.includes('network'));
          if (isTransientBusy && attempt < busyBackoffMs.length) {
            await new Promise(r => setTimeout(r, busyBackoffMs[attempt] + Math.floor(Math.random() * 200)));
            continue;
          }
          throw err;
        }
      }

      setImages(prev => prev.map(img => img.id === image.id ? {
        ...img,
        ...data,
        status: 'completed' as const,
        error: undefined
      } : img));
      return { completed: true };
    } catch (error: any) {
      const errorMsg = error instanceof Error ? error.message : 'Generation failed';
      const lower = errorMsg.toLowerCase();
      const status = Number(error?.upstreamStatus || error?.status || 0);
      const isPermanent =
        status === 401 ||
        status === 403 ||
        lower.includes('html instead of json') ||
        lower.includes('api route not found') ||
        lower.includes('html error page') ||
        lower.includes('api key required') ||
        lower.includes('invalid api key') ||
        lower.includes('api_key_invalid') ||
        lower.includes('key not valid') ||
        lower.includes('unauthorized') ||
        lower.includes('permission_denied') ||
        lower.includes('no vision-capable model') ||
        lower.includes('do not have access') ||
        lower.includes('could not compress or prepare image') ||
        lower.includes('svg image must be rasterized');
      const isRateLimited =
        status === 429 ||
        /429|quota|rate|503|high demand|busy|unavailable|timed out|aborted/i.test(errorMsg);
      const isDailyQuota = Boolean(error?.isDailyQuota) || /per[_\s-]*day|daily|requestsperday|limit:\s*0/i.test(errorMsg);
      const retryAfterMs = Number(error?.retryAfterMs || 0) || undefined;
      if (!isRateLimited) {
        console.error('Generation Error:', error);
      }
      setImages(prev => prev.map(img => img.id === image.id ? {
        ...img,
        status: 'error' as const,
        error: errorMsg
      } : img));
      return {
        completed: false,
        retryable: !isPermanent,
        rateLimited: isRateLimited,
        retryAfterMs,
        isDailyQuota
      };
    }
  };

  const processBatch = async () => {
    if (isProcessingAll) return;
    const myRunId = ++batchRunIdRef.current;
    setIsProcessingAll(true);

    try {
      const pending = imagesRef.current.filter(img => {
        const isActionable = img.status === 'idle' || img.status === 'error' || img.status === 'processing';
        const needsPreview = (img.type === 'Vector' || img.type === 'Video' || img.type === 'PSD');
        const hasPreview = !!img.preview;
        return isActionable && (!needsPreview || hasPreview);
      });

      if (pending.length === 0) {
        return;
      }

      // Strict Batch-of-4 wave execution + controlled retry sweep (never hangs endlessly)
      const BATCH_SIZE = 4;
      const MAX_RETRY_ROUNDS = 5;
      let settledCount = 0;
      let keyCursor = 0;
      let consecutiveZeroProgressRounds = 0;
      let roundQueue = [...pending];

      setBatchProgress({
        total: pending.length,
        completed: 0,
        currentName: pending[0]?.fileName || pending[0]?.file?.name || 'Asset',
        isRateLimited: false
      });

      const waitWithCountdown = async (totalMs: number, prefixText: string) => {
        const deadline = Date.now() + totalMs;
        while (Date.now() < deadline) {
          if (!mountedRef.current || batchRunIdRef.current !== myRunId) return;
          const secsLeft = Math.max(1, Math.ceil((deadline - Date.now()) / 1000));
          setBatchProgress(p => p ? {
            ...p,
            isRateLimited: true,
            currentName: `${prefixText} (${secsLeft}s)...`
          } : null);
          await new Promise(r => setTimeout(r, Math.min(1000, Math.max(100, deadline - Date.now()))));
        }
        if (mountedRef.current && batchRunIdRef.current === myRunId) {
          setBatchProgress(p => p ? { ...p, isRateLimited: false } : null);
        }
      };

      for (let round = 0; round <= MAX_RETRY_ROUNDS && roundQueue.length > 0; round++) {
        if (!mountedRef.current || batchRunIdRef.current !== myRunId) break;
        const nextRoundQueue: ImageMetadata[] = [];
        let roundCompletedCount = 0;
        let roundHitRateLimit = false;
        let roundMaxRetryMs = 0;
        let roundAllDailyExhausted = false;

        for (let i = 0; i < roundQueue.length; i += BATCH_SIZE) {
          if (!mountedRef.current || batchRunIdRef.current !== myRunId) break;
          const wave = roundQueue.slice(i, i + BATCH_SIZE);
          const waveLabel = wave[0]?.fileName || wave[0]?.file?.name || 'Asset';
          setBatchProgress(p => p ? {
            ...p,
            currentName: wave.length > 1 ? `${waveLabel} (+${wave.length - 1})` : waveLabel,
            isRateLimited: false
          } : null);

          const latestValidKeys = (settingsRef.current.apiKeys || []).filter(k => Boolean(k?.key?.trim()));
          const healthyBeforeWave = getHealthyApiKeys(latestValidKeys);

          const waveOutcomes = await Promise.all(
            wave.map(async (img) => {
              const assignedKey = healthyBeforeWave.length > 0
                ? healthyBeforeWave[keyCursor++ % healthyBeforeWave.length]
                : null;
              try {
                const outcome = await generateMetadata(img, assignedKey);
                return { img, outcome };
              } catch (workerErr: any) {
                const msg = workerErr instanceof Error ? workerErr.message : 'Unexpected generation error';
                setImages(prev => prev.map(item => item.id === img.id ? { ...item, status: 'error', error: msg } : item));
                return {
                  img,
                  outcome: { completed: false, retryable: false, rateLimited: false }
                };
              }
            })
          );

          let waveHitRateLimit = false;
          let waveMaxPauseMs = 0;
          let waveAllDaily = true;

          for (const { img, outcome } of waveOutcomes) {
            if (outcome.completed) {
              settledCount++;
              roundCompletedCount++;
              continue;
            }
            if (!outcome.isDailyQuota) {
              waveAllDaily = false;
            }
            if (outcome.rateLimited) {
              waveHitRateLimit = true;
              roundHitRateLimit = true;
              const hinted = Number(outcome.retryAfterMs || 0);
              if (hinted > waveMaxPauseMs) waveMaxPauseMs = hinted;
              if (hinted > roundMaxRetryMs) roundMaxRetryMs = hinted;
            }

            const canRetryAnotherRound =
              outcome.retryable &&
              round < MAX_RETRY_ROUNDS &&
              !(outcome.isDailyQuota && latestValidKeys.filter(isApiKeyHealthy).length === 0);

            if (canRetryAnotherRound) {
              nextRoundQueue.push(img);
            } else {
              settledCount++;
            }
          }

          if (waveOutcomes.every(({ outcome }) => !outcome.completed && outcome.isDailyQuota)) {
            roundAllDailyExhausted = waveAllDaily;
          }

          setBatchProgress(p => p ? { ...p, completed: Math.min(settledCount, pending.length) } : null);

          // Pause cleanly between waves when rate-limited and no truly healthy (un-cooled) key remains
          const hasMoreWaves = i + BATCH_SIZE < roundQueue.length;
          if (hasMoreWaves && waveHitRateLimit) {
            const currentValidKeys = (settingsRef.current.apiKeys || []).filter(k => Boolean(k?.key?.trim()));
            const uncooledKeys = currentValidKeys.filter(isApiKeyHealthy);
            if (uncooledKeys.length === 0 && !roundAllDailyExhausted) {
              const cooldownMs = Math.min(45000, Math.max(2500, waveMaxPauseMs || 4000));
              await waitWithCountdown(cooldownMs, 'API rate limit reset in');
            }
          }
        }

        if (roundCompletedCount === 0) {
          consecutiveZeroProgressRounds++;
        } else {
          consecutiveZeroProgressRounds = 0;
        }

        roundQueue = nextRoundQueue;
        if (roundQueue.length > 0) {
          const allKeysCooledDaily =
            roundAllDailyExhausted &&
            (settingsRef.current.apiKeys || []).filter(k => Boolean(k?.key?.trim()) && isApiKeyHealthy(k)).length === 0;

          if (allKeysCooledDaily || (!roundHitRateLimit && consecutiveZeroProgressRounds >= 1) || consecutiveZeroProgressRounds >= 2) {
            // Stop cleanly and leave the clear error visible on the remaining items
            break;
          }

          // Mark pending retry items back to idle right before retrying them
          const retryIds = new Set(roundQueue.map(q => q.id));
          setImages(prev => prev.map(item => retryIds.has(item.id) ? { ...item, status: 'idle', error: undefined } : item));

          const retryDelayMs = roundHitRateLimit
            ? Math.min(45000, Math.max(3000, roundMaxRetryMs || 5000))
            : 1200;
          await waitWithCountdown(
            retryDelayMs,
            roundHitRateLimit
              ? `Waiting for quota reset to retry ${roundQueue.length} file${roundQueue.length === 1 ? '' : 's'}`
              : `Retrying ${roundQueue.length} file${roundQueue.length === 1 ? '' : 's'}`
          );
        }
      }

      if (mountedRef.current && batchRunIdRef.current === myRunId) {
        setBatchProgress(p => p ? { ...p, completed: pending.length, isRateLimited: false } : null);
      }
    } finally {
      if (mountedRef.current && batchRunIdRef.current === myRunId) {
        setImages(prev => prev.some(i => i.status === 'processing')
          ? prev.map(i => i.status === 'processing' ? { ...i, status: 'idle' } : i)
          : prev);
        setIsProcessingAll(false);
        if (batchClearTimerRef.current) clearTimeout(batchClearTimerRef.current);
        batchClearTimerRef.current = setTimeout(() => {
          if (mountedRef.current && batchRunIdRef.current === myRunId) {
            setBatchProgress(null);
          }
        }, 2000);
      }
    }
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const img = prev.find(i => i.id === id);
      if (img?.preview && img.preview.startsWith('blob:')) {
        // Only revoke if no sibling asset shares the same blob URL
        const isShared = prev.some(other => other.id !== id && other.preview === img.preview);
        if (!isShared) URL.revokeObjectURL(img.preview);
      }
      return prev.filter(i => i.id !== id);
    });
  };

  const clearAllImages = () => {
    dropEpochRef.current++;
    batchRunIdRef.current++;
    imagesRef.current.forEach(img => {
      if (img.preview && img.preview.startsWith('blob:')) {
        URL.revokeObjectURL(img.preview);
      }
    });
    setIsProcessingAll(false);
    setBatchProgress(null);
    if (uploadClearTimerRef.current) {
      clearTimeout(uploadClearTimerRef.current);
      uploadClearTimerRef.current = null;
    }
    setUploadProgress(null);
    setImages([]);
    setShowClearConfirm(false);
  };

  const updateMetadata = (id: string, field: keyof ImageMetadata, value: any) => {
    setImages(prev => prev.map(img => img.id === id ? { ...img, [field]: value } : img));
  };

  const exportCSV = (format: 'adobe' | 'freepik' = 'adobe') => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    let csv = '';
    let downloadName = `SNYMETADATA_AdobeStock_${dateStamp}.csv`;

    const neutralizeCsvFormula = (val: string) => {
      const str = String(val ?? '');
      return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    };

    if (format === 'freepik') {
      const sanitizeFreepikCell = (val: string) =>
        neutralizeCsvFormula(
          String(val || '')
            .replace(/[\r\n]+/g, ' ')
            .replace(/;/g, ',')
            .replace(/"/g, '')
            .replace(/\s+/g, ' ')
            .trim()
        );

      const header = 'filename;title;tags';
      const rows = imagesRef.current.map((img) => {
        const filename = sanitizeFreepikCell(img.fileName || img.file?.name || 'unnamed_asset');
        const title = sanitizeFreepikCell(img.title || '');
        const tags = neutralizeCsvFormula(
          (img.keywords || [])
            .map((kw) => sanitizeFreepikCell(kw).replace(/,/g, ''))
            .filter(Boolean)
            .join(',')
        );
        return `${filename};${title};${tags}`;
      });
      csv = [header, ...rows].join('\n');
      downloadName = `SNYMETADATA_Freepik_${dateStamp}.csv`;
    } else {
      const data = imagesRef.current.map(img => ({
        Filename: neutralizeCsvFormula(img.fileName || img.file?.name || "unnamed_asset"),
        Title: neutralizeCsvFormula(img.title || ""),
        Description: neutralizeCsvFormula(img.description || ""),
        Keywords: neutralizeCsvFormula((img.keywords || []).join(','))
      }));
      csv = Papa.unparse(data);
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', downloadName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const setManualPreview = (id: string, file: File) => {
    const nextPreview = URL.createObjectURL(file);
    setImages(prev => prev.map(img => {
      if (img.id !== id) return img;
      if (img.preview && img.preview.startsWith('blob:')) {
        const isShared = prev.some(other => other.id !== id && other.preview === img.preview);
        if (!isShared) URL.revokeObjectURL(img.preview);
      }
      return { ...img, preview: nextPreview, status: img.status === 'error' ? 'idle' : img.status };
    }));
  };

  const copyKeywords = (keywords: string[]) => {
    const safeKeywords = Array.isArray(keywords) ? keywords : [];
    navigator.clipboard?.writeText(safeKeywords.join(', ')).catch(() => {});
  };

  const processBatchRef = useRef(processBatch);
  processBatchRef.current = processBatch;
  const exportCsvRef = useRef(exportCSV);
  exportCsvRef.current = exportCSV;
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const isAdminRef = useRef(userProfile?.role === 'admin');
  isAdminRef.current = userProfile?.role === 'admin';

  // Keyboard Shortcuts (stable mount listener using refs)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e || typeof e.key !== 'string') return;
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (imagesRef.current.length > 0) exportCsvRef.current();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (activeTabRef.current === 'metadata') processBatchRef.current();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '1') setActiveTab('metadata');
      if ((e.ctrlKey || e.metaKey) && e.key === '2') setActiveTab('studio');
      if ((e.ctrlKey || e.metaKey) && e.key === '3') setActiveTab('techbg');
      if ((e.ctrlKey || e.metaKey) && e.key === '4') setActiveTab('hazeglow');
      if ((e.ctrlKey || e.metaKey) && e.key === '5') setActiveTab('filesize');
      if ((e.ctrlKey || e.metaKey) && e.key === '6') setActiveTab('settings');
      if ((e.ctrlKey || e.metaKey) && e.key === '7' && isAdminRef.current) setActiveTab('admin');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (loadingAuth) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f8fafc] text-slate-600">
        <div className="text-center space-y-4">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Verifying Studio Session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthSuccess={(currentUser) => setUser(currentUser)} />;
  }

  // Filter images by search and media type
  const filteredImages = images.filter((img) => {
    const matchesFilter = filterType === 'all' || img.type === filterType;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesFilter;
    const matchesSearch = 
      (img.fileName || img.file?.name || '').toLowerCase().includes(q) ||
      (img.title || '').toLowerCase().includes(q) ||
      (img.description || '').toLowerCase().includes(q) ||
      (img.keywords || []).some(k => String(k || '').toLowerCase().includes(q));
    return matchesFilter && matchesSearch;
  });

  const mobileTabLabels: Record<'home' | 'about' | 'metadata' | 'studio' | 'techbg' | 'hazeglow' | 'filesize' | 'settings' | 'admin', string> = {
    home: 'Home',
    about: 'About',
    metadata: 'Metadata Generator',
    studio: 'PSD File Maker',
    techbg: 'Generative Background',
    hazeglow: 'Soft Diffusion Mesh',
    filesize: 'File Size Expander',
    settings: 'AI Configuration',
    admin: 'Admin Dashboard',
  };

  return (
    <>
      {activeTab === 'home' && (
        <div className="h-[100dvh] overflow-y-auto overflow-x-hidden bg-[#f8fafc] custom-scrollbar">
          <HomePage
            onNavigate={(tab) => setActiveTab(tab)}
            assetCount={images.length}
          />
        </div>
      )}

      {activeTab === 'about' && (
        <div className="h-[100dvh] overflow-y-auto overflow-x-hidden bg-[#f8fafc] custom-scrollbar">
          <AboutPage
            onNavigate={(tab) => setActiveTab(tab)}
            assetCount={images.length}
          />
        </div>
      )}

      <div className={activeTab === 'home' || activeTab === 'about' ? 'hidden' : 'flex h-[100dvh] bg-[#f8fafc] font-sans text-slate-800 overflow-hidden relative selection:bg-indigo-100 selection:text-indigo-900'}>
      {/* Custom Clear Confirmation Dialog */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 to-amber-500" />
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center border border-rose-200 shrink-0">
                <Trash2 className="text-rose-600 w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Clear Entire Library?</h3>
            </div>
            <p className="text-slate-600 text-sm mb-6 leading-relaxed">
              This action will permanently delete all <span className="text-slate-900 font-semibold">{images.length} assets</span> and their generated metadata from your library. This cannot be undone.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={clearAllImages}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-rose-600/20 cursor-pointer"
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Reset Session Confirmation Dialog */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-2xl relative overflow-hidden">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center border border-amber-200 shrink-0">
                <RotateCcw className="text-amber-600 w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Reset Session?</h3>
            </div>
            <p className="text-slate-600 text-sm mb-6 leading-relaxed">
              Are you sure you want to reset your studio session? Your current workspace assets will be cleared and a fresh guest session will start.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmResetSession}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-amber-600/20 cursor-pointer"
              >
                Reset Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Ambient Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-100/60 blur-[140px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] bg-sky-100/50 blur-[140px] rounded-full pointer-events-none"></div>
      </div>

      {/* Sidebar (Desktop Studio Style - Light Theme) */}
      <aside className="hidden lg:flex w-72 h-full shrink-0 bg-white/90 backdrop-blur-xl border-r border-slate-200/80 flex-col z-30 shadow-xs">
        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
          {/* Logo — Click to return Home */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            title="Back to Home"
            className="block mb-7 px-1 text-left cursor-pointer focus:outline-none"
          >
            <img
              src="/assets/aistudio/LOGO_MAIN_8eaf34b9.png"
              alt="SNYMETADATA Studio logo"
              className="h-9 w-auto object-contain"
            />
          </button>

          <div className="space-y-6">
            <nav className="space-y-1.5">
              <SidebarItem 
                active={activeTab === 'metadata'} 
                icon={<Tag className="w-4 h-4" />} 
                label="Metadata Generator" 
                count={images.length}
                onClick={() => setActiveTab('metadata')} 
              />
              <SidebarItem 
                active={activeTab === 'studio'} 
                icon={<Layers className="w-4 h-4" />} 
                label="PSD File Maker" 
                onClick={() => setActiveTab('studio')} 
              />
              <SidebarItem 
                active={activeTab === 'techbg'} 
                icon={<Cpu className="w-4 h-4" />} 
                label="Generative Background" 
                onClick={() => setActiveTab('techbg')} 
              />
              <SidebarItem 
                active={activeTab === 'hazeglow'} 
                icon={<SunHorizon className="w-4 h-4" />} 
                label="Soft Diffusion Mesh" 
                onClick={() => setActiveTab('hazeglow')} 
              />
              <SidebarItem 
                active={activeTab === 'filesize'} 
                icon={<HardDrive className="w-4 h-4" />} 
                label="File Size Expander" 
                onClick={() => setActiveTab('filesize')} 
              />
              <SidebarItem 
                active={activeTab === 'settings'} 
                icon={<Settings className="w-4 h-4" />} 
                label="AI Configuration" 
                onClick={() => setActiveTab('settings')} 
              />
              {userProfile?.role === 'admin' && (
                <SidebarItem 
                  active={activeTab === 'admin'} 
                  icon={<Shield className="w-4 h-4" />} 
                  label="Admin Dashboard" 
                  onClick={() => setActiveTab('admin')} 
                />
              )}
            </nav>

            {/* Metadata Settings - Shows only when files are imported */}
            {images.length > 0 && (
              <div className="pt-4 border-t border-slate-200/80 space-y-4 px-1 animate-in fade-in slide-in-from-top-1 duration-200">
                <header className="flex items-center justify-between">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                    Metadata Settings
                  </p>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {images.length} {images.length === 1 ? 'file' : 'files'}
                  </span>
                </header>

                {/* Title Length */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 block">Title Length</label>
                  <select 
                    value={settings.titleLength}
                    onChange={(e) => setSettings(s => ({ ...s, titleLength: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
                  >
                    <option value="20-50">Short (20–50 chars)</option>
                    <option value="20-100">Medium (20–100 chars)</option>
                    <option value="20-200">Long (20–200 chars)</option>
                  </select>
                </div>

                {/* Keyword Count */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                    <span>Keyword Count</span>
                    <span className="text-indigo-600 font-mono font-bold">{settings.keywordCount || 30}</span>
                  </div>
                  <input 
                    type="range"
                    min="10" 
                    max="50"
                    step="1"
                    value={settings.keywordCount || 30}
                    onChange={(e) => setSettings(s => ({ ...s, keywordCount: parseInt(e.target.value, 10) || 30 }))}
                    className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                  />
                  <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                    <span>10 min</span>
                    <span>30 std</span>
                    <span>50 max</span>
                  </div>
                </div>

                {/* Title Prefix */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 block">Title Prefix</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Premium"
                    value={settings.prefix || ''}
                    onChange={(e) => setSettings(s => ({ ...s, prefix: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
                  />
                </div>

                {/* Title Suffix */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 block">Title Suffix</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 2025"
                    value={settings.suffix || ''}
                    onChange={(e) => setSettings(s => ({ ...s, suffix: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
                  />
                </div>

                {/* Transparent Background Toggle */}
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.transparentBackground)}
                    onChange={(e) => setSettings(s => ({ ...s, transparentBackground: e.target.checked }))}
                    className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-slate-800 block leading-tight">
                      Transparent Background
                    </span>
                    <span className="text-[9px] text-slate-500 block mt-0.5 leading-snug">
                      Adds &ldquo;transparent&rdquo; to title, removes &ldquo;white background&rdquo; &amp; adds PNG/transparent keywords
                    </span>
                  </div>
                </label>

                {/* Include File Format in Title Toggle */}
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.includeFormatInTitle)}
                    onChange={(e) => setSettings(s => ({ ...s, includeFormatInTitle: e.target.checked }))}
                    className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-slate-800 block leading-tight">
                      Include File Format in Title
                    </span>
                    <span className="text-[9px] text-slate-500 block mt-0.5 leading-snug">
                      Adds file format (e.g. EPS Vector, PSD, PNG, JPG) to title when checked
                    </span>
                  </div>
                </label>
              </div>
            )}

            </div>
          </div>

        {/* Desktop Sidebar Bottom — Developer Credit & Links */}
        <div className="p-4 border-t border-slate-200/80 bg-slate-50/80 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold text-slate-500 tracking-wide">
              Developed By
            </span>
            <span className="text-xs font-extrabold tracking-tight text-slate-900">
              SNY247™
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href="https://sny247.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-2.5 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl font-bold transition-all duration-200 hover:-translate-y-0.5 shadow-2xs flex items-center justify-center gap-1.5 text-[11px]"
              title="Visit SNY247™ Website"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Website</span>
            </a>

            <a
              href="https://wa.me/8801618985090"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-2.5 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl font-bold transition-all duration-200 hover:-translate-y-0.5 shadow-2xs flex items-center justify-center gap-1.5 text-[11px]"
              title="Chat on WhatsApp (01618985090)"
            >
              <WhatsappLogo className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>

          <a
            href="https://www.youtube.com/channel/UCV6frnsNl3RMtXbCTU57Z2A?sub_confirmation=1"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-9 px-3 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all duration-200 hover:-translate-y-0.5 shadow-xs hover:shadow flex items-center justify-center gap-2 text-[11px]"
            title="Subscribe to SNY247™ on YouTube"
          >
            <YoutubeLogo className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
            <span>Subscribe on YouTube</span>
          </a>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation & Settings Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[min(20.5rem,86vw)] max-w-xs h-full bg-white border-r border-slate-200 shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
            <div className="px-4 py-3.5 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectTab('home')}
                title="Back to Home"
                className="inline-flex items-center cursor-pointer focus:outline-none"
              >
                <img
                  src="/assets/aistudio/LOGO_MAIN_8eaf34b9.png"
                  alt="SNYMETADATA Studio logo"
                  className="h-8 w-auto object-contain"
                />
              </button>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-y-auto custom-scrollbar space-y-6">
              <nav className="space-y-1.5">
                <SidebarItem
                  active={activeTab === 'home'}
                  icon={<Home className="w-4 h-4" />}
                  label="Home"
                  onClick={() => handleSelectTab('home')}
                />
                <SidebarItem
                  active={activeTab === 'metadata'}
                  icon={<Tag className="w-4 h-4" />}
                  label="Metadata Generator"
                  count={images.length}
                  onClick={() => handleSelectTab('metadata')}
                />
                <SidebarItem
                  active={activeTab === 'studio'}
                  icon={<Layers className="w-4 h-4" />}
                  label="PSD File Maker"
                  onClick={() => handleSelectTab('studio')}
                />
                <SidebarItem
                  active={activeTab === 'techbg'}
                  icon={<Cpu className="w-4 h-4" />}
                  label="Generative Background"
                  onClick={() => handleSelectTab('techbg')}
                />
                <SidebarItem
                  active={activeTab === 'hazeglow'}
                  icon={<SunHorizon className="w-4 h-4" />}
                  label="Soft Diffusion Mesh"
                  onClick={() => handleSelectTab('hazeglow')}
                />
                <SidebarItem
                  active={activeTab === 'filesize'}
                  icon={<HardDrive className="w-4 h-4" />}
                  label="File Size Expander"
                  onClick={() => handleSelectTab('filesize')}
                />
                <SidebarItem
                  active={activeTab === 'settings'}
                  icon={<Settings className="w-4 h-4" />}
                  label="AI Configuration"
                  onClick={() => handleSelectTab('settings')}
                />
                {userProfile?.role === 'admin' && (
                  <SidebarItem
                    active={activeTab === 'admin'}
                    icon={<Shield className="w-4 h-4" />}
                    label="Admin Dashboard"
                    onClick={() => handleSelectTab('admin')}
                  />
                )}
              </nav>

              {images.length > 0 && (
                <div className="pt-4 border-t border-slate-200/80 space-y-4 px-1">
                  <header className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                      Metadata Settings
                    </p>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {images.length} {images.length === 1 ? 'file' : 'files'}
                    </span>
                  </header>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 block">Title Length</label>
                    <select
                      value={settings.titleLength}
                      onChange={(e) => setSettings(s => ({ ...s, titleLength: e.target.value }))}
                      className="w-full min-h-[42px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
                    >
                      <option value="20-50">Short (20–50 chars)</option>
                      <option value="20-100">Medium (20–100 chars)</option>
                      <option value="20-200">Long (20–200 chars)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                      <span>Keyword Count</span>
                      <span className="text-indigo-600 font-mono font-bold">{settings.keywordCount || 30}</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="50"
                      step="1"
                      value={settings.keywordCount || 30}
                      onChange={(e) => setSettings(s => ({ ...s, keywordCount: parseInt(e.target.value, 10) || 30 }))}
                      className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
                    />
                    <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                      <span>10 min</span>
                      <span>30 std</span>
                      <span>50 max</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 block">Title Prefix</label>
                    <input
                      type="text"
                      placeholder="e.g. Premium"
                      value={settings.prefix || ''}
                      onChange={(e) => setSettings(s => ({ ...s, prefix: e.target.value }))}
                      className="w-full min-h-[40px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 block">Title Suffix</label>
                    <input
                      type="text"
                      placeholder="e.g. 2025"
                      value={settings.suffix || ''}
                      onChange={(e) => setSettings(s => ({ ...s, suffix: e.target.value }))}
                      className="w-full min-h-[40px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.transparentBackground)}
                      onChange={(e) => setSettings(s => ({ ...s, transparentBackground: e.target.checked }))}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-slate-800 block leading-tight">
                        Transparent Background
                      </span>
                      <span className="text-[9px] text-slate-500 block mt-0.5 leading-snug">
                        Adds &ldquo;transparent&rdquo; to title, removes &ldquo;white background&rdquo; &amp; adds PNG/transparent keywords
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.includeFormatInTitle)}
                      onChange={(e) => setSettings(s => ({ ...s, includeFormatInTitle: e.target.checked }))}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-slate-800 block leading-tight">
                        Include File Format in Title
                      </span>
                      <span className="text-[9px] text-slate-500 block mt-0.5 leading-snug">
                        Adds file format (e.g. EPS Vector, PSD, PNG, JPG) to title when checked
                      </span>
                    </div>
                  </label>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200/80 bg-slate-50/80 space-y-2.5 pb-safe">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold text-slate-500 tracking-wide">Developed By</span>
                <span className="text-xs font-extrabold tracking-tight text-slate-900">SNY247™</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href="https://sny247.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-2.5 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 text-[11px]"
                >
                  <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Website</span>
                </a>
                <a
                  href="https://wa.me/8801618985090"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-2.5 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 text-[11px]"
                >
                  <WhatsappLogo className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
              <a
                href="https://www.youtube.com/channel/UCV6frnsNl3RMtXbCTU57Z2A?sub_confirmation=1"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] px-3 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all shadow-xs flex items-center justify-center gap-2 text-[11px]"
              >
                <YoutubeLogo className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                <span>Subscribe on YouTube</span>
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* Workspace Column (Mobile App Bar + Scrollable Main + Mobile Bottom Tabs) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Mobile Top App Bar */}
        <header className="lg:hidden shrink-0 h-14 px-3 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 flex items-center justify-between gap-2 z-20 pt-safe">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-2 cursor-pointer focus:outline-none min-w-0"
                title="Back to Home"
              >
                <img
                  src="/assets/aistudio/LOGO_SQUIRE_e4988ca5.png"
                  alt="SNYMETADATA Studio icon"
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span className="text-sm font-bold tracking-tight text-slate-900 truncate">
                  {mobileTabLabels[activeTab]}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeTab === 'metadata' && images.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="min-h-[38px] px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                title="Metadata Settings"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              aria-label="Go to Home"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main
          className={cn(
            'flex-1 relative custom-scrollbar',
            activeTab === 'hazeglow'
              ? 'overflow-hidden bg-black'
              : activeTab === 'techbg'
                ? 'overflow-y-auto overflow-x-hidden bg-black'
                : 'overflow-y-auto overflow-x-hidden bg-[#f8fafc]'
          )}
        >
          {(activeTab === 'hazeglow' || hazeglowMounted) && (
            <div
              key={`hazeglow-${studioSessionKey}`}
              className={activeTab === 'hazeglow' ? 'w-full h-full block' : 'hidden'}
            >
              <HazeglowStudio active={activeTab === 'hazeglow'} />
            </div>
          )}

          {(activeTab === 'techbg' || techBgMounted) && (
            <div
              key={`techbg-${studioSessionKey}`}
              className={activeTab === 'techbg' ? 'w-full min-h-full block' : 'hidden'}
            >
              <BgStudio
                geminiApiKey={
                  settings.apiKeys?.find((k) => k.id === settings.activeKeyId && k.provider === 'Gemini')?.key ||
                  settings.apiKeys?.find((k) => k.provider === 'Gemini' && k.key)?.key ||
                  undefined
                }
              />
            </div>
          )}

          <div
            className={cn(
              'max-w-7xl mx-auto p-3.5 sm:p-6 lg:p-12 pb-6 lg:pb-12',
              (activeTab === 'hazeglow' || activeTab === 'techbg') && 'hidden'
            )}
          >
            
              <div className={activeTab === 'metadata' ? 'space-y-5 sm:space-y-6 block' : 'hidden'}>
                  {!serverGeminiConfigured && !settings.apiKeys.some(k => Boolean(k.key?.trim())) && (
                    <div className="bg-amber-50 border border-amber-200 p-3.5 sm:p-4 rounded-2xl flex items-start sm:items-center gap-3 sm:gap-3.5 shadow-xs">
                    <div className="p-2 bg-amber-100 rounded-xl text-amber-700 shrink-0">
                      <Key className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xs font-bold text-amber-900 uppercase tracking-tight">User API Key Required</h3>
                      <p className="text-xs text-amber-700 mt-0.5">
                        Add your own Gemini or Groq API key in{' '}
                        <button onClick={() => setActiveTab('settings')} className="underline font-bold hover:text-amber-900 cursor-pointer">
                          AI Configuration
                        </button>{' '}
                        to analyze uploaded files and generate metadata.
                      </p>
                    </div>
                  </div>
                )}

                {autoSwitchNotice && (
                  <div className="bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-xs text-emerald-800 shadow-xs">
                    <div className="flex items-center gap-2 font-semibold">
                      <Key className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{autoSwitchNotice}</span>
                    </div>
                    <button
                      onClick={() => setAutoSwitchNotice(null)}
                      className="text-emerald-600 hover:text-emerald-800 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}

                {/* Batch Progress Bar */}
                {batchProgress && (
                  <div className="p-3.5 sm:p-4 bg-indigo-50/80 border border-indigo-200/80 rounded-2xl shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <RefreshCw className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                        <span className="font-bold text-indigo-950 shrink-0">
                          {batchProgress.isRateLimited
                            ? 'Cooling down briefly (rate limit)...'
                            : `Analyzing ${batchProgress.completed} of ${batchProgress.total}:`}
                        </span>
                        {!batchProgress.isRateLimited && (
                          <span className="text-indigo-700 font-medium truncate min-w-0">{batchProgress.currentName}</span>
                        )}
                      </div>
                      <span className="font-mono text-indigo-700 font-bold text-xs shrink-0">
                        {Math.round((batchProgress.completed / Math.max(1, batchProgress.total)) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-indigo-200/60 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                        style={{ width: `${(batchProgress.completed / Math.max(1, batchProgress.total)) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* File Upload Progress Bar (when adding more files to existing list) */}
                {uploadProgress && images.length > 0 && (
                  <div className="p-3.5 sm:p-4 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2.5 transition-all">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600 shrink-0" />
                        <span className="font-semibold text-slate-800 truncate">
                          Uploading {uploadProgress.loaded} / {uploadProgress.total}{' '}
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

                {images.length === 0 ? (
                  <div className="space-y-6 sm:space-y-8">
                    <header>
                      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 mb-2">Metadata Generator</h2>
                      <p className="text-slate-600 text-sm sm:text-base max-w-xl">
                        Generate your Assets Metadata for Adobe Stock, Shutterstock, and Freepik.
                      </p>
                    </header>

                    <div 
                      {...getRootProps()} 
                      className={cn(
                        "relative group min-h-[240px] sm:h-[320px] p-5 sm:p-8 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center transition-all duration-200 cursor-pointer bg-white shadow-xs",
                        uploadProgress
                          ? "border-indigo-400 bg-indigo-50/20"
                          : isDragActive 
                            ? "border-indigo-500 bg-indigo-50/40 shadow-lg shadow-indigo-500/10" 
                            : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50/60 hover:shadow-md"
                      )}
                    >
                      <input {...getInputProps()} />
                      {uploadProgress ? (
                        <div className="w-full max-w-xs flex flex-col items-center text-center space-y-4">
                          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                            <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-900">
                              Uploading {uploadProgress.loaded} / {uploadProgress.total}{' '}
                              {uploadProgress.total === 1 ? 'file' : 'files'}...
                            </p>
                            <p className="text-xs font-mono font-semibold text-indigo-600">
                              {Math.round((uploadProgress.loaded / Math.max(1, uploadProgress.total)) * 100)}%
                            </p>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-indigo-600 h-full rounded-full transition-all duration-200 ease-out"
                              style={{ width: `${Math.round((uploadProgress.loaded / Math.max(1, uploadProgress.total)) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-50 group-hover:bg-indigo-100 flex items-center justify-center mb-4 sm:mb-5 transition-all duration-200">
                            <CloudUpload className={cn("w-7 h-7 sm:w-8 sm:h-8 transition-colors duration-200", isDragActive ? "text-indigo-600" : "text-indigo-500")} />
                          </div>
                          <div className="text-center">
                            <p className="text-base sm:text-lg font-bold text-slate-800">Drag & drop stock assets here</p>
                            <p className="text-slate-500 text-xs sm:text-sm mt-1">or <span className="text-indigo-600 font-semibold underline underline-offset-2">browse files</span> from your computer</p>
                          </div>
                          <div className="mt-5 sm:mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            <span>JPEG & PNG</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                            <span>PSD Templates</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                            <span>AI & EPS Vectors</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                            <span>MP4 Videos</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                            <span>Illustrations</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Sticky Action and Filter Bar */}
                    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between sm:sticky sm:top-0 py-2.5 sm:py-3 bg-[#f8fafc]/95 backdrop-blur-md z-10 gap-3 border-b border-slate-200/80">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Metadata Generator</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {images.length} {images.length === 1 ? 'file' : 'files'} ({images.filter(i => i.status === 'completed').length} completed)
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-2.5">
                        {/* Search Input */}
                        <div className="relative w-full sm:w-auto">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input 
                            type="text"
                            placeholder="Search assets..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 pr-3 py-2 min-h-[42px] sm:min-h-0 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 w-full sm:w-44 lg:w-56 shadow-xs"
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                          {/* Batch Action Buttons */}
                          {(() => {
                            const pendingCount = images.filter(
                              i => (i.status === 'idle' || i.status === 'error') && (Boolean(i.preview) || (i.type !== 'Vector' && i.type !== 'Video' && i.type !== 'PSD'))
                            ).length;
                            if (pendingCount === 0) return null;
                            const idleCount = images.filter(i => i.status === 'idle').length;
                            return (
                              <button 
                                type="button"
                                onClick={processBatch}
                                disabled={isProcessingAll}
                                className="col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-0 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                              >
                                {isProcessingAll ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                                {idleCount > 0 ? `Generate All (${pendingCount})` : `Retry Failed (${pendingCount})`}
                              </button>
                            );
                          })()}

                          <div 
                            {...getRootProps()}
                            role="button"
                            tabIndex={0}
                            className="min-h-[42px] sm:min-h-0 px-3 sm:px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <input {...getInputProps()} />
                            <Plus className="w-3.5 h-3.5" />
                            Add More Files
                          </div>

                          <button 
                            type="button"
                            onClick={() => exportCSV('adobe')}
                            className="min-h-[42px] sm:min-h-0 px-3 sm:px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                            title="Export metadata CSV for Adobe Stock / Shutterstock (comma-separated)"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Adobe Stock CSV
                          </button>

                          <button 
                            type="button"
                            onClick={() => exportCSV('freepik')}
                            className="min-h-[42px] sm:min-h-0 px-3 sm:px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                            title="Export metadata CSV for Freepik (semicolon-separated, without quotes)"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Freepik CSV
                          </button>

                          <button 
                            onClick={() => setShowClearConfirm(true)}
                            className="min-h-[42px] sm:min-h-0 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                            title="Clear all assets from this session"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Clear All
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Filter Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                      {(['all', 'Photo', 'Vector', 'PSD', 'Illustration', 'Video'] as const).map((type) => (
                        <button
                          key={type}
                          onClick={() => setFilterType(type)}
                          className={cn(
                            "min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0",
                            filterType === type 
                              ? "bg-slate-900 text-white shadow-xs" 
                              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                          )}
                        >
                          {type === 'all' ? 'All Files' : type === 'PSD' ? 'PSD Files' : `${type}s`}
                          <span className="ml-1.5 text-[10px] opacity-70">
                            ({type === 'all' ? images.length : images.filter(i => i.type === type).length})
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Filtered Assets List or Empty Search Result */}
                    {filteredImages.length === 0 ? (
                      <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
                        <Search className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                        <p className="text-sm font-semibold text-slate-800">No assets match your search</p>
                        <p className="text-xs text-slate-500 mt-1">Try clearing your search query or filter tags.</p>
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden divide-y divide-slate-100 shadow-xs">
                        {filteredImages.map(image => (
                          <MetadataRow 
                            key={image.id} 
                            image={image} 
                            onGenerate={() => generateMetadata(image)}
                            onRemove={() => removeImage(image.id)}
                            onUpdate={(field: keyof ImageMetadata, val: any) => updateMetadata(image.id, field, val)}
                            onSetPreview={(file: File) => setManualPreview(image.id, file)}
                            onCopyKeywords={() => copyKeywords(image.keywords)}
                            onOpenSettings={() => setActiveTab('settings')}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
            </div>

            {(activeTab === 'studio' || studioMounted) && (
              <div key={`studio-${studioSessionKey}`} className={activeTab === 'studio' ? 'block' : 'hidden'}>
                <FreepikConverter />
              </div>
            )}

            {(activeTab === 'filesize' || fileSizeMounted) && (
              <div key={`filesize-${studioSessionKey}`} className={activeTab === 'filesize' ? 'block' : 'hidden'}>
                <FileSizeStudio />
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="max-w-2xl mx-auto space-y-5 sm:space-y-6">
                <header>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-1.5">AI Configuration</h2>
                  <p className="text-sm text-slate-500">Fine-tune how SNYMETADATA analyzes your assets and configure your API keys.</p>
                </header>

                <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-7 space-y-6 sm:space-y-7 shadow-xs">
                  {/* API Management Section */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <header className="min-w-0">
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">API Keys</label>
                        <p className="text-xs text-slate-500 mt-0.5">Gemini &amp; Groq API keys (Unlimited — your own keys, zero app limits)</p>
                      </header>
                      <button 
                        onClick={() => {
                          const id = generateSafeId('key_');
                          setSettings(s => ({ 
                            ...s, 
                            apiKeys: [...s.apiKeys, { id, label: 'Gemini Key', key: '', provider: 'Gemini' }],
                            activeKeyId: id
                          }));
                        }}
                        className="min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Key
                      </button>
                    </div>

                    <div className="space-y-3">
                      {settings.apiKeys.length === 0 && (
                        <div className="p-4 border border-indigo-200 rounded-2xl bg-indigo-50/40 space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                              <Key className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900">Quick Setup: Paste Your API Key</p>
                              <p className="text-[11px] text-slate-600">Enter your Gemini or Groq API key below to start generating metadata immediately.</p>
                            </div>
                          </div>
                          <input
                            type="password"
                            placeholder="Paste Gemini (AIzaSy...) or Groq (gsk_...) API key here"
                            value=""
                            onChange={(e) => {
                              const cleaned = e.target.value.trim();
                              if (!cleaned) return;
                              const detectedProvider = cleaned.startsWith('gsk_') ? 'Groq' : 'Gemini';
                              const id = generateSafeId('key_');
                              setSettings(s => ({
                                ...s,
                                apiKeys: [
                                  ...s.apiKeys,
                                  { id, label: detectedProvider === 'Groq' ? 'Groq Key' : 'Gemini Key', key: cleaned, provider: detectedProvider }
                                ],
                                activeKeyId: id
                              }));
                            }}
                            className="w-full min-h-[42px] sm:min-h-0 bg-white border border-indigo-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 font-mono shadow-xs"
                          />
                        </div>
                      )}
                      
                      {settings.apiKeys.map((entry) => (
                        <div key={entry.id} className={cn(
                          "p-3.5 sm:p-4 rounded-2xl border transition-all space-y-3",
                          settings.activeKeyId === entry.id ? "bg-indigo-50/40 border-indigo-200" : "bg-slate-50/60 border-slate-200"
                        )}>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <button 
                                onClick={() => setSettings(s => ({ ...s, activeKeyId: entry.id }))}
                                className={cn(
                                  "w-5 h-5 sm:w-4 sm:h-4 rounded-full border flex items-center justify-center transition-all cursor-pointer shrink-0",
                                  settings.activeKeyId === entry.id ? "border-indigo-600 bg-indigo-600" : "border-slate-300 bg-white"
                                )}
                              >
                                {settings.activeKeyId === entry.id && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                              </button>
                              <input 
                                value={entry.label}
                                onChange={(e) => {
                                  const newKeys = settings.apiKeys.map(k => k.id === entry.id ? { ...k, label: e.target.value } : k);
                                  setSettings(s => ({ ...s, apiKeys: newKeys }));
                                }}
                                className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none border-b border-transparent focus:border-slate-400 min-w-0 flex-1 sm:flex-none sm:w-36"
                              />
                              {settings.activeKeyId === entry.id && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200 shrink-0">
                                  Active
                                </span>
                              )}
                            </div>
                            <button 
                              onClick={() => {
                                const newKeys = settings.apiKeys.filter(k => k.id !== entry.id);
                                setSettings(s => ({ 
                                  ...s, 
                                  apiKeys: newKeys,
                                  activeKeyId: s.activeKeyId === entry.id ? (newKeys[0]?.id || null) : s.activeKeyId
                                }));
                              }}
                              className="p-2 sm:p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                              title="Delete API Key"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                            <select 
                              value={entry.provider}
                              onChange={(e) => {
                                const newKeys = settings.apiKeys.map(k => k.id === entry.id ? { ...k, provider: e.target.value as any } : k);
                                setSettings(s => ({ ...s, apiKeys: newKeys }));
                              }}
                              className="min-h-[42px] sm:min-h-0 bg-white border border-slate-200 rounded-lg px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
                            >
                              <option value="Gemini">Gemini</option>
                              <option value="Groq">Groq</option>
                            </select>
                            <div className="flex-1 relative min-w-0">
                              <input 
                                type={visibleKeyIds[entry.id] ? "text" : "password"}
                                placeholder={entry.provider === 'Groq' ? "gsk_..." : "AIzaSy..."}
                                value={entry.key}
                                onChange={(e) => {
                                  const cleaned = e.target.value.trim();
                                  const autoProvider = cleaned.startsWith('gsk_')
                                    ? 'Groq'
                                    : cleaned.startsWith('AIza')
                                      ? 'Gemini'
                                      : entry.provider;
                                  const newKeys = settings.apiKeys.map(k => k.id === entry.id ? { ...k, key: cleaned, provider: autoProvider } : k);
                                  setSettings(s => ({ ...s, apiKeys: newKeys, activeKeyId: s.activeKeyId || entry.id }));
                                }}
                                className="w-full min-h-[42px] sm:min-h-0 bg-white border border-slate-200 rounded-lg pl-3 pr-10 py-2 sm:py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                              />
                              <button
                                type="button"
                                onClick={() => setVisibleKeyIds(prev => ({ ...prev, [entry.id]: !prev[entry.id] }))}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                                title={visibleKeyIds[entry.id] ? "Hide API Key" : "Show API Key"}
                              >
                                {visibleKeyIds[entry.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* AI Model Selection */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block">
                        Model Selection
                      </label>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Recommended saves tokens
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">
                          Gemini Model
                        </label>
                        <select
                          value={settings.geminiModel || 'gemini-3.1-flash-lite'}
                          onChange={(e) => setSettings(s => ({ ...s, geminiModel: e.target.value as any }))}
                          className="w-full min-h-[42px] sm:min-h-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
                        >
                          <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Recommended)</option>
                          <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Higher Token Use)</option>
                        </select>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Flash Lite uses minimum tokens for 200–300+ free batch files.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">
                          Groq Vision Model
                        </label>
                        <select
                          value={settings.groqModel || 'auto'}
                          onChange={(e) => setSettings(s => ({ ...s, groqModel: e.target.value }))}
                          className="w-full min-h-[42px] sm:min-h-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
                        >
                          <option value="auto">Auto Recommended (High Limit First)</option>
                          <option value="meta-llama/llama-4-scout-17b-16e-instruct">Llama 4 Scout 17B Vision (High Limit)</option>
                          <option value="meta-llama/llama-4-maverick-17b-128e-instruct">Llama 4 Maverick 17B Vision</option>
                          <option value="qwen/qwen3.8-27b">Qwen 3.8 27B Vision (7K ITPM Cap)</option>
                          <option value="meta-models/muse-spark-open">Muse Spark Open Vision</option>
                        </select>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Auto picks high-TPM Llama 4 Scout before low-ITPM models.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Batch Processing Mode */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block">
                      Batch Processing Mode
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setSettings(s => ({ ...s, batchSpeed: 'safe' }))}
                        className={cn(
                          "p-3 rounded-xl border text-left transition-all cursor-pointer",
                          (settings.batchSpeed || 'safe') === 'safe'
                            ? "bg-indigo-50 border-indigo-300 ring-1 ring-indigo-200"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-slate-900">Safe Mode (Recommended)</span>
                          {(settings.batchSpeed || 'safe') === 'safe' && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Balanced concurrency with automatic retry &amp; queue recovery to minimize upstream API bursts.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSettings(s => ({ ...s, batchSpeed: 'turbo' }))}
                        className={cn(
                          "p-3 rounded-xl border text-left transition-all cursor-pointer",
                          settings.batchSpeed === 'turbo'
                            ? "bg-indigo-50 border-indigo-300 ring-1 ring-indigo-200"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-slate-900">Turbo Mode</span>
                          {settings.batchSpeed === 'turbo' && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Maximum parallel speed across your configured API keys.
                        </p>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-4 border-t border-slate-100">
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Negative Keywords</label>
                    <textarea 
                      placeholder="Exclude terms like: blur, noisy, low-quality"
                      value={settings.negativeKeywords}
                      onChange={(e) => setSettings(s => ({ ...s, negativeKeywords: e.target.value }))}
                      className="w-full h-20 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 resize-none focus:outline-none focus:border-indigo-500 shadow-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admin' && userProfile?.role === 'admin' && (
              <div>
                <AdminPanel />
              </div>
            )}

          </div>
        </main>

        {/* Mobile Bottom App Navigation Bar */}
        <nav
          aria-label="Mobile Studio Navigation"
          className="lg:hidden shrink-0 bg-white/95 backdrop-blur-xl border-t border-slate-200/80 px-1.5 pt-1 pb-safe z-20"
        >
          <div className="grid grid-cols-6 gap-0.5">
            <button
              type="button"
              onClick={() => handleSelectTab('metadata')}
              className={cn(
                "relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer px-0.5",
                activeTab === 'metadata'
                  ? "text-indigo-700 bg-indigo-50/80 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Tag className={cn("w-4 h-4", activeTab === 'metadata' ? "text-indigo-600" : "text-slate-400")} />
              <span className="truncate max-w-full whitespace-nowrap">Metadata</span>
              {images.length > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-indigo-600 text-white text-[9px] font-mono font-bold flex items-center justify-center">
                  {images.length > 99 ? '99+' : images.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('studio')}
              className={cn(
                "min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer px-0.5",
                activeTab === 'studio'
                  ? "text-indigo-700 bg-indigo-50/80 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Layers className={cn("w-4 h-4", activeTab === 'studio' ? "text-indigo-600" : "text-slate-400")} />
              <span className="truncate max-w-full whitespace-nowrap">PSD Zip</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('techbg')}
              className={cn(
                "min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer px-0.5",
                activeTab === 'techbg'
                  ? "text-indigo-700 bg-indigo-50/80 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Cpu className={cn("w-4 h-4", activeTab === 'techbg' ? "text-indigo-600" : "text-slate-400")} />
              <span className="truncate max-w-full whitespace-nowrap">Generative Background</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('hazeglow')}
              className={cn(
                "min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer px-0.5",
                activeTab === 'hazeglow'
                  ? "text-indigo-700 bg-indigo-50/80 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <SunHorizon className={cn("w-4 h-4", activeTab === 'hazeglow' ? "text-indigo-600" : "text-slate-400")} />
              <span className="truncate max-w-full whitespace-nowrap">Soft Diffusion Mesh</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('filesize')}
              className={cn(
                "min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer px-1",
                activeTab === 'filesize'
                  ? "text-indigo-700 bg-indigo-50/80 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <HardDrive className={cn("w-4 h-4", activeTab === 'filesize' ? "text-indigo-600" : "text-slate-400")} />
              <span className="truncate max-w-full">File Size</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('settings')}
              className={cn(
                "min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer px-1",
                activeTab === 'settings'
                  ? "text-indigo-700 bg-indigo-50/80 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Settings className={cn("w-4 h-4", activeTab === 'settings' ? "text-indigo-600" : "text-slate-400")} />
              <span className="truncate max-w-full">AI Config</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
    </>
  );
}

function SidebarItem({ active, icon, label, count, onClick }: { active: boolean, icon: ReactNode, label: string, count?: number, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-150 cursor-pointer group text-xs",
        active 
          ? "bg-indigo-50 text-indigo-700 font-bold ring-1 ring-indigo-200/80 shadow-xs" 
          : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 font-medium"
      )}
    >
      <div className="flex items-center gap-3">
        <div className={cn("transition-transform duration-200", active ? "text-indigo-600 scale-105" : "text-slate-400 group-hover:text-slate-600")}>
          {icon}
        </div>
        <span className="tracking-tight">{label}</span>
      </div>
      {count !== undefined && count > 0 && (
        <span className={cn(
          "text-[9px] px-1.5 py-0.5 rounded-md font-mono font-bold",
          active ? "bg-indigo-200/80 text-indigo-900" : "bg-slate-200/80 text-slate-600"
        )}>
          {count}
        </span>
      )}
    </button>
  );
}


const MetadataRow = React.memo(function MetadataRow({ 
  image, 
  onGenerate, 
  onRemove, 
  onUpdate,
  onSetPreview,
  onCopyKeywords,
  onOpenSettings
}: any) {
  const [copied, setCopied] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Maintain local state for snappy, zero-lag typing
  const [localTitle, setLocalTitle] = useState(image.title || "");
  const [localDescription, setLocalDescription] = useState(image.description || "");

  // Keep local state synchronized with incoming prop updates (e.g., when AI generation completes)
  React.useEffect(() => {
    setLocalTitle(image.title || "");
  }, [image.title]);

  React.useEffect(() => {
    setLocalDescription(image.description || "");
  }, [image.description]);

  const handleCopy = () => {
    onCopyKeywords();
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  const handlePreviewUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && (!file.type || file.type.startsWith('image/'))) {
      onSetPreview(file);
    }
  };

  const handleTitleBlur = () => {
    if (localTitle !== image.title) {
      onUpdate('title', localTitle);
    }
  };

  const handleDescriptionBlur = () => {
    if (localDescription !== image.description) {
      onUpdate('description', localDescription);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="hover:bg-slate-50/70 transition-colors group relative bg-white"
    >
      <div className="flex flex-col lg:flex-row items-center p-3.5 sm:p-5 gap-3.5 sm:gap-5">
        <div className="w-full lg:w-48 relative h-44 sm:h-48 lg:h-36 bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden shadow-xs shrink-0">
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handlePreviewUpload}
            accept="image/*"
            className="hidden"
          />
          
          {image.preview ? (
            <div className={cn("relative w-full h-full", (image.type === 'Vector' || image.type === 'PSD') ? "bg-white" : "bg-slate-100")}>
              <img
                src={image.preview}
                alt={image.title || image.fileName || image.file?.name || `${image.type || 'Stock'} asset preview`}
                className={cn(
                  "w-full h-full",
                  (image.type === 'Vector' || image.type === 'PSD') ? "object-contain p-1.5" : "object-cover"
                )}
              />
              {(image.type === 'Vector' || image.type === 'Video' || image.type === 'PSD') && (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-2 right-2 p-2 sm:p-1.5 bg-slate-900/75 hover:bg-slate-900 text-white rounded-lg opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity backdrop-blur-sm cursor-pointer shadow-xs"
                  title="Change Preview Image"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-full flex flex-col items-center justify-center bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors group/preview cursor-pointer"
            >
              {image.type === 'Video' ? (
                <VideoIcon className="w-7 h-7 mb-1 text-indigo-500 group-hover/preview:scale-110 transition-transform" />
              ) : image.type === 'PSD' ? (
                <Layers className="w-7 h-7 mb-1 text-indigo-500 group-hover/preview:scale-110 transition-transform" />
              ) : (
                <Key className="w-7 h-7 mb-1 text-amber-500 group-hover/preview:scale-110 transition-transform" />
              )}
              <span className="text-[10px] font-bold uppercase text-slate-700">
                {image.type === 'Video' ? 'Video File' : image.type === 'PSD' ? 'Adobe PSD' : 'EPS/AI Vector'}
              </span>
              <p className="text-[9px] px-3 text-center mt-1.5 leading-tight text-indigo-600 font-bold uppercase">
                + Upload JPG Preview
              </p>
            </button>
          )}
          
          {image.preview && (image.type === 'Video' || image.type === 'PSD' || (image.type === 'Vector' && !(image.fileName || image.file?.name || '').toLowerCase().endsWith('.svg'))) && (
            <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-emerald-600/90 backdrop-blur-sm rounded text-[8px] font-bold text-white flex items-center gap-1 shadow-xs">
              <Check className="w-2.5 h-2.5" /> PREVIEW READY
            </div>
          )}

          <div className="absolute top-2 left-2 flex flex-col gap-1">
            <span className={cn(
              "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider backdrop-blur-sm text-white shadow-xs",
              image.status === 'completed' && "bg-emerald-600",
              image.status === 'processing' && "bg-indigo-600 animate-pulse",
              image.status === 'idle' && "bg-slate-700",
              image.status === 'error' && "bg-rose-600",
            )}>
              {image.status}
            </span>
            <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider backdrop-blur-sm bg-slate-900/70 text-white">
              {image.type}
            </span>
          </div>

          <button 
            onClick={onRemove}
            className="absolute top-2 right-2 p-2 sm:p-1.5 bg-white/90 hover:bg-rose-600 hover:text-white text-slate-600 rounded-lg backdrop-blur-sm transition-all cursor-pointer border border-slate-200/80 shadow-xs"
            title="Remove asset"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 w-full min-w-0">
          {image.status === 'idle' || image.status === 'error' ? (
            <div className="h-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 sm:p-4 bg-slate-50/80 rounded-xl border border-slate-200/80">
              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div className="text-left min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 truncate">{image.fileName || image.file?.name || 'Asset'}</p>
                  {!image.preview && (image.type === 'Vector' || image.type === 'Video' || image.type === 'PSD') ? (
                    <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wide flex items-center gap-1 mt-0.5">
                      <AlertCircle className="w-3 h-3 shrink-0" /> Preview Image Required for AI
                    </p>
                  ) : image.status === 'error' ? (
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <p className="text-[10px] text-rose-600 font-semibold tracking-wide flex items-start gap-1 break-words">
                        <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" /> <span>{image.error || 'Generation Error'}</span>
                      </p>
                      {/api key/i.test(image.error || '') && onOpenSettings && (
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                        >
                          Open AI Configuration
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-500 font-medium tracking-wide mt-0.5">Ready for metadata generation</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button 
                  onClick={onGenerate}
                  disabled={!image.preview && (image.type === 'Vector' || image.type === 'Video' || image.type === 'PSD')}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Analyze AI
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block text-left">
                    Title (Optimized)
                  </label>
                  <input 
                    type="text" 
                    value={localTitle}
                    onChange={(e) => setLocalTitle(e.target.value)}
                    onBlur={handleTitleBlur}
                    disabled={image.status === 'processing'}
                    placeholder="Generating title..."
                    className="w-full text-xs font-bold text-slate-900 bg-transparent border-b border-slate-200 hover:border-slate-300 focus:border-indigo-600 focus:outline-none transition-all pb-1 placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block text-left">
                    Description
                  </label>
                  <textarea 
                     value={localDescription}
                     onChange={(e) => setLocalDescription(e.target.value)}
                     onBlur={handleDescriptionBlur}
                     disabled={image.status === 'processing'}
                     rows={2}
                     placeholder="Analyzing visual details..."
                     className="w-full text-xs text-slate-600 bg-transparent border-b border-slate-200 hover:border-slate-300 focus:border-indigo-600 focus:outline-none transition-all resize-none placeholder:text-slate-400 leading-relaxed"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block text-left">
                    Keywords ({(Array.isArray(image.keywords) ? image.keywords : []).length})
                  </label>
                  {(Array.isArray(image.keywords) ? image.keywords : []).length > 0 && (
                    <button 
                      onClick={handleCopy}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      {copied ? 'Copied!' : 'Copy Keywords'}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1 custom-scrollbar">
                  {image.status === 'processing' ? (
                    <div className="w-full flex gap-1.5">
                      {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-5 w-16 bg-slate-100 animate-pulse rounded-md" />)}
                    </div>
                  ) : (
                    (Array.isArray(image.keywords) ? image.keywords : []).map((kw: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-md text-[10px] font-medium border border-slate-200/60 transition-colors">
                        {kw}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {image.status === 'processing' && (
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-indigo-100 overflow-hidden">
          <div className="h-full bg-indigo-600 w-1/3 animate-[shimmer_2s_infinite_linear]"></div>
        </div>
      )}
    </motion.div>
  );
}, (prevProps, nextProps) => {
  const prevKw = Array.isArray(prevProps.image.keywords) ? prevProps.image.keywords : [];
  const nextKw = Array.isArray(nextProps.image.keywords) ? nextProps.image.keywords : [];
  if (prevKw.length !== nextKw.length) return false;
  for (let i = 0; i < prevKw.length; i++) {
    if (prevKw[i] !== nextKw[i]) return false;
  }
  return (
    prevProps.image.id === nextProps.image.id &&
    prevProps.image.status === nextProps.image.status &&
    prevProps.image.title === nextProps.image.title &&
    prevProps.image.description === nextProps.image.description &&
    prevProps.image.preview === nextProps.image.preview &&
    prevProps.image.error === nextProps.image.error
  );
});
