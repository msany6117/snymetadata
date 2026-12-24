import type { GenerationSettings, ApiKeyEntry, AssetType } from "../types";
import { compressImage } from "../lib/utils";
import { getApiUrl } from "./dbService";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clampKeywordCount(val: unknown): number {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(1, Math.min(60, Math.round(num))) : 30;
}

function cleanSafeStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, maxLen) : '';
}

function hashTokenId(raw: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
}

function setBoundedMap<V>(map: Map<string, V>, key: string, value: V, maxSize = 64) {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= maxSize) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

function getFormatLabel(fileExtension?: string, assetType: AssetType = 'Photo', isTransparent = false): { extUpper: string; phrase: string } {
  const ext = (typeof fileExtension === 'string' ? fileExtension : '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
  const extUpper = ext.toUpperCase();
  if (ext === 'psd' || assetType === 'PSD') {
    return {
      extUpper: 'PSD',
      phrase: isTransparent ? 'transparent layered PSD template' : 'layered PSD Photoshop template',
    };
  }
  if (ext === 'eps') return { extUpper: 'EPS', phrase: 'EPS vector template or illustration' };
  if (ext === 'ai') return { extUpper: 'AI', phrase: 'AI vector template or illustration' };
  if (ext === 'svg') return { extUpper: 'SVG', phrase: 'SVG vector graphic or icon' };
  if (ext === 'pdf') return { extUpper: 'PDF', phrase: 'PDF print or vector design' };
  if (ext === 'png') return { extUpper: 'PNG', phrase: isTransparent ? 'transparent PNG cutout/graphic' : 'PNG graphic asset' };
  if (ext === 'jpg' || ext === 'jpeg') {
    return { extUpper: 'JPG', phrase: assetType === 'Illustration' ? 'JPG illustration' : assetType === 'Vector' ? 'JPG vector graphic' : 'JPG raster asset' };
  }
  if (ext === 'webp') return { extUpper: 'WEBP', phrase: isTransparent ? 'transparent WebP graphic' : 'WebP raster asset' };
  if (['mp4', 'mov', 'avi', 'mkv', 'webm', 'mpg'].includes(ext)) return { extUpper: extUpper || 'MP4', phrase: `${extUpper || 'MP4'} stock video` };
  if (assetType === 'Vector') return { extUpper: 'VECTOR', phrase: 'vector illustration or design' };
  if (assetType === 'Illustration') return { extUpper: 'ILLUSTRATION', phrase: 'digital illustration' };
  if (assetType === 'Video') return { extUpper: 'VIDEO', phrase: 'stock video footage' };
  return { extUpper: extUpper || 'IMAGE', phrase: 'stock visual asset' };
}

export function buildSeoPrompt(settings: GenerationSettings, assetType: AssetType = 'Photo', fileExtension?: string): string {
  const platform = cleanSafeStr(settings?.platform, 40) || 'Adobe Stock';
  const titleLength = cleanSafeStr(settings?.titleLength, 20) || '20-200';
  const keywordCount = clampKeywordCount(settings?.keywordCount);
  const isTransparent = Boolean(settings?.transparentBackground);
  const includeFormat = Boolean(settings?.includeFormatInTitle);
  const { extUpper } = getFormatLabel(fileExtension, assetType, isTransparent);

  const isShortTitle = titleLength === '20-50';
  const targetLen = isShortTitle
    ? '38-50 chars (compact yet complete with Style + Subject + Asset Type)'
    : titleLength === '20-100'
      ? '75-100 chars (minimum 65 chars, complete commercial phrase)'
      : '115-175 chars (minimum 95 chars, rich and complete commercial phrase — never short or vague)';

  const assetContext =
    assetType === 'Photo'
      ? `UploadedFile=Raster(${extUpper || 'IMAGE'}) — inspect the visual closely first to determine its true commercial category (Poster, Flyer, Banner, Brochure, Social Media Post, Vector Illustration, Icon Set, Silhouette, Seamless Pattern, Abstract Background, 3D Render/Illustration, Logo, Mockup, Isolated Cutout, or Photograph). Never label an illustration, graphic template, 3D render, or background as a "photo".`
      : `AssetCategory=${assetType}${extUpper ? ` (${extUpper})` : ''} — inspect the visual closely to identify the exact commercial product/concept (Poster, Flyer, Banner, Brochure, Social Media Post, Vector Illustration, Icon Set, Silhouette, Seamless Pattern, Abstract Background, 3D Illustration, Logo, Mockup, Cutout, or Video Footage).`;

  const formatHint =
    includeFormat && extUpper && !['PHOTO', 'ILLUSTRATION', 'VIDEO', 'IMAGE'].includes(extUpper)
      ? `Format Context: Naturally include "${extUpper}"${
          ['EPS', 'AI', 'SVG', 'PDF'].includes(extUpper)
            ? ` (e.g. "${extUpper} Vector")`
            : extUpper === 'PSD'
              ? ` (e.g. "PSD Template")`
              : extUpper === 'PNG' && isTransparent
                ? ` (e.g. "Transparent PNG")`
                : ''
        } in the title.`
      : includeFormat && assetType === 'Vector'
        ? `Format Context: Include "Vector" in the title.`
        : `Format Context: Strictly NO file extensions (no ${extUpper}, JPG, JPEG, PNG, EPS, AI, SVG, PSD, PDF, WEBP, MP4) in the title.`;

  const transparentRule = isTransparent
    ? isShortTitle
      ? `Background: Include "transparent" in the title; strictly forbid "white background" or "on white".`
      : `Background: Include "isolated on transparent background" in the title; strictly forbid "white background" or "on white".`
    : `Background: Mention "transparent background" only if clearly an isolated transparent/alpha cutout.`;

  const promptPrefix = cleanSafeStr(settings?.prefix, 60).replace(/"/g, "'");
  const promptSuffix = cleanSafeStr(settings?.suffix, 60).replace(/"/g, "'");
  const promptNegative = cleanSafeStr(settings?.negativeKeywords, 400);

  return `You are an expert ${platform} SEO strategist and visual analyst. Return ONLY valid JSON {"title","description","keywords"}.
${assetContext}
Target Title Length: ${targetLen}. Exact Keywords Count: ${keywordCount}.

VISUAL OBSERVATION FIRST (STRICT):
- Carefully examine what is actually visible in this specific image: physical materials & surface textures (wood, metal, paper, fabric, glass, stone, distressed grunge, smooth vector, etc.), color palette, lighting & mood (warm, moody, bright studio, dramatic shadow, flat shading, neon, monochrome, etc.), shapes/composition, and true visual style (such as vintage, rustic, industrial, retro, classic, hand-drawn, watercolor, photorealistic, flat, 3D, isometric, geometric, minimalist, or contemporary).
- NEVER assume, guess, or default to generic style buzzwords (like "Modern", "Luxury", "Futuristic", or "Corporate") if they do not genuinely match what is visible. Never invent objects, materials, or adjectives absent from the image.

TITLE RULES:
- Write a clear, natural, search-optimized commercial stock title tailored for buyers on ${platform}, Shutterstock, Freepik, and Pngtree.
- Smoothly combine ONLY visually accurate elements:
  1) Authentic Observed Style & Visual Context (matching the real aesthetic, material, texture, or lighting seen in the image)
  2) Actual Subject / Theme / Commercial Purpose
  3) Explicit Asset Type / Product Concept (Poster, Flyer, Banner, Brochure, Social Media Post, Vector Illustration, Icon Set, Silhouette, Seamless Pattern, Abstract Background, 3D Illustration, Logo, Mockup, Isolated Cutout, Photograph, etc.)
- Do NOT merely copy inner text/headlines from a design, and do NOT write bare object-color captions (e.g., avoid just "Yellow Moon" or "Red Box"). Express the complete commercial product, observed visual character, and buyer purpose.
- ${formatHint}
- ${transparentRule}${promptPrefix ? `\n- Prefix: Start title with "${promptPrefix}".` : ''}${promptSuffix ? `\n- Suffix: End title with "${promptSuffix}".` : ''}

DESCRIPTION RULE:
- Write 1 accurate, concise commercial sentence describing the observed subject, real materials/textures/lighting/style, product concept, and practical buyer use-cases.

KEYWORDS RULES:
- Output EXACTLY ${keywordCount} unique, high-volume buyer search tags ordered by commercial relevance, grounded strictly in what the image actually depicts.
- Cover all 5 buyer search dimensions without inventing unverified styles:
  1) Asset Type / Product (matching the real asset format/category)
  2) Observed Subject / Theme / Industry
  3) Observed Visual Style, Material, Texture, Color & Lighting (only traits genuinely visible)
  4) Commercial Use-Cases (relevant applications such as print template, branding, web banner, packaging, editorial, UI, etc.)
  5) Buyer technical/format terms (e.g., copy space or commercial if photo; editable, layered, scalable if graphic/template${
    extUpper && !['PHOTO', 'ILLUSTRATION', 'VIDEO', 'IMAGE'].includes(extUpper)
      ? `, ${extUpper.toLowerCase()}`
      : ''
  }).${
    isTransparent
      ? '\n- Must include "transparent", "transparent background", "png", "isolated", "cutout", "no background"; NEVER include "white background" or "on white".'
      : ''
  }
- No duplicates, filler spam, or inaccurate adjectives.${promptNegative ? ` Strictly exclude banned terms: ${promptNegative}.` : ''}`;
}

interface KeyRateState {
  cooldownUntil: number;
  isDailyQuota: boolean;
  tokens: number;
  maxTokens: number;
  refillIntervalMs: number;
  lastRefillAt: number;
  queueTail: Promise<void>;
}

const keyRateStates = new Map<string, KeyRateState>();

function getKeyTokenId(entry: ApiKeyEntry): string {
  const raw = entry.key.trim();
  return raw ? hashTokenId(raw) : entry.id;
}

function getOrCreateKeyRateState(entry: ApiKeyEntry, batchSpeed: 'safe' | 'turbo' = 'safe'): KeyRateState {
  const tokenId = getKeyTokenId(entry);
  let state = keyRateStates.get(tokenId);
  const isGroq = entry.provider === 'Groq' || entry.key.trim().startsWith('gsk_');
  const defaultMax = isGroq ? 4 : 2;
  const defaultRefill = isGroq ? (batchSpeed === 'turbo' ? 900 : 1350) : (batchSpeed === 'turbo' ? 1400 : 2200);

  if (!state) {
    state = {
      cooldownUntil: 0,
      isDailyQuota: false,
      tokens: defaultMax,
      maxTokens: defaultMax,
      refillIntervalMs: defaultRefill,
      lastRefillAt: Date.now(),
      queueTail: Promise.resolve(),
    };
    setBoundedMap(keyRateStates, tokenId, state, 64);
  }
  return state;
}

async function waitForKeySlot(entry: ApiKeyEntry, batchSpeed: 'safe' | 'turbo' = 'safe'): Promise<void> {
  const state = getOrCreateKeyRateState(entry, batchSpeed);
  const nowCheck = Date.now();
  const remainingCooldown = state.cooldownUntil - nowCheck;

  if (remainingCooldown > 2500 || (state.isDailyQuota && remainingCooldown > 0)) {
    const label = state.isDailyQuota
      ? "Daily quota reached on this API key. Please add another key or try again later."
      : `Rate limit cooldown active (retry in ${Math.ceil(remainingCooldown / 1000)}s).`;
    const rateErr = new Error(label) as Error & {
      status?: number;
      upstreamStatus?: number;
      retryAfterMs?: number;
      isDailyQuota?: boolean;
    };
    rateErr.status = 429;
    rateErr.upstreamStatus = 429;
    rateErr.retryAfterMs = Math.max(1000, remainingCooldown);
    rateErr.isDailyQuota = state.isDailyQuota;
    throw rateErr;
  }

  const nextOp = state.queueTail.then(async () => {
    const now = Date.now();
    if (state.cooldownUntil > now) {
      const waitCooldown = Math.min(2500, state.cooldownUntil - now);
      await new Promise((r) => setTimeout(r, waitCooldown));
    }

    const afterCooldown = Date.now();
    const elapsed = Math.max(0, afterCooldown - state.lastRefillAt);
    if (elapsed >= state.refillIntervalMs) {
      const gained = Math.floor(elapsed / state.refillIntervalMs);
      state.tokens = Math.min(state.maxTokens, state.tokens + gained);
      state.lastRefillAt = afterCooldown - (elapsed % state.refillIntervalMs);
    }

    if (state.tokens >= 1) {
      state.tokens -= 1;
      return;
    }

    const waitMs = Math.min(state.refillIntervalMs, Math.max(50, state.refillIntervalMs - (Date.now() - state.lastRefillAt)));
    await new Promise((r) => setTimeout(r, waitMs));
    state.lastRefillAt = Date.now();
    state.tokens = Math.max(0, state.tokens - 1);
  });

  state.queueTail = nextOp.catch(() => {});
  return nextOp;
}

export function isApiKeyHealthy(entry: ApiKeyEntry): boolean {
  if (!entry?.key?.trim()) return false;
  const state = keyRateStates.get(getKeyTokenId(entry));
  return !state || Date.now() >= state.cooldownUntil;
}

export function getHealthyApiKeys(keys: ApiKeyEntry[]): ApiKeyEntry[] {
  const valid = (keys || []).filter((k) => Boolean(k?.key?.trim()));
  if (valid.length === 0) return [];
  const healthy = valid.filter(isApiKeyHealthy);
  return healthy.length > 0 ? healthy : valid;
}

function markKeyCooldown(entry: ApiKeyEntry, durationMs: number) {
  const state = getOrCreateKeyRateState(entry);
  state.isDailyQuota = false;
  state.cooldownUntil = Math.max(state.cooldownUntil, Date.now() + durationMs);
}

function getKeyCooldownUntil(entry: ApiKeyEntry): number {
  return keyRateStates.get(getKeyTokenId(entry))?.cooldownUntil || 0;
}

function recordKeyRateLimit(entry: ApiKeyEntry, errMessage: string): { pauseMs: number; isDailyQuota: boolean } {
  const state = getOrCreateKeyRateState(entry);
  const isGroq = entry.provider === 'Groq' || entry.key.trim().startsWith('gsk_');
  const isDailyQuota = /quota.*per\s*day|requests\s*per\s*day|exceeded your current quota.*daily/i.test(errMessage);
  const retrySecMatch = errMessage.match(/retry\s+in\s+([\d.]+)\s*s/i);
  const hintedMs = retrySecMatch ? Math.ceil(Number(retrySecMatch[1]) * 1000) + 600 : 0;

  if (isDailyQuota) {
    state.isDailyQuota = true;
    state.cooldownUntil = Date.now() + 2 * 60 * 1000;
    state.tokens = 0;
    return { pauseMs: 2 * 60 * 1000, isDailyQuota: true };
  }

  state.isDailyQuota = false;
  // Smoothly adapt this key's pace strictly below free-tier RPM so remaining batch files finish with 0 errors
  state.maxTokens = isGroq ? 2 : 1;
  state.tokens = 0;
  state.refillIntervalMs = isGroq
    ? Math.max(state.refillIntervalMs, 2600)
    : Math.max(state.refillIntervalMs, 4200);
  state.lastRefillAt = Date.now();

  const pauseMs = Math.min(45000, Math.max(4500, hintedMs || 6500));
  state.cooldownUntil = Date.now() + pauseMs;
  return { pauseMs, isDailyQuota: false };
}

function clearKeyCooldown(entry: ApiKeyEntry) {
  const state = keyRateStates.get(getKeyTokenId(entry));
  if (state) {
    state.cooldownUntil = 0;
    state.isDailyQuota = false;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err: any) {
    if (err?.name === "AbortError") {
      const timeoutErr = new Error("Request timed out under load. Switching to next available key or retrying...") as Error & { status?: number };
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateMetadata(
  base64Image: string,
  settings: GenerationSettings,
  activeKey: ApiKeyEntry | null,
  assetType: AssetType = 'Photo',
  fileExtension?: string,
  onAutoSwitchKey?: (switchedKey: ApiKeyEntry, shouldPersist: boolean) => void
): Promise<{ title: string; description: string; keywords: string[]; usedKeyId?: string }> {
  
  if (typeof base64Image !== 'string' || !base64Image.trim()) {
    throw new Error("Could not encode image preview for AI analysis. Please attach a valid JPG or PNG preview.");
  }
  let optimizedBase64 = base64Image;
  const isCompactRasterDataUrl = /^data:image\/(jpeg|png|webp);base64,/i.test(base64Image) && base64Image.length < 90000;
  if (!isCompactRasterDataUrl) {
    try {
      const compressed = await compressImage(base64Image, 160, 160, 0.42);
      if (compressed) {
        optimizedBase64 = compressed;
      }
    } catch (err) {
      console.warn("Failed to compress image for AI service, sending original:", err);
    }
  }

  if (!/^data:image\/(jpeg|png|webp|heic|heif);base64,[A-Za-z0-9+/=]{16,}/i.test(optimizedBase64)) {
    throw new Error("Could not encode image preview for AI analysis. Please attach a valid JPG or PNG preview.");
  }

  // Build deduplicated list of ALL user-configured keys (Gemini + Groq)
  const allValidEntries: ApiKeyEntry[] = [];
  const seenKeys = new Set<string>();
  const addEntry = (entry: ApiKeyEntry | null | undefined) => {
    const trimmed = entry?.key?.trim();
    if (!trimmed || seenKeys.has(trimmed)) return;
    seenKeys.add(trimmed);
    const inferredProvider = trimmed.startsWith('gsk_') ? 'Groq' : trimmed.startsWith('AIza') ? 'Gemini' : entry!.provider;
    allValidEntries.push({ ...entry!, key: trimmed, provider: inferredProvider });
  };

  addEntry(activeKey);
  for (const entry of settings?.apiKeys || []) {
    addEntry(entry);
  }

  if (allValidEntries.length === 0) {
    throw new Error("API key required. Please add your Gemini or Groq API key in AI Configuration.");
  }

  // Order keys: healthy preferred provider -> healthy backup provider -> cooled fallback sorted by earliest availability
  const preferredProvider = activeKey?.provider || allValidEntries[0].provider;
  const healthySameProvider = allValidEntries.filter((e) => e.provider === preferredProvider && isApiKeyHealthy(e));
  const healthyOtherProvider = allValidEntries.filter((e) => e.provider !== preferredProvider && isApiKeyHealthy(e));
  const cooledFallback = allValidEntries
    .filter((e) => !isApiKeyHealthy(e))
    .sort((a, b) => getKeyCooldownUntil(a) - getKeyCooldownUntil(b));
  const orderedEntries = [...healthySameProvider, ...healthyOtherProvider, ...cooledFallback];

  const requestMetadataFromServer = async (keyValue: string, provider: 'Gemini' | 'Groq') => {
    const payload = JSON.stringify({
      base64Image: optimizedBase64,
      settings,
      apiKey: keyValue,
      provider,
      assetType,
      fileExtension
    });

    const configuredUrl = getApiUrl("/api/generate-metadata");
    // Always prefer same-origin /api/generate-metadata first so stale localStorage URLs never cause Failed to fetch
    const candidateUrls = configuredUrl !== "/api/generate-metadata"
      ? ["/api/generate-metadata", configuredUrl]
      : ["/api/generate-metadata"];

    let lastFetchErr: Error | null = null;

    for (let idx = 0; idx < candidateUrls.length; idx++) {
      const targetUrl = candidateUrls[idx];
      let response: Response | null = null;
      let rawBody = "";
      let contentType = "";
      let isHtml = false;

      for (let netAttempt = 0; netAttempt < 2; netAttempt++) {
        try {
          response = await fetchWithTimeout(
            targetUrl,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: targetUrl.startsWith("/") ? "same-origin" : "omit",
              body: payload
            },
            12500
          );
          contentType = (response.headers.get("content-type") || "").toLowerCase();
          rawBody = await response.text();
          isHtml = contentType.includes("text/html") || /^\s*<!doctype|^\s*<html/i.test(rawBody);
          if (isHtml && netAttempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 180));
            continue;
          }
          break;
        } catch (networkErr: any) {
          lastFetchErr = networkErr instanceof Error ? networkErr : new Error("Network request failed");
          if (netAttempt === 0 && Number((networkErr as any)?.status || 0) !== 504) {
            await new Promise((resolve) => setTimeout(resolve, 250));
          } else {
            break;
          }
        }
      }

      if (!response) {
        continue;
      }

      let parsedBody: any = null;
      if (rawBody) {
        try {
          parsedBody = JSON.parse(rawBody);
        } catch {
          parsedBody = null;
        }
      }

      if (isHtml && idx < candidateUrls.length - 1) {
        continue;
      }

      if (!response.ok) {
        const errorMessage =
          parsedBody?.error ||
          (isHtml
            ? `Server returned an HTML error page (HTTP ${response.status}). Please retry in a moment.`
            : `Server generation failed (Status: ${response.status})`);
        const err = new Error(errorMessage) as Error & { status?: number; upstreamStatus?: number; isEndpointMissing?: boolean };
        err.status = response.status;
        err.upstreamStatus = Number(parsedBody?.upstreamStatus || response.status);
        err.isEndpointMissing = isHtml || response.status === 404;
        throw err;
      }

      if (!parsedBody) {
        const err = new Error(
          isHtml
            ? "Metadata API endpoint returned HTML instead of JSON. Please refresh (Ctrl+Shift+R) and ensure the /api backend is deployed."
            : "Invalid non-JSON response received from server metadata engine."
        ) as Error & { isEndpointMissing?: boolean };
        err.isEndpointMissing = isHtml;
        throw err;
      }

      if (!parsedBody.title || !Array.isArray(parsedBody.keywords)) {
        throw new Error("Invalid output received from server metadata engine.");
      }

      return parseAndPolish(JSON.stringify(parsedBody), settings, assetType, fileExtension);
    }

    if (lastFetchErr && /failed to fetch|network/i.test(lastFetchErr.message)) {
      const err = new Error("Could not reach the metadata server. Please check your connection or refresh the page and try again.") as Error & { isEndpointMissing?: boolean };
      err.isEndpointMissing = true;
      throw err;
    }
    throw lastFetchErr || new Error("Failed to reach metadata API endpoint.");
  };

  let firstBusyError: any = null;
  let lastKeyError: any = null;
  let sawPermanentFailureOnPriorKey = false;
  const prompt = buildSeoPrompt(settings, assetType, fileExtension);

  for (let i = 0; i < orderedEntries.length; i++) {
    const entry = orderedEntries[i];
    // Skip any key that was cooled by an active sibling worker if healthy keys still follow
    const hasLaterHealthyKey = orderedEntries.slice(i + 1).some(isApiKeyHealthy);
    if (!isApiKeyHealthy(entry) && hasLaterHealthyKey) {
      continue;
    }
    try {
      await waitForKeySlot(entry, settings?.batchSpeed || 'safe');
      let result: { title: string; description: string; keywords: string[] };
      if (entry.provider === 'Groq') {
        try {
          result = await requestMetadataFromServer(entry.key, 'Groq');
        } catch (proxyErr: any) {
          if (proxyErr?.isEndpointMissing) {
            result = await callGroq(optimizedBase64, prompt, entry.key, settings, assetType, fileExtension);
          } else {
            throw proxyErr;
          }
        }
      } else {
        result = await requestMetadataFromServer(entry.key, 'Gemini');
      }

      clearKeyCooldown(entry);
      if (entry.id && entry.id !== activeKey?.id) {
        onAutoSwitchKey?.(entry, sawPermanentFailureOnPriorKey);
      }
      return { ...result, usedKeyId: entry.id };
    } catch (err: any) {
      lastKeyError = err;
      const status = Number(err?.upstreamStatus || err?.status || 0);
      const rawMsg = String(err?.message || '');
      const msg = rawMsg.toLowerCase();

      const isQuota429 = status === 429 || msg.includes('429') || msg.includes('quota') || msg.includes('rate limit');
      const isAuth =
        status === 401 ||
        status === 403 ||
        msg.includes('invalid') ||
        msg.includes('unauthorized') ||
        msg.includes('api_key') ||
        msg.includes('no vision') ||
        msg.includes('do not have access');
      const isBusy503 =
        !isQuota429 &&
        !isAuth &&
        (status === 503 || status === 504 || msg.includes('503') || msg.includes('busy') || msg.includes('timed out') || msg.includes('aborted'));

      if (isQuota429) {
        const { pauseMs, isDailyQuota } = recordKeyRateLimit(entry, rawMsg);
        (err as any).retryAfterMs = pauseMs;
        (err as any).isDailyQuota = isDailyQuota;
        if (isDailyQuota) {
          sawPermanentFailureOnPriorKey = true;
        }
      } else if (isAuth) {
        markKeyCooldown(entry, 120000);
        sawPermanentFailureOnPriorKey = true;
      } else if (isBusy503) {
        if (!firstBusyError) firstBusyError = err;
        markKeyCooldown(entry, 5000);
      }

      const isSwitchable = isQuota429 || isBusy503 || isAuth || status === 500 || Boolean(err?.isEndpointMissing);
      const hasGroqFallbackRemaining = orderedEntries.slice(i + 1).some((k) => k.provider === 'Groq');
      if (err?.isEndpointMissing && entry.provider === 'Gemini' && !hasGroqFallbackRemaining) {
        throw err;
      }
      if (!isSwitchable || i === orderedEntries.length - 1) {
        if (firstBusyError && err !== firstBusyError && isAuth) {
          const combined = new Error(`${firstBusyError.message} (Backup key note: ${err.message})`) as Error & {
            status?: number;
            upstreamStatus?: number;
          };
          combined.status = Number(firstBusyError.status || 503);
          combined.upstreamStatus = Number(firstBusyError.upstreamStatus || 503);
          throw combined;
        }
        throw err;
      }
    }
  }

  throw lastKeyError || new Error("Metadata generation failed.");
}

const groqVisionModelsCache = new Map<string, { models: string[]; expiresAt: number }>();

async function resolveGroqVisionModels(apiKey: string, preferredModel?: string): Promise<string[]> {
  const normalizedPref =
    typeof preferredModel === "string" && preferredModel.trim() && preferredModel !== "auto"
      ? preferredModel.trim()
      : "";

  const applyPreference = (models: string[]) => {
    if (!normalizedPref) return models;
    if (models.includes(normalizedPref)) {
      return [normalizedPref, ...models.filter((m) => m !== normalizedPref)];
    }
    return [normalizedPref, ...models];
  };

  const keyCacheId = hashTokenId(apiKey);
  const cached = groqVisionModelsCache.get(keyCacheId);
  if (cached && Date.now() < cached.expiresAt && cached.models.length > 0) {
    return applyPreference(cached.models);
  }

  const fallbackDefaults = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "qwen/qwen3.8-27b",
  ];
  const knownVisionOrder = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "qwen/qwen3.8-27b",
    "meta-models/muse-spark-open",
  ];

  try {
    const res = await fetchWithTimeout(
      "https://api.groq.com/openai/v1/models",
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
        },
      },
      3500
    );
    if (res.ok) {
      const payload = await res.json();
      const ids: string[] = Array.isArray(payload?.data)
        ? payload.data.map((m: any) => String(m?.id || "")).filter(Boolean)
        : [];
      const excluded = /whisper|playai|tts|guard|safeguard|embed|orpheus|allam|compound/i;
      const visionCandidates = ids.filter((id) =>
        !excluded.test(id) &&
        /(qwen3\.8|muse-spark|vision|\bvl\b|pixtral|llava|gemma-3|llama-4|multimodal|omni)/i.test(id)
      );
      if (visionCandidates.length > 0) {
        const ordered = [
          ...knownVisionOrder.filter((id) => visionCandidates.includes(id)),
          ...visionCandidates.filter((id) => !knownVisionOrder.includes(id)),
        ];
        setBoundedMap(
          groqVisionModelsCache,
          keyCacheId,
          {
            models: ordered,
            expiresAt: Date.now() + 5 * 60 * 1000,
          },
          64
        );
        return applyPreference(ordered);
      }
    }
  } catch {
    // Fall back to curated defaults if model list fetch fails
  }

  return applyPreference(fallbackDefaults);
}

