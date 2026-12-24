import crypto from "crypto";

export default async function handler(req: any, res: any) {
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
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const requestedUid =
    typeof body?.uid === "string" && /^guest_[a-z0-9_-]{4,32}$/i.test(body.uid)
      ? body.uid
      : `guest_${crypto.randomBytes(5).toString("hex")}`;

  const user = {
    uid: requestedUid,
    email: "guest@lenslogic.ai",
    role: "user",
    savedSettings: null,
    createdAt: new Date().toISOString(),
  };

  return res.status(200).json({ user, token: "" });
}
