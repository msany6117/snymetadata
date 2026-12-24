import crypto from "crypto";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const aiClientCache = new Map<string, GoogleGenAI>();

function hashKeyForCache(apiKey: string): string {
  return crypto.createHash("sha256").update(apiKey).digest("hex");
}

function setBoundedCache<V>(cache: Map<string, V>, key: string, value: V, maxSize = 64) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

export function getAiClient(customKey?: string) {
  const trimmed = typeof customKey === "string" ? customKey.trim() : "";
  const effectiveKey = trimmed || process.env.GEMINI_API_KEY || "";
  const cacheKey = effectiveKey ? hashKeyForCache(effectiveKey) : "";
  if (cacheKey && aiClientCache.has(cacheKey)) {
    return aiClientCache.get(cacheKey)!;
  }
  const client = new GoogleGenAI({
    apiKey: effectiveKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  if (cacheKey) {
    setBoundedCache(aiClientCache, cacheKey, client, 64);
  }
  return client;
}

export function safeParseJsonObject(rawText: string): any {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("AI response did not contain valid JSON metadata.");
  }
}

export function parseMetadataJsonWithFallback(rawText: string): any {
  const safeText = typeof rawText === "string" ? rawText.slice(0, 64_000) : "";
  try {
    return safeParseJsonObject(safeText);
  } catch {
    const titleMatch = safeText.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const descMatch = safeText.match(/"description"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const keywordsMatch = safeText.match(/"keywords"\s*:\s*\[([\s\S]*?)(?:\]|$)/);
    if (!titleMatch && !keywordsMatch) {
      throw new Error("AI response did not contain valid JSON metadata.");
    }
    const title = titleMatch
      ? titleMatch[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\")
      : "Stock Asset";
    const description = descMatch
      ? descMatch[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\")
      : "";
    let keywords: string[] = [];
    if (keywordsMatch) {
      const kwMatches = keywordsMatch[1].match(/"((?:[^"\\]|\\.)*)"/g);
      if (kwMatches) {
        keywords = kwMatches.map((m) =>
          m.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\")
        );
      }
    }
    return { title, description, keywords };
  }
}

export function isQuotaOrRateError(err: any): boolean {
  const status = Number(err?.status || err?.upstreamStatus || 0);
  const upper = String(err?.message || err || "").toUpperCase();
  return (
    status === 429 ||
    upper.includes("429") ||
    upper.includes("RESOURCE_EXHAUSTED") ||
    upper.includes("QUOTA") ||
    upper.includes("RATE LIMIT")
  );
}

export function isAuthOrAccessError(err: any): boolean {
  const status = Number(err?.status || err?.upstreamStatus || 0);
  const upper = String(err?.message || err || "").toUpperCase();
  return (
    status === 401 ||
    status === 403 ||
    upper.includes("API_KEY_INVALID") ||
    upper.includes("API KEY NOT VALID") ||
    upper.includes("INVALID_API_KEY") ||
    upper.includes("INVALID API KEY") ||
    upper.includes("PERMISSION_DENIED") ||
    upper.includes("UNAUTHORIZED") ||
    upper.includes("NO VISION-CAPABLE MODEL")
  );
}

export function isTransientBusyError(err: any): boolean {
  if (isQuotaOrRateError(err) || isAuthOrAccessError(err)) return false;
  const status = Number(err?.status || err?.upstreamStatus || 0);
  const upper = String(err?.message || err || "").toUpperCase();
  return (
    status === 503 ||
    status === 504 ||
    upper.includes("503") ||
    upper.includes("UNAVAILABLE") ||
    upper.includes("HIGH DEMAND") ||
    upper.includes("TEMPORARILY BUSY") ||
    upper.includes("ABORT") ||
    upper.includes("TIMEOUT") ||
    upper.includes("TIMED OUT")
  );
}

function redactSensitiveTokens(text: string): string {
  return text
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, "[REDACTED_KEY]")
    .replace(/\bgsk_[0-9A-Za-z_-]{16,}\b/g, "[REDACTED_KEY]")
    .replace(/\bsk-[0-9A-Za-z_-]{16,}\b/g, "[REDACTED_KEY]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[REDACTED]")
    .replace(/\bBearer\s+[0-9A-Za-z._-]{12,}\b/gi, "Bearer [REDACTED]");
}

export function extractCleanUpstreamError(err: any, fallbackMsg: string): string {
  let raw = String(err?.message || fallbackMsg || "").trim();
  if (raw.startsWith("{") || raw.includes('"error"')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error?.message) raw = String(parsed.error.message);
      else if (parsed?.message) raw = String(parsed.message);
    } catch {
      const match = raw.match(/"message"\s*:\s*"([^"]+)"/);
      if (match?.[1]) raw = match[1];
    }
  }
  raw = redactSensitiveTokens(raw);
  if (raw.includes("high demand") || raw.includes("UNAVAILABLE") || raw.includes("503")) {
    return "Gemini AI servers are temporarily busy (503). Please try again in a moment.";
  }
  if (raw.includes("API_KEY_INVALID") || raw.includes("API key not valid")) {
    return "Gemini API key is invalid or unauthorized. Please check your key in AI Configuration.";
  }
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED") || raw.toLowerCase().includes("quota")) {
    const retryMatch = raw.match(/retry\s+in\s+([\d.]+)s/i);
    const retryHint = retryMatch ? ` (retry in ${Math.ceil(Number(retryMatch[1]))}s)` : "";
    return `Google Gemini API rate limit reached on your API key${retryHint}. Please wait a moment or add an additional key in AI Configuration.`;
  }
  if (
    raw.includes("Unterminated string") ||
    raw.includes("Unexpected end of JSON") ||
    raw.includes("did not contain valid JSON")
  ) {
    return "AI response was truncated during generation. Please retry.";
  }
  if (
    raw.includes("TimeoutError") ||
    raw.includes("aborted due to timeout") ||
    raw.includes("operation was aborted") ||
    raw.includes("AbortError")
  ) {
    return "AI request timed out under server load. Please retry in a moment.";
  }
  return raw.slice(0, 500) || fallbackMsg;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function getFormatLabel(
  fileExtension?: string,
  assetType = "Photo",
  isTransparent = false
): { extUpper: string; phrase: string } {
  const ext = (typeof fileExtension === "string" ? fileExtension : "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 12);
  const extUpper = ext.toUpperCase();
  if (ext === "psd" || assetType === "PSD") {
    return {
      extUpper: "PSD",
      phrase: isTransparent
        ? "transparent layered PSD template"
        : "layered PSD Photoshop template",
    };
  }
  if (ext === "eps") return { extUpper: "EPS", phrase: "EPS vector template or illustration" };
  if (ext === "ai") return { extUpper: "AI", phrase: "AI vector template or illustration" };
  if (ext === "svg") return { extUpper: "SVG", phrase: "SVG vector graphic or icon" };
  if (ext === "pdf") return { extUpper: "PDF", phrase: "PDF print or vector design" };
  if (ext === "png")
    return { extUpper: "PNG", phrase: isTransparent ? "transparent PNG cutout/graphic" : "PNG graphic asset" };
  if (ext === "jpg" || ext === "jpeg") {
    return {
      extUpper: "JPG",
      phrase:
        assetType === "Illustration"
          ? "JPG illustration"
          : assetType === "Vector"
            ? "JPG vector graphic"
            : "JPG raster asset",
    };
  }
  if (ext === "webp")
    return { extUpper: "WEBP", phrase: isTransparent ? "transparent WebP graphic" : "WebP raster asset" };
  if (["mp4", "mov", "avi", "mkv", "webm", "mpg"].includes(ext))
    return { extUpper: extUpper || "MP4", phrase: `${extUpper || "MP4"} stock video` };
  if (assetType === "Vector") return { extUpper: "VECTOR", phrase: "vector illustration or design" };
  if (assetType === "Illustration") return { extUpper: "ILLUSTRATION", phrase: "digital illustration" };
  if (assetType === "Video") return { extUpper: "VIDEO", phrase: "stock video footage" };
  return { extUpper: extUpper || "IMAGE", phrase: "stock visual asset" };
}

function cleanPromptField(val: unknown, maxLen: number): string {
  return String(val ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function buildSeoPrompt(settings: any, assetType = "Photo", fileExtension?: string): string {
  const safeSettings = settings && typeof settings === "object" ? settings : {};
  const platform = cleanPromptField(safeSettings.platform, 40) || "Adobe Stock";
  const titleLength = cleanPromptField(safeSettings.titleLength, 20) || "20-200";
  const rawKwCount = Number(safeSettings.keywordCount);
  const keywordCount = Number.isFinite(rawKwCount) ? Math.max(1, Math.min(60, Math.round(rawKwCount))) : 30;
  const isTransparent = Boolean(safeSettings.transparentBackground);
  const includeFormat = Boolean(safeSettings.includeFormatInTitle);
  const safePrefix = cleanPromptField(safeSettings.prefix, 60).replace(/"/g, "'");
  const safeSuffix = cleanPromptField(safeSettings.suffix, 60).replace(/"/g, "'");
  const safeNegKeywords = cleanPromptField(safeSettings.negativeKeywords, 400);
  const { extUpper } = getFormatLabel(fileExtension, assetType, isTransparent);

  const isShortTitle = titleLength === "20-50";
  const targetLen = isShortTitle
    ? "38-50 chars (compact yet complete with Style + Subject + Asset Type)"
    : titleLength === "20-100"
      ? "75-100 chars (minimum 65 chars, complete commercial phrase)"
      : "115-175 chars (minimum 95 chars, rich and complete commercial phrase — never short or vague)";

  const assetContext =
    assetType === "Photo"
      ? `UploadedFile=Raster(${extUpper || "IMAGE"}) — inspect the visual closely first to determine its true commercial category (Poster, Flyer, Banner, Brochure, Social Media Post, Vector Illustration, Icon Set, Silhouette, Seamless Pattern, Abstract Background, 3D Render/Illustration, Logo, Mockup, Isolated Cutout, or Photograph). Never label an illustration, graphic template, 3D render, or background as a "photo".`
      : `AssetCategory=${assetType}${extUpper ? ` (${extUpper})` : ""} — inspect the visual closely to identify the exact commercial product/concept (Poster, Flyer, Banner, Brochure, Social Media Post, Vector Illustration, Icon Set, Silhouette, Seamless Pattern, Abstract Background, 3D Illustration, Logo, Mockup, Cutout, or Video Footage).`;

  const formatHint =
    includeFormat && extUpper && !["PHOTO", "ILLUSTRATION", "VIDEO", "IMAGE"].includes(extUpper)
      ? `Format Context: Naturally include "${extUpper}"${
          ["EPS", "AI", "SVG", "PDF"].includes(extUpper)
            ? ` (e.g. "${extUpper} Vector")`
            : extUpper === "PSD"
              ? ` (e.g. "PSD Template")`
              : extUpper === "PNG" && isTransparent
                ? ` (e.g. "Transparent PNG")`
                : ""
        } in the title.`
      : includeFormat && assetType === "Vector"
        ? `Format Context: Include "Vector" in the title.`
        : `Format Context: Strictly NO file extensions (no ${extUpper}, JPG, JPEG, PNG, EPS, AI, SVG, PSD, PDF, WEBP, MP4) in the title.`;

  const transparentRule = isTransparent
    ? isShortTitle
      ? `Background: Include "transparent" in the title; strictly forbid "white background" or "on white".`
      : `Background: Include "isolated on transparent background" in the title; strictly forbid "white background" or "on white".`
    : `Background: Mention "transparent background" only if clearly an isolated transparent/alpha cutout.`;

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
- ${transparentRule}${safePrefix ? `\n- Prefix: Start title with "${safePrefix}".` : ""}${safeSuffix ? `\n- Suffix: End title with "${safeSuffix}".` : ""}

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
    extUpper && !["PHOTO", "ILLUSTRATION", "VIDEO", "IMAGE"].includes(extUpper)
      ? `, ${extUpper.toLowerCase()}`
      : ""
  }).${
    isTransparent
      ? '\n- Must include "transparent", "transparent background", "png", "isolated", "cutout", "no background"; NEVER include "white background" or "on white".'
      : ""
  }
- No duplicates, filler spam, or inaccurate adjectives.${safeNegKeywords ? ` Strictly exclude banned terms: ${safeNegKeywords}.` : ""}`;
}

export function sanitizeTransparentAndFormat(
  result: any,
  settings: any,
  assetType = "Photo",
  fileExtension?: string
) {
  const safeSettings = settings && typeof settings === "object" ? settings : {};
  const rawKwCount = Number(safeSettings.keywordCount);
  const keywordCount = Number.isFinite(rawKwCount) ? Math.max(1, Math.min(60, Math.round(rawKwCount))) : 30;
  const isTransparent = Boolean(safeSettings.transparentBackground);
  const { extUpper } = getFormatLabel(fileExtension, assetType, isTransparent);

  let title = String(result?.title || "Stock Asset").trim();
  let description = String(result?.description || "").trim();
  let keywords: string[] = Array.isArray(result?.keywords)
    ? result.keywords.map((k: any) => String(k).trim()).filter((k: string) => k.length > 0)
    : [];

  const negList = (typeof safeSettings.negativeKeywords === "string" ? safeSettings.negativeKeywords : "")
    .split(",")
    .map((s: string) => s.trim().toLowerCase())
    .filter(Boolean);

  if (isTransparent) {
    const stripWhiteBg = (txt: string) =>
      txt
        .replace(
          /\b(?:isolated\s+)?on\s+(?:a\s+|an\s+)?(?:clean\s+|pure\s+|solid\s+)?white\s+background\b/gi,
          "on transparent background"
        )
        .replace(/\bisolated\s+on\s+white\b/gi, "isolated on transparent background")
        .replace(/\b(?:pure\s+|solid\s+)?white\s+background\b/gi, "transparent background")
        .replace(/\bwhite\s+backdrop\b/gi, "transparent background")
        .replace(/\s{2,}/g, " ")
        .replace(/\s+,/g, ",")
        .trim();

    title = stripWhiteBg(title);
    description = stripWhiteBg(description);

    if (!/\btransparent\b/i.test(title)) {
      title = `${title}, Isolated on Transparent Background`;
    }

    keywords = keywords.filter(
      (k) => !/\bwhite\s*(background|backdrop)\b|^on white$|^isolated on white$/i.test(k)
    );

    const requiredTransparentTags = [
      "transparent",
      "transparent background",
      "png",
      "isolated",
      "cutout",
      "no background",
    ];
    const existingLower = new Set(keywords.map((k) => k.toLowerCase()));
    const missingTags = requiredTransparentTags.filter((t) => !existingLower.has(t));
    if (missingTags.length > 0) {
      const keepCount = Math.max(0, keywordCount - missingTags.length);
      keywords = [...keywords.slice(0, keepCount), ...missingTags];
    }
  }

  if (Boolean(safeSettings.includeFormatInTitle)) {
    if (extUpper && !["PHOTO", "ILLUSTRATION", "VIDEO", "IMAGE"].includes(extUpper)) {
      const hasFormatToken =
        extUpper === "AI"
          ? /\bAI\s+(?:Vector|File|Format|Illustration|Template)\b|\bAI$/i.test(title)
          : new RegExp(`\\b${escapeRegExp(extUpper)}\\b`, "i").test(title);
      if (!hasFormatToken) {
        if (extUpper === "EPS" || extUpper === "AI" || extUpper === "SVG" || extUpper === "PDF") {
          title = /\bvector\b/i.test(title)
            ? title.replace(/\bvector\b/i, `${extUpper} Vector`)
            : `${title}, ${extUpper} Vector`;
        } else if (extUpper === "PSD") {
          title = /\btemplate\b/i.test(title)
            ? title.replace(/\btemplate\b/i, "PSD Template")
            : `${title} PSD Template`;
        } else {
          title = `${title} ${extUpper}`;
        }
      }
    } else if (assetType === "Vector" && !/\bvector\b/i.test(title)) {
      title = `${title} Vector`;
    }
  } else {
    title = title.replace(/,?\s*\b(?:EPS|AI|SVG|PDF)\s+Vector\b/gi, (match, offset, fullStr) => {
      const withoutMatch = `${fullStr.slice(0, offset)} ${fullStr.slice(offset + match.length)}`;
      return /\bvector\b/i.test(withoutMatch) ? "" : " Vector";
    });
    title = title.replace(/,?\s*\bPSD\s+Template\b/gi, (match, offset, fullStr) => {
      const withoutMatch = `${fullStr.slice(0, offset)} ${fullStr.slice(offset + match.length)}`;
      return /\btemplate\b/i.test(withoutMatch) ? "" : " Template";
    });
    title = title.replace(/,?\s*\bTransparent\s+PNG\b/gi, (match, offset, fullStr) => {
      const withoutMatch = `${fullStr.slice(0, offset)} ${fullStr.slice(offset + match.length)}`;
      return /\btransparent\b/i.test(withoutMatch) ? "" : " Transparent";
    });
    title = title
      .replace(/,?\s*\b(?:EPS|SVG|PDF|PSD|PNG|JPG|JPEG|WEBP|MP4)(?:\s+(?:File|Format))?\b/gi, "")
      .replace(/,?\s*\bAI\s+(?:File|Format)\b/gi, "")
      .replace(/(?:,\s*|\s+)AI$/i, "")
      .replace(/\s{2,}/g, " ")
      .replace(/\s+,/g, ",")
      .replace(/^[,\s-]+|[,\s-]+$/g, "")
      .trim();
  }

  title = title.replace(/\s{2,}/g, " ").replace(/^[,\s]+|[,\s.]+$/g, "").trim();

  const seen = new Set<string>();
  keywords = keywords.filter((k) => {
    const lower = k.toLowerCase();
    if (seen.has(lower)) return false;
    if (negList.some((neg) => lower.includes(neg))) return false;
    seen.add(lower);
    return true;
  });

  if (keywordCount > 0 && keywords.length > keywordCount) {
    keywords = keywords.slice(0, keywordCount);
  }

  const safePrefix = typeof safeSettings.prefix === "string" ? safeSettings.prefix.trim() : "";
  const safeSuffix = typeof safeSettings.suffix === "string" ? safeSettings.suffix.trim() : "";
  if (safePrefix && !title.toLowerCase().startsWith(safePrefix.toLowerCase())) {
    title = `${safePrefix} ${title}`;
  }
  if (safeSuffix && !title.toLowerCase().endsWith(safeSuffix.toLowerCase())) {
    title = `${title} ${safeSuffix}`;
  }

  return { title, description, keywords };
}

const MAX_IMAGE_BASE64_CHARS = 18 * 1024 * 1024;

export function parseImageDataPayload(base64Image: string): { mimeType: string; data: string } {
  if (typeof base64Image !== "string" || base64Image.length > MAX_IMAGE_BASE64_CHARS) {
    throw Object.assign(
      new Error("Image payload is missing or exceeds maximum allowed size."),
      { status: 400 }
    );
  }
  let mimeType = "image/jpeg";
  let data = "";
  const trimmedInput = base64Image.trim();
  if (trimmedInput.startsWith("data:")) {
    const commaIdx = trimmedInput.indexOf(",");
    const header = commaIdx >= 0 ? trimmedInput.slice(0, commaIdx) : trimmedInput;
    data = (commaIdx >= 0 ? trimmedInput.slice(commaIdx + 1) : "").replace(/\s+/g, "");
    const detected = header.match(/data:([^;]+);/i)?.[1]?.toLowerCase() || "image/jpeg";
    if (detected === "image/svg+xml") {
      throw Object.assign(new Error("SVG image must be rasterized to PNG/JPEG before AI analysis."), {
        status: 400,
      });
    }
    const allowedMimes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/heic",
      "image/heif",
    ]);
    if (!allowedMimes.has(detected)) {
      throw Object.assign(new Error("Unsupported image MIME type. Please upload JPEG, PNG, WebP, or HEIC."), {
        status: 400,
      });
    }
    mimeType = detected;
  } else {
    data = trimmedInput.replace(/\s+/g, "");
  }

  if (!data || data.length < 16 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    throw Object.assign(
      new Error("Image payload is empty or corrupted. Please try re-uploading the asset."),
      { status: 400 }
    );
  }

  const headerSnippet = Buffer.from(data.slice(0, 128), "base64").toString("utf8").toLowerCase();
  if (headerSnippet.includes("<svg") || headerSnippet.includes("<html") || headerSnippet.includes("<script")) {
    throw Object.assign(new Error("SVG or markup content must be rasterized before AI analysis."), {
      status: 400,
    });
  }
  return { mimeType, data };
}

const liteUnavailableKeysCache = new Map<string, number>();

export async function generateGeminiMetadataWithRecovery(params: {
  apiKey: string;
  data: string;
  mimeType: string;
  prompt: string;
  keywordCount: number;
  settings: any;
  assetType?: string;
  fileExtension?: string;
  isServerless?: boolean;
}) {
  const {
    apiKey,
    data,
    mimeType,
    prompt,
    keywordCount,
    settings,
    assetType = "Photo",
    fileExtension,
    isServerless = false,
  } = params;

  const ai = getAiClient(apiKey);
  const totalBudgetMs = isServerless ? 9000 : 16500;
  const requestDeadline = Date.now() + totalBudgetMs;

  const runGeminiCall = (model: string, thinkingLevel: ThinkingLevel, timeoutMs: number) => {
    const isHydrogen = model === "gemini-4-hydrogen";
    const config: any = {
      maxOutputTokens: isHydrogen ? 1536 : 896,
      thinkingConfig: { thinkingLevel },
      abortSignal: AbortSignal.timeout(Math.max(1500, timeoutMs)),
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Visually faithful commercial stock title combining the image's real observed Style/Material/Mood, Subject/Purpose, and explicit Asset Type/Concept within the target length — never force unverified buzzwords.",
          },
          description: {
            type: Type.STRING,
            description: "Concise commercial stock description grounded in the image's actual materials, textures, lighting, visual style, and buyer use-cases.",
          },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: `${keywordCount} unique commercial stock search tags covering observed asset type, subject, real visual style/materials/lighting, use-cases, and buyer terms.`,
          },
        },
        required: ["title", "description", "keywords"],
      },
    };
    if (!isHydrogen) {
      config.temperature = 0.2;
    }

    return ai.models.generateContent({
      model,
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              data,
              mimeType,
            },
          },
        ],
      },
      config,
    });
  };

  const preferredGeminiModel =
    settings?.geminiModel === "gemini-4-hydrogen" ? "gemini-4-hydrogen" : "gemini-3.1-flash-lite";

  const apiKeyHash = apiKey ? hashKeyForCache(apiKey) : "";
  const liteMarkedUnavailable =
    Boolean(apiKeyHash) && (liteUnavailableKeysCache.get(apiKeyHash) || 0) > Date.now();

  const stages: Array<{
    model: string;
    thinking: ThinkingLevel;
    maxTimeoutMs: number;
    delayBeforeMs: number;
    onlyOnModelMissing?: boolean;
  }> =
    preferredGeminiModel === "gemini-4-hydrogen" || liteMarkedUnavailable
      ? [
          {
            model: "gemini-4-hydrogen",
            thinking: ThinkingLevel.LOW,
            maxTimeoutMs: isServerless ? 9500 : 12000,
            delayBeforeMs: 0,
          },
          {
            model: "gemini-3.1-flash-lite",
            thinking: ThinkingLevel.MINIMAL,
            maxTimeoutMs: isServerless ? 8500 : 10000,
            delayBeforeMs: 0,
            onlyOnModelMissing: true,
          },
        ]
      : [
          {
            model: "gemini-3.1-flash-lite",
            thinking: ThinkingLevel.MINIMAL,
            maxTimeoutMs: isServerless ? 9500 : 11500,
            delayBeforeMs: 0,
          },
          {
            model: "gemini-4-hydrogen",
            thinking: ThinkingLevel.LOW,
            maxTimeoutMs: isServerless ? 8500 : 10000,
            delayBeforeMs: 0,
            onlyOnModelMissing: true,
          },
        ];

  let lastErr: any = null;
  let modelNotFound = false;

  for (let idx = 0; idx < stages.length; idx++) {
    const stage = stages[idx];
    if (stage.onlyOnModelMissing && !modelNotFound) {
      continue;
    }

    if (stage.delayBeforeMs > 0) {
      const waitMs = stage.delayBeforeMs + Math.floor(Math.random() * 120);
      if (requestDeadline - Date.now() <= waitMs + 1600) {
        break;
      }
      await new Promise((r) => setTimeout(r, waitMs));
    }

    const remaining = requestDeadline - Date.now();
    if (remaining < 1600) {
      break;
    }

    try {
      const response = await runGeminiCall(
        stage.model,
        stage.thinking,
        Math.min(stage.maxTimeoutMs, remaining - 150)
      );
      if (!response || !response.text) {
        throw new Error("No response returned from Gemini API");
      }
      const parsed = parseMetadataJsonWithFallback(response.text);
      return sanitizeTransparentAndFormat(parsed, settings || {}, assetType, fileExtension);
    } catch (err: any) {
      lastErr = err;
      const errMsg = String(err?.message || "").toLowerCase();
      const isModelNotFound =
        !isQuotaOrRateError(err) &&
        !isAuthOrAccessError(err) &&
        (Number(err?.status) === 404 ||
          errMsg.includes("not found") ||
          errMsg.includes("not supported for this model") ||
          errMsg.includes("thinking level"));
      const isZeroModelQuota =
        isQuotaOrRateError(err) && /limit:\s*0\b/i.test(String(err?.message || ""));

      if ((isModelNotFound || isZeroModelQuota) && stage.model === "gemini-3.1-flash-lite") {
        modelNotFound = true;
        if (apiKeyHash) {
          setBoundedCache(liteUnavailableKeysCache, apiKeyHash, Date.now() + 5 * 60 * 1000, 64);
        }
        continue;
      }

      if (isModelNotFound) {
        modelNotFound = true;
        continue;
      }

      if (!isTransientBusyError(err)) {
        // Immediate exit on 429 quota, 401/403 invalid key, or bad payload (no retry multiplication)
        throw err;
      }
    }
  }

  throw lastErr || new Error("Gemini AI servers are temporarily busy (503). Please try again in a moment.");
}

const serverGroqModelsCache = new Map<string, { models: string[]; expiresAt: number }>();

async function discoverGroqVisionModels(apiKey: string, preferredModel?: string): Promise<string[]> {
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

  const apiKeyHash = hashKeyForCache(apiKey);
  const cached = serverGroqModelsCache.get(apiKeyHash);
  if (cached && Date.now() < cached.expiresAt && cached.models.length > 0) {
    return applyPreference(cached.models);
  }

  // Prioritize high-token-limit Llama 4 Scout & Maverick first (avoiding 7K ITPM Qwen cap unless needed or explicitly chosen)
  const preferredOrder = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "qwen/qwen3.8-27b",
    "meta-models/muse-spark-open",
  ];
  const fallbackDefaults = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "qwen/qwen3.8-27b",
  ];

  let res: Response | null = null;
  try {
    res = await fetch("https://api.groq.com/openai/v1/models", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(3500),
    });
  } catch {
    return applyPreference(fallbackDefaults);
  }

  if (res.status === 401 || res.status === 403) {
    throw Object.assign(
      new Error("Groq API key is invalid or unauthorized. Please check your key in AI Configuration."),
      { status: res.status }
    );
  }

  if (!res.ok) {
    return applyPreference(fallbackDefaults);
  }

  const payload = await res.json().catch(() => null);
  const allIds: string[] = Array.isArray(payload?.data)
    ? payload.data.map((m: any) => String(m?.id || "")).filter(Boolean)
    : [];

  if (allIds.length === 0) {
    return applyPreference(fallbackDefaults);
  }

  const excluded = /whisper|playai|tts|guard|safeguard|embed|orpheus|allam|compound/i;
  const visionCandidates = allIds.filter(
    (id) =>
      !excluded.test(id) &&
      /(qwen3\.8|muse-spark|vision|\bvl\b|pixtral|llava|gemma-3|llama-4|multimodal|omni)/i.test(id)
  );

  if (visionCandidates.length === 0) {
    throw Object.assign(
      new Error(
        "Groq key has no vision-capable model (such as Llama 4 Scout or Qwen 3.8) enabled in Groq Console -> Model Permissions. Enable a vision model in Groq Console or use a Gemini API key."
      ),
      { status: 403 }
    );
  }

  const ordered = [
    ...preferredOrder.filter((id) => visionCandidates.includes(id)),
    ...visionCandidates.filter((id) => !preferredOrder.includes(id)),
  ];

  setBoundedCache(
    serverGroqModelsCache,
    apiKeyHash,
    {
      models: ordered,
      expiresAt: Date.now() + 5 * 60 * 1000,
    },
    64
  );

  return applyPreference(ordered);
}

export async function generateGroqMetadataServer(params: {
  base64Image: string;
  apiKey: string;
  prompt: string;
  settings: any;
  assetType?: string;
  fileExtension?: string;
  isServerless?: boolean;
}) {
  const {
    base64Image,
    apiKey,
    prompt,
    settings,
    assetType = "Photo",
    fileExtension,
    isServerless = false,
  } = params;

  const candidateModels = await discoverGroqVisionModels(apiKey, settings?.groqModel);
  const deadline = Date.now() + (isServerless ? 8800 : 16000);
  let lastError: any = null;

  for (const modelName of candidateModels) {
    let useJsonMode = true;
    let useReasoningNone = /qwen3\.8/i.test(modelName);

    for (let attempt = 0; attempt < 3; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < 1600) {
        throw lastError || Object.assign(new Error("Groq request timed out under load."), { status: 504 });
      }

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
                    url: base64Image,
                  },
                },
              ],
            },
          ],
        };
        if (useJsonMode) {
          bodyPayload.response_format = { type: "json_object" };
        }
        if (useReasoningNone) {
          bodyPayload.reasoning_effort = "none";
        }

        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(bodyPayload),
          signal: AbortSignal.timeout(Math.min(8200, remaining - 150)),
        });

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
          throw Object.assign(new Error(msg), { status: response.status });
        }

        const content = result?.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error("No response content returned from Groq");
        }

        const parsed = parseMetadataJsonWithFallback(content);
        return sanitizeTransparentAndFormat(parsed, settings || {}, assetType, fileExtension);
      } catch (err: any) {
        lastError = err;
        const status = Number(err?.status || 0);
        const msg = String(err?.message || "");
        const upper = msg.toUpperCase();

        if (status === 400 && useReasoningNone && /reasoning_effort/i.test(msg)) {
          useReasoningNone = false;
          continue;
        }
        if (status === 400 && useJsonMode && /response_format|json_object|json/i.test(msg)) {
          useJsonMode = false;
          continue;
        }
        if (status === 401 || status === 403 || upper.includes("INVALID_API_KEY") || upper.includes("UNAUTHORIZED")) {
          throw Object.assign(new Error(`Groq API Error: ${msg}`), { status: status || 401 });
        }
        if (status === 429 || upper.includes("RATE LIMIT")) {
          throw Object.assign(new Error(`Groq API Error: ${msg}`), { status: 429 });
        }
        // On 404 (model access disabled) or 503, move to next candidate model
        break;
      }
    }
  }

  const finalMsg = String(lastError?.message || "Failed to generate metadata via Groq");
  if (/does not exist|do not have access/i.test(finalMsg)) {
    throw Object.assign(
      new Error(
        `Groq API Error: No vision model could be accessed on this Groq key (${finalMsg}). Check Groq Console -> Model Permissions or use a Gemini API key.`
      ),
      { status: 403 }
    );
  }
  throw Object.assign(new Error(`Groq API Error: ${finalMsg}`), {
    status: Number(lastError?.status || 500),
  });
}

export function applyCors(req: any, res: any): boolean {
  const originHeader = String(req?.headers?.origin || "").trim();
  if (originHeader) {
    const expectedHost = String(req?.headers?.["x-forwarded-host"] || req?.headers?.host || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    let allowed = false;
    try {
      const parsedOrigin = new URL(originHeader);
      if (expectedHost && parsedOrigin.host.toLowerCase() === expectedHost) {
        allowed = true;
      } else if (process.env.APP_URL) {
        const configured = new URL(process.env.APP_URL);
        if (parsedOrigin.origin.toLowerCase() === configured.origin.toLowerCase()) {
          allowed = true;
        }
      }
    } catch {
      allowed = false;
    }
    if (allowed) {
      res.setHeader("Access-Control-Allow-Origin", originHeader);
      res.setHeader("Vary", "Origin");
    }
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}

