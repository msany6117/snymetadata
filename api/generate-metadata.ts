import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

export const config = {
  maxDuration: 60,
};

const aiClientCache = new Map<string, GoogleGenAI>();
const liteUnavailableKeysCache = new Map<string, number>();
const serverGroqModelsCache = new Map<string, { models: string[]; expiresAt: number }>();

function getAiClient(customKey?: string) {
  const trimmed = typeof customKey === "string" ? customKey.trim() : "";
  const effectiveKey = trimmed || process.env.GEMINI_API_KEY || "";
  if (effectiveKey && aiClientCache.has(effectiveKey)) {
    return aiClientCache.get(effectiveKey)!;
  }
  const client = new GoogleGenAI({
    apiKey: effectiveKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  if (effectiveKey) {
    if (aiClientCache.size > 64) aiClientCache.clear();
    aiClientCache.set(effectiveKey, client);
  }
  return client;
}

function safeParseJsonObject(rawText: string): any {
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

function parseMetadataJsonWithFallback(rawText: string): any {
  try {
    return safeParseJsonObject(rawText);
  } catch {
    const titleMatch = rawText.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const descMatch = rawText.match(/"description"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const keywordsMatch = rawText.match(/"keywords"\s*:\s*\[([\s\S]*?)(?:\]|$)/);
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

function isQuotaOrRateError(err: any): boolean {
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

function isAuthOrAccessError(err: any): boolean {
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

function isTransientBusyError(err: any): boolean {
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

function extractCleanUpstreamError(err: any, fallbackMsg: string): string {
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
  return raw || fallbackMsg;
}

function getFormatLabel(
  fileExtension?: string,
  assetType = "Photo",
  isTransparent = false
): { extUpper: string; phrase: string } {
  const ext = (fileExtension || "").toLowerCase().replace(/^\./, "");
  const extUpper = ext.toUpperCase();
  if (ext === "psd" || assetType === "PSD") {
    return {
      extUpper: "PSD",
      phrase: isTransparent ? "transparent layered PSD template" : "layered PSD Photoshop template",
    };
  }
  if (ext === "eps") return { extUpper: "EPS", phrase: "EPS vector illustration" };
  if (ext === "ai") return { extUpper: "AI", phrase: "AI vector illustration" };
  if (ext === "svg") return { extUpper: "SVG", phrase: "SVG vector graphic" };
  if (ext === "pdf") return { extUpper: "PDF", phrase: "PDF vector graphic" };
  if (ext === "png")
    return { extUpper: "PNG", phrase: isTransparent ? "transparent PNG" : "PNG graphic" };
  if (ext === "jpg" || ext === "jpeg") {
    return {
      extUpper: "JPG",
      phrase:
        assetType === "Illustration"
          ? "JPG illustration"
          : assetType === "Vector"
            ? "JPG vector graphic"
            : "JPG photo",
    };
  }
  if (ext === "webp")
    return { extUpper: "WEBP", phrase: isTransparent ? "transparent WebP graphic" : "WebP image" };
  if (["mp4", "mov", "avi", "mkv", "webm", "mpg"].includes(ext))
    return { extUpper: extUpper || "MP4", phrase: `${extUpper || "MP4"} stock video` };
  if (assetType === "Vector") return { extUpper: "VECTOR", phrase: "vector illustration" };
  if (assetType === "Illustration") return { extUpper: "ILLUSTRATION", phrase: "digital illustration" };
  if (assetType === "Video") return { extUpper: "VIDEO", phrase: "stock video footage" };
  return { extUpper: extUpper || "PHOTO", phrase: "stock photo" };
}

function buildSeoPrompt(settings: any, assetType = "Photo", fileExtension?: string): string {
  const platform = settings?.platform || "Adobe Stock";
  const titleLength = settings?.titleLength || "20-200";
  const keywordCount = settings?.keywordCount || 30;
  const isTransparent = Boolean(settings?.transparentBackground);
  const includeFormat = Boolean(settings?.includeFormatInTitle);
  const { extUpper, phrase } = getFormatLabel(fileExtension, assetType, isTransparent);

  const targetLen =
    titleLength === "20-50"
      ? "38-50 chars"
      : titleLength === "20-100"
        ? "70-100 chars"
        : "100-170 chars (min 85)";

  return `${platform} stock SEO JSON {"title","description","keywords"}.
Context: Type=${assetType},${includeFormat ? ` Format=${extUpper}(${phrase}),` : ""} Title=${targetLen}, Tags=${keywordCount} exact, Transparent=${isTransparent ? "YES" : "AUTO"}.
Title: [Style: Modern/Minimalist/Flat/3D/Corporate/Geometric] + [Theme/Purpose] + [Asset Type: Poster/Flyer/Banner/Brochure/Social Media Post/Vector Illustration/Icon Set/Pattern/Abstract Background/3D Illustration/Logo/Mockup/Cutout/Photo]. Do NOT copy inner text or list colors. ${
    includeFormat ? `Include ${extUpper}.` : `No file extensions (${extUpper}/JPG/PNG/EPS/AI/SVG/PSD/PDF).`
  } ${
    isTransparent
      ? 'Include "isolated on transparent background"; forbid "white background".'
      : 'Note "transparent background" only if transparent.'
  }${settings?.prefix ? ` Start:"${settings.prefix}".` : ""}${settings?.suffix ? ` End:"${settings.suffix}".` : ""}
Tags: High-volume buyer terms first (Asset Type, Theme/Purpose, Style, Use-Cases, ${extUpper.toLowerCase()}, ${assetType.toLowerCase()}).${
    isTransparent ? ' Must include "transparent","transparent background","png","isolated","cutout","no background".' : ""
  } No duplicates/fillers${settings?.negativeKeywords ? `/banned:${settings.negativeKeywords}` : ""}.`;
}

function sanitizeTransparentAndFormat(
  result: any,
  settings: any,
  assetType = "Photo",
  fileExtension?: string
) {
  const keywordCount = Number(settings?.keywordCount) || 30;
  const isTransparent = Boolean(settings?.transparentBackground);
  const { extUpper } = getFormatLabel(fileExtension, assetType, isTransparent);

  let title = String(result?.title || "Stock Asset").trim();
  let description = String(result?.description || "").trim();
  let keywords: string[] = Array.isArray(result?.keywords)
    ? result.keywords.map((k: any) => String(k).trim()).filter((k: string) => k.length > 0)
    : [];

  const negList = String(settings?.negativeKeywords || "")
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

  if (Boolean(settings?.includeFormatInTitle)) {
    if (extUpper && extUpper !== "PHOTO" && extUpper !== "ILLUSTRATION" && extUpper !== "VIDEO") {
      const extRegex = new RegExp(`\\b${extUpper}\\b`, "i");
      if (!extRegex.test(title)) {
        if (extUpper === "EPS" || extUpper === "AI" || extUpper === "SVG") {
          title = /\bvector\b/i.test(title)
            ? title.replace(/\bvector\b/i, `${extUpper} Vector`)
            : `${title} ${extUpper} Vector`;
        } else {
          title = `${title} ${extUpper}`;
        }
      }
    } else if (assetType === "Vector" && !/\bvector\b/i.test(title)) {
      title = `${title} Vector`;
    }
  } else {
    title = title
      .replace(/(?:,\s*|\s+)(?:(?:EPS|AI|SVG|PDF)\s+Vector|JPG|JPEG|PNG|PSD|EPS|AI|SVG|PDF|WEBP|MP4)$/i, "")
      .trim();
  }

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

  if (settings?.prefix && !title.toLowerCase().startsWith(settings.prefix.trim().toLowerCase())) {
    title = `${settings.prefix.trim()} ${title}`;
  }
  if (settings?.suffix && !title.toLowerCase().endsWith(settings.suffix.trim().toLowerCase())) {
    title = `${title} ${settings.suffix.trim()}`;
  }

  return { title, description, keywords };
}

function parseImageDataPayload(base64Image: string): { mimeType: string; data: string } {
  let mimeType = "image/jpeg";
  let data = "";
  if (base64Image.startsWith("data:")) {
    const commaIdx = base64Image.indexOf(",");
    const header = commaIdx >= 0 ? base64Image.slice(0, commaIdx) : base64Image;
    data = commaIdx >= 0 ? base64Image.slice(commaIdx + 1).trim() : "";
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
    mimeType = allowedMimes.has(detected) ? detected : "image/jpeg";
  } else {
    data = base64Image.trim();
  }

  if (!data || data.length < 16) {
    throw Object.assign(
      new Error("Image payload is empty or corrupted. Please try re-uploading the asset."),
      { status: 400 }
    );
  }
  return { mimeType, data };
}

async function generateGeminiMetadataWithRecovery(params: {
  apiKey: string;
  data: string;
  mimeType: string;
  prompt: string;
  keywordCount: number;
  settings: any;
  assetType?: string;
  fileExtension?: string;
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
  } = params;

  const ai = getAiClient(apiKey);
  const requestDeadline = Date.now() + 18000;

  const runGeminiCall = (model: string, thinkingLevel: ThinkingLevel, timeoutMs: number) => {
    const isHydrogen = model === "gemini-4-hydrogen";
    const config: any = {
      maxOutputTokens: isHydrogen ? 1536 : 768,
      thinkingConfig: { thinkingLevel },
      abortSignal: AbortSignal.timeout(Math.max(2000, timeoutMs)),
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Commercial stock title: Style + Subject/Theme + Asset Type.",
          },
          description: {
            type: Type.STRING,
            description: "Concise commercial stock description and use-cases.",
          },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: `${keywordCount} commercial stock keywords.`,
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
  const liteMarkedUnavailable =
    Boolean(apiKey) && (liteUnavailableKeysCache.get(apiKey) || 0) > Date.now();

  const candidateModels =
    preferredGeminiModel === "gemini-4-hydrogen" || liteMarkedUnavailable
      ? [
          { model: "gemini-4-hydrogen", thinking: ThinkingLevel.LOW, timeoutMs: 12000 },
          { model: "gemini-3.1-flash-lite", thinking: ThinkingLevel.MINIMAL, timeoutMs: 10000, fallbackOnly: true },
        ]
      : [
          { model: "gemini-3.1-flash-lite", thinking: ThinkingLevel.MINIMAL, timeoutMs: 11000 },
          { model: "gemini-4-hydrogen", thinking: ThinkingLevel.LOW, timeoutMs: 11000, fallbackOnly: true },
        ];

  let lastErr: any = null;
  let allowAlternateModelFallback = false;

  for (const stage of candidateModels) {
    if (stage.fallbackOnly && !allowAlternateModelFallback) {
      continue;
    }
    const remaining = requestDeadline - Date.now();
    if (remaining < 2000) break;

    try {
      const response = await runGeminiCall(
        stage.model,
        stage.thinking,
        Math.min(stage.timeoutMs, remaining - 200)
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
        allowAlternateModelFallback = true;
        if (apiKey) {
          if (liteUnavailableKeysCache.size > 64) liteUnavailableKeysCache.clear();
          liteUnavailableKeysCache.set(apiKey, Date.now() + 5 * 60 * 1000);
        }
        continue;
      }

      if (isModelNotFound) {
        allowAlternateModelFallback = true;
        continue;
      }

      throw err;
    }
  }

  throw lastErr || new Error("Gemini AI servers are temporarily busy. Please retry.");
}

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

  const cached = serverGroqModelsCache.get(apiKey);
  if (cached && Date.now() < cached.expiresAt && cached.models.length > 0) {
    return applyPreference(cached.models);
  }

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
      headers: { Authorization: `Bearer ${apiKey}` },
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

  serverGroqModelsCache.set(apiKey, {
    models: ordered,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  return applyPreference(ordered);
}

async function generateGroqMetadataServer(params: {
  base64Image: string;
  apiKey: string;
  prompt: string;
  settings: any;
  assetType?: string;
  fileExtension?: string;
}) {
  const {
    base64Image,
    apiKey,
    prompt,
    settings,
    assetType = "Photo",
    fileExtension,
  } = params;

  const candidateModels = await discoverGroqVisionModels(apiKey, settings?.groqModel);
  const deadline = Date.now() + 18000;
  let lastError: any = null;

  for (const modelName of candidateModels) {
    let useJsonMode = true;
    let useReasoningNone = /qwen3\.8/i.test(modelName);

    for (let attempt = 0; attempt < 3; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < 1800) {
        throw lastError || Object.assign(new Error("Groq request timed out under load."), { status: 504 });
      }

      try {
        const bodyPayload: any = {
          model: modelName,
          temperature: 0.2,
          max_tokens: 768,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: base64Image } },
              ],
            },
          ],
        };
        if (useJsonMode) bodyPayload.response_format = { type: "json_object" };
        if (useReasoningNone) bodyPayload.reasoning_effort = "none";

        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(bodyPayload),
          signal: AbortSignal.timeout(Math.min(10000, remaining - 150)),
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

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: "Invalid JSON request payload." });
      }
    }

    const { base64Image, settings, apiKey, provider, assetType, fileExtension } = body || {};

    const customKey = typeof apiKey === "string" ? apiKey.trim() : "";
    if (!customKey) {
      return res.status(400).json({
        error: "API key required. Please add your Gemini or Groq API key in AI Configuration.",
      });
    }

    if (typeof base64Image !== "string" || !base64Image.trim() || base64Image.startsWith("blob:")) {
      return res.status(400).json({
        error:
          "Invalid or missing image preview data. Please re-upload the file or attach a JPG/PNG preview.",
      });
    }

    const { mimeType, data } = parseImageDataPayload(base64Image);
    const dataUri = base64Image.startsWith("data:")
      ? base64Image.trim()
      : `data:${mimeType};base64,${data}`;

    const prompt = buildSeoPrompt(settings || {}, assetType || "Photo", fileExtension);
    const keywordCount = Number(settings?.keywordCount) || 30;

    const useGroq = provider === "Groq" || customKey.startsWith("gsk_");
    const result = useGroq
      ? await generateGroqMetadataServer({
          base64Image: dataUri,
          apiKey: customKey,
          prompt,
          settings: settings || {},
          assetType: assetType || "Photo",
          fileExtension,
        })
      : await generateGeminiMetadataWithRecovery({
          apiKey: customKey,
          data,
          mimeType,
          prompt,
          keywordCount,
          settings: settings || {},
          assetType: assetType || "Photo",
          fileExtension,
        });

    return res.status(200).json(result);
  } catch (err: any) {
    const cleanMsg = extractCleanUpstreamError(err, "AI metadata generation failed");
    const explicitStatus = Number(err?.status || 0);
    if (explicitStatus === 400) {
      return res.status(400).json({ error: cleanMsg, upstreamStatus: 400 });
    }
    const isQuota429 = isQuotaOrRateError(err);
    const isBusy503 = isTransientBusyError(err);
    const isAuth403 = isAuthOrAccessError(err);
    const status = isQuota429 ? 429 : isBusy503 ? 503 : isAuth403 ? 401 : 500;
    return res.status(status).json({
      error: cleanMsg,
      upstreamStatus: isQuota429 ? 429 : isBusy503 ? 503 : isAuth403 ? explicitStatus || 403 : 500,
    });
  }
}
