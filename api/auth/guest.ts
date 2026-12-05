import crypto from "crypto";

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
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
