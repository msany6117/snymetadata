import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const repairAiClientCache = new Map<string, GoogleGenAI>();
function getAiClient(customKey?: string) {
  const trimmed = typeof customKey === "string" ? customKey.trim() : "";
  const effectiveKey = trimmed || process.env.GEMINI_API_KEY || "";
  if (effectiveKey && repairAiClientCache.has(effectiveKey)) {
    return repairAiClientCache.get(effectiveKey)!;
  }
  const client = new GoogleGenAI({
    apiKey: effectiveKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
  if (effectiveKey) {
    if (repairAiClientCache.size > 64) repairAiClientCache.clear();
    repairAiClientCache.set(effectiveKey, client);
  }
  return client;
}

function safeParseJsonObject(rawText: string): any {
  const cleaned = rawText.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("AI response did not contain valid JSON.");
  }
}

function extractCleanUpstreamError(err: any, fallbackMsg: string): string {
  const raw = String(err?.message || fallbackMsg || "").trim();
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    return "Google Gemini API rate limit reached on your API key. Please wait a moment or add another key.";
  }
  if (raw.includes("API_KEY_INVALID") || raw.includes("API key not valid")) {
    return "Gemini API key is invalid or unauthorized. Please check your key in AI Configuration.";
  }
  return raw || fallbackMsg;
}

function applyCors(req: any, res: any): boolean {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}

export default async function handler(req: any, res: any) {
  if (applyCors(req, res)) return;
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { glslCode, canvasCode, errorLog, conceptTitle, apiKey, apiKeys } = req.body || {};
    const arrayFirstKey = Array.isArray(apiKeys)
      ? apiKeys.map((k: any) => (typeof k === "string" ? k.trim() : String(k?.key || "").trim())).find(Boolean) || ""
      : "";
    const customKey = (typeof apiKey === "string" ? apiKey.trim() : "") || arrayFirstKey;
    const effectiveKey = customKey || (process.env.GEMINI_API_KEY || "").trim();
    if (!effectiveKey) {
      return res.status(400).json({
        error: "API key required. Please add your Gemini API key in AI Configuration.",
      });
    }
    const ai = getAiClient(effectiveKey);

    if (glslCode) {
      const repairPrompt = `Fix the WebGL2 GLSL ES 3.00 error in this fragment shader helper defining vec4 renderBackground(vec2 uv, vec2 p, float aspect).
DO NOT include #version, precision, out vec4, or uniform declarations.
Concept: ${conceptTitle || "Abstract Background"}
Compiler Error:
${errorLog}

Broken GLSL:
${glslCode}`;

      let parsed: any = null;
      for (const repairCfg of [
        { model: "gemini-4-hydrogen", thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
        { model: "gemini-3.1-flash-lite", thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
      ]) {
        try {
          const r = await ai.models.generateContent({
            model: repairCfg.model,
            contents: repairPrompt,
            config: {
              thinkingConfig: repairCfg.thinkingConfig,
              abortSignal: AbortSignal.timeout(12000),
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: { glslCode: { type: Type.STRING } },
                required: ["glslCode"],
              },
            },
          });
          const p = safeParseJsonObject(r.text || "");
          if (p?.glslCode) {
            parsed = p;
            break;
          }
        } catch {
          // Try fallback model
        }
      }
      if (!parsed?.glslCode) throw new Error("Failed to repair GLSL shader.");
      return res.status(200).json({ glslCode: parsed.glslCode });
    }

    if (canvasCode) {
      const repairPrompt = `Fix the JavaScript runtime/syntax error in this Canvas 2D body receiving (ctx, w, h, api). Keep all visual layers & api.palette bindings intact.
Error: ${errorLog}
Broken Code:
${canvasCode}`;
      const r = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: repairPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: AbortSignal.timeout(12000),
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: { canvasCode: { type: Type.STRING } },
            required: ["canvasCode"],
          },
        },
      });
      const parsed = safeParseJsonObject(r.text || "");
      if (!parsed?.canvasCode) throw new Error("Failed to repair Canvas code.");
      return res.status(200).json({ canvasCode: parsed.canvasCode });
    }

    return res.status(400).json({ error: "No glslCode or canvasCode provided for repair." });
  } catch (err: any) {
    return res.status(500).json({ error: extractCleanUpstreamError(err, "Repair failed") });
  }
}
