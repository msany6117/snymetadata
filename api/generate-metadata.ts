import {
  applyCors,
  buildSeoPrompt,
  extractCleanUpstreamError,
  generateGeminiMetadataWithRecovery,
  generateGroqMetadataServer,
  isAuthOrAccessError,
  isQuotaOrRateError,
  isTransientBusyError,
  parseImageDataPayload,
} from "./_geminiShared.js";

export const config = {
  maxDuration: 60,
};

const ALLOWED_ASSET_TYPES = new Set(["Photo", "Vector", "PSD", "Illustration", "Video"]);

export default async function handler(req: any, res: any) {
  try {
    if (applyCors(req, res)) {
      return;
    }
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method not allowed. Use POST." });
    }

    let body = req.body;
    if (Buffer.isBuffer(body)) {
      if (body.length > 20 * 1024 * 1024) {
        return res.status(413).json({ error: "Request payload too large." });
      }
      body = body.toString("utf8");
    }
    if (typeof body === "string") {
      if (body.length > 20 * 1024 * 1024) {
        return res.status(413).json({ error: "Request payload too large." });
      }
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: "Invalid JSON request payload." });
      }
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: "Invalid JSON request payload." });
    }

    const { base64Image, settings, apiKey, provider, assetType, fileExtension } = body;

    const customKey = typeof apiKey === "string" ? apiKey.trim() : "";
    if (!customKey || customKey.length > 512) {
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
    const dataUri = `data:${mimeType};base64,${data}`;

    const safeSettings =
      settings && typeof settings === "object" && !Array.isArray(settings) ? settings : {};
    const safeAssetType =
      typeof assetType === "string" && ALLOWED_ASSET_TYPES.has(assetType) ? assetType : "Photo";
    const safeExt =
      typeof fileExtension === "string"
        ? fileExtension.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12)
        : undefined;

    const prompt = buildSeoPrompt(safeSettings, safeAssetType, safeExt);
    const rawKwCount = Number(safeSettings.keywordCount);
    const keywordCount = Number.isFinite(rawKwCount)
      ? Math.max(1, Math.min(60, Math.round(rawKwCount)))
      : 30;

    const useGroq = provider === "Groq" || customKey.startsWith("gsk_");
    const result = useGroq
      ? await generateGroqMetadataServer({
          base64Image: dataUri,
          apiKey: customKey,
          prompt,
          settings: safeSettings,
          assetType: safeAssetType,
          fileExtension: safeExt,
          isServerless: true,
        })
      : await generateGeminiMetadataWithRecovery({
          apiKey: customKey,
          data,
          mimeType,
          prompt,
          keywordCount,
          settings: safeSettings,
          assetType: safeAssetType,
          fileExtension: safeExt,
          isServerless: true,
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