async function callGroq(
  base64Image: string,
  prompt: string,
  apiKey: string,
  settings: GenerationSettings,
  assetType: AssetType = 'Photo',
  fileExtension?: string
) {
  // Compress image compactly for Groq payload limits & maximum speed
  let compressedForGroq = base64Image;
  const alreadyCompact = /^data:image\/(jpeg|png|webp);base64,/i.test(base64Image) && base64Image.length < 75000;
  if (!alreadyCompact) {
    try {
      compressedForGroq = await compressImage(base64Image, 160, 160, 0.42);
    } catch (err) {
      console.warn("Failed to compress image specifically for Groq:", err);
    }
  }

  const candidateModels = await resolveGroqVisionModels(apiKey, settings?.groqModel);
  let lastError: any = null;

  for (const modelName of candidateModels) {
    let useJsonMode = true;
    let useReasoningNone = /qwen3\.8/i.test(modelName);

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const bodyPayload: any = {
          model: modelName,
          temperature: 0.2,
          max_tokens: 896,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "image_url",
                  image_url: {
                    url: compressedForGroq
                  }
                }
              ]
            }
          ]
        };
        if (useJsonMode) {
          bodyPayload.response_format = { type: "json_object" };
        }
        if (useReasoningNone) {
          bodyPayload.reasoning_effort = "none";
        }

        const response = await fetchWithTimeout(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${apiKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify(bodyPayload)
          },
          9500
        );

        const rawText = await response.text();
        let result: any = null;
        if (rawText) {
          try {
            result = JSON.parse(rawText);
          } catch {
            result = null;
          }
        }

        if (!response.ok) {
          const msg = result?.error?.message || response.statusText || `HTTP ${response.status}`;
          const err = new Error(msg) as Error & { status?: number };
          err.status = response.status;
          throw err;
        }

        if (!result) {
          throw new Error("Groq returned a non-JSON response. Please try again.");
        }

        const content = result.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error("No response content from Groq");
        }

        return parseAndPolish(content, settings, assetType, fileExtension);
      } catch (error: any) {
        lastError = error;
        const status = Number(error?.status || 0);
        const errMsg = String(error?.message || "");
        const upper = errMsg.toUpperCase();

        if (status === 400 && useReasoningNone && /reasoning_effort/i.test(errMsg)) {
          useReasoningNone = false;
          continue;
        }

        if (status === 400 && useJsonMode && /response_format|json_object|json/i.test(errMsg)) {
          useJsonMode = false;
          continue;
        }

        if (status === 401 || status === 403 || upper.includes("INVALID_API_KEY") || upper.includes("INVALID API KEY") || upper.includes("UNAUTHORIZED")) {
          const authErr = new Error(`Groq API Error: ${errMsg}`) as Error & { status?: number };
          authErr.status = status || 401;
          throw authErr;
        }

        // Only try next discovered model if this model does not exist / access denied / 503; break immediately on 429 so key-switching happens fast
        if (status === 429 || upper.includes("RATE LIMIT")) {
          const rateErr = new Error(`Groq API Error: ${errMsg}`) as Error & { status?: number };
          rateErr.status = 429;
          throw rateErr;
        }
        break;
      }
    }
  }

  const finalErr = new Error(`Groq API Error: ${lastError?.message || "Failed to generate metadata via Groq"}`) as Error & { status?: number };
  if (lastError?.status) finalErr.status = lastError.status;
  throw finalErr;
}

