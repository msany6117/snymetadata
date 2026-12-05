export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method && req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed. Use GET." });
  }
  return res.status(200).json({
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: "gemini-3.1-flash-lite",
  });
}