function cleanAndRepairJson(str: string): string {
  let cleaned = str.trim();
  
  // Clean markdown blocks if present
  cleaned = cleaned.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  
  // Find first opening brace
  const firstBrace = cleaned.indexOf('{');
  if (firstBrace !== -1) {
    cleaned = cleaned.substring(firstBrace);
  }
  
  // Try direct parsing first
  try {
    JSON.parse(cleaned);
    return cleaned;
  } catch (_) {}
  
  // Try to find the exact matching closing brace for the first top-level object
  let openBraces = 0;
  let openBrackets = 0;
  let inString = false;
  let escape = false;
  let cutIndex = -1;
  
  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (char === '\\') {
      escape = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (char === '{') {
        openBraces++;
      } else if (char === '}') {
        openBraces--;
        if (openBraces === 0 && openBrackets === 0) {
          cutIndex = i + 1;
          break;
        }
      } else if (char === '[') {
        openBrackets++;
      } else if (char === ']') {
        openBrackets--;
      }
    }
  }
  
  if (cutIndex !== -1) {
    const candidate = cleaned.substring(0, cutIndex).trim();
    try {
      JSON.parse(candidate);
      return candidate;
    } catch (_) {}
  }
  
  // If we couldn't find a clean match (e.g. truncated), let's repair it
  let repaired = cleaned;
  
  // Count again to see what is unclosed
  let activeBraces = 0;
  let activeBrackets = 0;
  let insideStr = false;
  let isEscaped = false;
  
  for (let i = 0; i < repaired.length; i++) {
    const char = repaired[i];
    if (isEscaped) {
      isEscaped = false;
      continue;
    }
    if (char === '\\') {
      isEscaped = true;
      continue;
    }
    if (char === '"') {
      insideStr = !insideStr;
      continue;
    }
    if (!insideStr) {
      if (char === '{') activeBraces++;
      else if (char === '}') activeBraces--;
      else if (char === '[') activeBrackets++;
      else if (char === ']') activeBrackets--;
    }
  }
  
  if (insideStr) {
    repaired += '"';
  }
  
  repaired = repaired.trim();
  if (repaired.endsWith(',')) {
    repaired = repaired.slice(0, -1).trim();
  }
  
  while (activeBrackets > 0) {
    repaired += ']';
    activeBrackets--;
  }
  while (activeBraces > 0) {
    repaired += '}';
    activeBraces--;
  }
  
  try {
    JSON.parse(repaired);
    return repaired;
  } catch (_) {}
  
  return cleaned;
}

function parseWithRegexFallback(text: string) {
  const safeText = typeof text === 'string' ? text.slice(0, 64_000) : '';
  const titleMatch = safeText.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  const descMatch = safeText.match(/"description"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  const keywordsMatch = safeText.match(/"keywords"\s*:\s*\[([\s\S]*?)\]/);
  
  const title = titleMatch ? titleMatch[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\') : "Untitled Stock Asset";
  const description = descMatch ? descMatch[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\') : "Stock asset SEO metadata description.";
  
  let keywords: string[] = [];
  if (keywordsMatch) {
    const kwText = keywordsMatch[1];
    const kwMatches = kwText.match(/"((?:[^"\\]|\\.)*)"/g);
    if (kwMatches) {
      keywords = kwMatches.map(m => m.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\'));
    }
  }
  
  return { title, description, keywords };
}

function parseAndPolish(
  text: string,
  settings: GenerationSettings,
  assetType: AssetType = 'Photo',
  fileExtension?: string
) {
  let metadata: any;
  
  try {
    const repairedJson = cleanAndRepairJson(text);
    metadata = JSON.parse(repairedJson);
  } catch (e) {
    console.warn("Standard JSON parse failed, trying regex fallback...", e);
    try {
      metadata = parseWithRegexFallback(text);
    } catch (regexErr) {
      console.error("Failed to parse AI response:", text, regexErr);
      throw new Error("Invalid output format from AI");
    }
  }

  // Ensure title and description are strings
  if (!metadata || typeof metadata !== 'object') {
    metadata = { title: "", description: "", keywords: [] };
  }
  
  if (typeof metadata.title !== 'string') {
    metadata.title = String(metadata.title || 'Untitled Stock Asset');
  }
  if (typeof metadata.description !== 'string') {
    metadata.description = String(metadata.description || 'Stock asset SEO metadata description.');
  }
  if (!Array.isArray(metadata.keywords)) {
    metadata.keywords = [];
  }
  
  // Map and clean up keywords
  metadata.keywords = metadata.keywords
    .map((k: any) => String(k).trim())
    .filter((k: string) => k.length > 0 && !k.includes('"') && !k.includes('\\'));

  const isTransparent = Boolean(settings?.transparentBackground);
  const { extUpper } = getFormatLabel(fileExtension, assetType, isTransparent);

  const safeKwCount = clampKeywordCount(settings?.keywordCount);

  if (isTransparent) {
    const stripWhiteBg = (txt: string) =>
      txt
        .replace(/\b(?:isolated\s+)?on\s+(?:a\s+|an\s+)?(?:clean\s+|pure\s+|solid\s+)?white\s+background\b/gi, 'on transparent background')
        .replace(/\bisolated\s+on\s+white\b/gi, 'isolated on transparent background')
        .replace(/\b(?:pure\s+|solid\s+)?white\s+background\b/gi, 'transparent background')
        .replace(/\bwhite\s+backdrop\b/gi, 'transparent background')
        .replace(/\s{2,}/g, ' ')
        .replace(/\s+,/g, ',')
        .trim();

    metadata.title = stripWhiteBg(metadata.title);
    metadata.description = stripWhiteBg(metadata.description);

    if (!/\btransparent\b/i.test(metadata.title)) {
      metadata.title = `${metadata.title}, Isolated on Transparent Background`;
    }

    metadata.keywords = metadata.keywords.filter(
      (k: string) => !/\bwhite\s*(background|backdrop)\b|^on white$|^isolated on white$/i.test(k)
    );

    const requiredTransparentTags = ['transparent', 'transparent background', 'png', 'isolated', 'cutout', 'no background'];
    const existingLower = new Set(metadata.keywords.map((k: string) => k.toLowerCase()));
    const missingTags = requiredTransparentTags.filter((t) => !existingLower.has(t));
    if (missingTags.length > 0) {
      const keepCount = Math.max(0, safeKwCount - missingTags.length);
      metadata.keywords = [...metadata.keywords.slice(0, keepCount), ...missingTags];
    }
  }

  const includeFormat = Boolean(settings?.includeFormatInTitle);

  // Ensure uploaded file format is reflected in title ONLY when enabled by user
  if (includeFormat) {
    if (extUpper && !['PHOTO', 'ILLUSTRATION', 'VIDEO', 'IMAGE'].includes(extUpper)) {
      const hasFormatToken =
        extUpper === 'AI'
          ? /\bAI\s+(?:Vector|File|Format|Illustration|Template)\b|\bAI$/i.test(metadata.title)
          : new RegExp(`\\b${escapeRegExp(extUpper)}\\b`, 'i').test(metadata.title);
      if (!hasFormatToken) {
        if (extUpper === 'EPS' || extUpper === 'AI' || extUpper === 'SVG' || extUpper === 'PDF') {
          metadata.title = /\bvector\b/i.test(metadata.title)
            ? metadata.title.replace(/\bvector\b/i, `${extUpper} Vector`)
            : `${metadata.title}, ${extUpper} Vector`;
        } else if (extUpper === 'PSD') {
          metadata.title = /\btemplate\b/i.test(metadata.title)
            ? metadata.title.replace(/\btemplate\b/i, 'PSD Template')
            : `${metadata.title} PSD Template`;
        } else {
          metadata.title = `${metadata.title} ${extUpper}`;
        }
      }
    } else if (assetType === 'Vector' && !/\bvector\b/i.test(metadata.title)) {
      metadata.title = `${metadata.title} Vector`;
    }
  } else {
    metadata.title = metadata.title.replace(/,?\s*\b(?:EPS|AI|SVG|PDF)\s+Vector\b/gi, (match: string, offset: number, fullStr: string) => {
      const withoutMatch = `${fullStr.slice(0, offset)} ${fullStr.slice(offset + match.length)}`;
      return /\bvector\b/i.test(withoutMatch) ? '' : ' Vector';
    });
    metadata.title = metadata.title.replace(/,?\s*\bPSD\s+Template\b/gi, (match: string, offset: number, fullStr: string) => {
      const withoutMatch = `${fullStr.slice(0, offset)} ${fullStr.slice(offset + match.length)}`;
      return /\btemplate\b/i.test(withoutMatch) ? '' : ' Template';
    });
    metadata.title = metadata.title.replace(/,?\s*\bTransparent\s+PNG\b/gi, (match: string, offset: number, fullStr: string) => {
      const withoutMatch = `${fullStr.slice(0, offset)} ${fullStr.slice(offset + match.length)}`;
      return /\btransparent\b/i.test(withoutMatch) ? '' : ' Transparent';
    });
    metadata.title = metadata.title
      .replace(/,?\s*\b(?:EPS|SVG|PDF|PSD|PNG|JPG|JPEG|WEBP|MP4)(?:\s+(?:File|Format))?\b/gi, '')
      .replace(/,?\s*\bAI\s+(?:File|Format)\b/gi, '')
      .replace(/(?:,\s*|\s+)AI$/i, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+,/g, ',')
      .replace(/^[,\s-]+|[,\s-]+$/g, '')
      .trim();
  }

  metadata.title = metadata.title.replace(/\s{2,}/g, ' ').replace(/^[,\s]+|[,\s.]+$/g, '').trim();

  // Filter duplicates and negative keywords
  const negList = (typeof settings?.negativeKeywords === 'string' ? settings.negativeKeywords : '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const seen = new Set<string>();
  metadata.keywords = metadata.keywords.filter((k: string) => {
    const lower = k.toLowerCase();
    if (seen.has(lower)) return false;
    if (negList.some((neg) => lower.includes(neg))) return false;
    seen.add(lower);
    return true;
  });

  // Ensure exact keyword count
  if (metadata.keywords.length > safeKwCount) {
    metadata.keywords = metadata.keywords.slice(0, safeKwCount);
  }

  // Final polishing
  const safePrefix = typeof settings?.prefix === 'string' ? settings.prefix.trim() : '';
  const safeSuffix = typeof settings?.suffix === 'string' ? settings.suffix.trim() : '';
  if (safePrefix && !metadata.title.toLowerCase().startsWith(safePrefix.toLowerCase())) {
    metadata.title = `${safePrefix} ${metadata.title}`;
  }
  if (safeSuffix && !metadata.title.toLowerCase().endsWith(safeSuffix.toLowerCase())) {
    metadata.title = `${metadata.title} ${safeSuffix}`;
  }

  return metadata;
}
