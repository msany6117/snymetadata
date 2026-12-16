import express from "express";
import http from "http";
import { createServer as createViteServer } from "vite";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import crypto from "crypto";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  buildSeoPrompt,
  extractCleanUpstreamError as sharedExtractCleanUpstreamError,
  generateGeminiMetadataWithRecovery,
  generateGroqMetadataServer,
  isAuthOrAccessError,
  isQuotaOrRateError,
  isTransientBusyError,
  parseImageDataPayload,
} from "./api/_geminiShared.ts";

dotenv.config();

const DB_PATH = path.join(process.cwd(), "database.json");

// Helper to hash and verify passwords securely using salted scrypt (with timing-safe legacy sha256 verification)
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== "string" || typeof storedHash !== "string" || !storedHash) {
    return false;
  }
  try {
    if (storedHash.startsWith("scrypt:")) {
      const parts = storedHash.split(":");
      if (parts.length !== 3) return false;
      const [, salt, hexHash] = parts;
      if (!salt || !/^[0-9a-f]+$/i.test(hexHash)) return false;
      const expected = Buffer.from(hexHash, "hex");
      const actual = crypto.scryptSync(password, salt, 64);
      return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
    }
    if (!/^[0-9a-f]+$/i.test(storedHash)) return false;
    const legacyHash = crypto.createHash("sha256").update(password).digest("hex");
    const expected = Buffer.from(storedHash, "hex");
    const actual = Buffer.from(legacyHash, "hex");
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

// Initialize and load Database
interface DbSchema {
  users: Array<{
    uid: string;
    email: string;
    passwordHash: string;
    role: "user" | "admin";
    savedSettings: any;
    createdAt: string;
  }>;
  assets: Array<{
    id: string;
    userId: string;
    name: string;
    type: string;
    preview: string;
    title: string;
    description: string;
    keywords: string[];
    status: string;
    errorMsg: string;
    createdAt: string;
  }>;
}

let database: DbSchema = { users: [], assets: [] };
// Keep signing key in environment or ephemeral memory — never write secrets to database.json
let tokenSigningSecret = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");

function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf8");
      const parsed = JSON.parse(data);
      database = {
        users: Array.isArray(parsed?.users) ? parsed.users : [],
        assets: Array.isArray(parsed?.assets) ? parsed.assets : [],
      };
      if (parsed && typeof parsed === "object" && "sessionSecret" in parsed) {
        saveDb();
      }
    } else {
      saveDb();
    }
  } catch (e) {
    console.error("Error loading database:", e);
  }
}

function createSessionToken(user: { uid: string; role: "user" | "admin" }): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: user.uid,
      role: user.role,
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", tokenSigningSecret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { uid: string; role: "user" | "admin" } | null {
  try {
    if (!token || typeof token !== "string" || token.length > 1024) return null;
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expectedSig = crypto.createHmac("sha256", tokenSigningSecret).update(payload).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded?.uid || typeof decoded.exp !== "number" || Date.now() > decoded.exp) {
      return null;
    }
    return {
      uid: String(decoded.uid),
      role: decoded.role === "admin" ? "admin" : "user",
    };
  } catch {
    return null;
  }
}

let saveTimeout: NodeJS.Timeout | null = null;
let saveInFlight = false;
let saveQueued = false;

function writeDbAtomicSync() {
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(database, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

async function writeDbAtomicAsync() {
  if (saveInFlight) {
    saveQueued = true;
    return;
  }
  saveInFlight = true;
  try {
    do {
      saveQueued = false;
      const snapshot = JSON.stringify(database, null, 2);
      const tmpPath = `${DB_PATH}.tmp`;
      await fs.promises.writeFile(tmpPath, snapshot, "utf8");
      await fs.promises.rename(tmpPath, DB_PATH);
    } while (saveQueued);
  } catch (err) {
    console.error("Error saving database:", err);
  } finally {
    saveInFlight = false;
  }
}

function saveDb() {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
  }
  saveTimeout = setTimeout(() => {
    saveTimeout = null;
    writeDbAtomicAsync().catch((err) => {
      console.error("Error saving database in background:", err);
    });
  }, 250);
}

function flushDbOnExit() {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
    try {
      writeDbAtomicSync();
    } catch {
      // ignore flush error during shutdown
    }
  }
}

process.once("SIGINT", () => {
  flushDbOnExit();
  process.exit(0);
});
process.once("SIGTERM", () => {
  flushDbOnExit();
  process.exit(0);
});
process.once("beforeExit", flushDbOnExit);

loadDb();

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.set("trust proxy", 1);

  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    next();
  });

  // Route-scoped JSON limits: large 50MB limit strictly for metadata image payloads; tighter bounds elsewhere
  const largeJsonParser = express.json({ limit: "50mb" });
  const assetJsonParser = express.json({ limit: "5mb" });
  const defaultJsonParser = express.json({ limit: "512kb" });
  app.use(["/api/generate-metadata", "/api/generate-metadata-stream"], largeJsonParser);
  app.use(["/api/assets", "/api/assets/clear"], assetJsonParser);
  app.use(defaultJsonParser);
  app.use(express.urlencoded({ limit: "512kb", extended: true }));

  const SESSION_COOKIE_NAME = "ll_session";

  const parseCookies = (req: express.Request): Record<string, string> => {
    const out: Record<string, string> = {};
    const header = req.headers.cookie;
    if (!header) return out;
    for (const part of header.split(";")) {
      const idx = part.indexOf("=");
      if (idx <= 0) continue;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
    return out;
  };

  const isHttpsRequest = (req: express.Request): boolean => {
    const forwardedProto = String(req.headers["x-forwarded-proto"] || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    return Boolean(req.secure || forwardedProto === "https");
  };

  const setSessionCookie = (req: express.Request, res: express.Response, token: string) => {
    const attrs = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      "HttpOnly",
      `Max-Age=${30 * 24 * 60 * 60}`,
    ];
    if (isHttpsRequest(req)) {
      attrs.push("Secure", "SameSite=None", "Partitioned");
    } else {
      attrs.push("SameSite=Lax");
    }
    res.setHeader("Set-Cookie", attrs.join("; "));
  };

  const clearSessionCookie = (req: express.Request, res: express.Response) => {
    const attrs = [
      `${SESSION_COOKIE_NAME}=`,
      "Path=/",
      "HttpOnly",
      "Max-Age=0",
    ];
    if (isHttpsRequest(req)) {
      attrs.push("Secure", "SameSite=None", "Partitioned");
    } else {
      attrs.push("SameSite=Lax");
    }
    res.setHeader("Set-Cookie", attrs.join("; "));
  };

  const isSafeSameOriginMutation = (req: express.Request): boolean => {
    const secFetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
    if (secFetchSite === "cross-site") {
      return false;
    }
    const expectedHost = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    const originHeader = String(req.headers.origin || "").trim();
    if (originHeader) {
      try {
        const parsedOrigin = new URL(originHeader);
        if (!expectedHost || parsedOrigin.host.toLowerCase() !== expectedHost) {
          return false;
        }
      } catch {
        return false;
      }
    } else {
      const refererHeader = String(req.headers.referer || "").trim();
      if (refererHeader) {
        try {
          const parsedReferer = new URL(refererHeader);
          if (!expectedHost || parsedReferer.host.toLowerCase() !== expectedHost) {
            return false;
          }
        } catch {
          return false;
        }
      }
    }
    return true;
  };

  const extractBearerUser = (req: express.Request) => {
    const authHeader = req.headers.authorization || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (bearerToken) {
      return verifySessionToken(bearerToken);
    }
    const cookies = parseCookies(req);
    const cookieToken = cookies[SESSION_COOKIE_NAME];
    if (!cookieToken) return null;
    const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method.toUpperCase());
    if (isMutating && !isSafeSameOriginMutation(req)) {
      return null;
    }
    return verifySessionToken(cookieToken);
  };

  const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      return res.status(401).json({ error: "Authentication required." });
    }
    (req as any).authUser = authUser;
    next();
  };

  const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (authUser.role !== "admin") {
      return res.status(403).json({ error: "Administrator access required." });
    }
    (req as any).authUser = authUser;
    next();
  };

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

  const sanitizeJsonSafe = (val: unknown, depth = 0): unknown => {
    if (depth > 6) return null;
    if (val === null || val === undefined) return val;
    if (typeof val === "string" || typeof val === "boolean") return val;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    if (Array.isArray(val)) {
      return val.slice(0, 100).map((item) => sanitizeJsonSafe(item, depth + 1));
    }
    if (typeof val === "object") {
      const clean: Record<string, unknown> = Object.create(null);
      const entries = Object.entries(val as Record<string, unknown>).slice(0, 100);
      for (const [k, v] of entries) {
        if (DANGEROUS_KEYS.has(k)) continue;
        clean[k] = sanitizeJsonSafe(v, depth + 1);
      }
      return { ...clean };
    }
    return null;
  };

  // --- AUTHENTICATION ENDPOINTS ---

  // Register Endpoint
  app.post("/api/auth/register", (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }

      const normalizedEmail = email.toLowerCase().trim();
      if (normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }
      if (password.length < 6 || password.length > 128) {
        return res.status(400).json({ error: "Password must be between 6 and 128 characters." });
      }

      const userExists = database.users.some(u => u.email.toLowerCase() === normalizedEmail);
      if (userExists) {
        return res.status(400).json({ error: "This email is already registered." });
      }

      const role: "user" | "admin" = "user";
      const uid = "u_" + crypto.randomBytes(6).toString("hex");

      const newUser = {
        uid,
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        role,
        savedSettings: null,
        createdAt: new Date().toISOString()
      };

      database.users.push(newUser);
      saveDb();

      const token = createSessionToken({ uid: newUser.uid, role: newUser.role });
      setSessionCookie(req, res, token);
      const { passwordHash, ...userResponse } = newUser;
      res.status(201).json({ user: userResponse, token });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: "Registration failed." });
    }
  });

  // Login Endpoint
  app.post("/api/auth/login", (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }
      if (password.length > 128 || email.length > 254) {
        return res.status(400).json({ error: "Invalid email or password format." });
      }

      const normalizedEmail = email.toLowerCase().trim();
      const user = database.users.find(u => u.email.toLowerCase() === normalizedEmail);

      if (!user) {
        return res.status(401).json({ error: "Account not found with this email." });
      }

      if (!verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: "Incorrect password." });
      }

      const token = createSessionToken({ uid: user.uid, role: user.role });
      setSessionCookie(req, res, token);
      const { passwordHash, ...userResponse } = user;
      res.json({ user: userResponse, token });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: "Login failed." });
    }
  });

  // Guest Session Endpoint
  app.post("/api/auth/guest", (req, res) => {
    try {
      const existingSession = extractBearerUser(req);
      const candidateUid =
        typeof req.body?.uid === "string" && /^guest_[a-z0-9_-]{4,32}$/i.test(req.body.uid)
          ? req.body.uid
          : "";

      let user = candidateUid ? database.users.find(u => u.uid === candidateUid) : undefined;
      if (user && existingSession?.uid !== user.uid) {
        // Never allow an unauthenticated caller or different session to hijack an existing guest account
        user = undefined;
      }

      if (!user) {
        const safeUid =
          candidateUid && !database.users.some(u => u.uid === candidateUid)
            ? candidateUid
            : `guest_${crypto.randomBytes(8).toString("hex")}`;
        user = {
          uid: safeUid,
          email: "guest@lenslogic.ai",
          passwordHash: "",
          role: "user",
          savedSettings: null,
          createdAt: new Date().toISOString()
        };
        database.users.push(user);
        saveDb();
      }
      const token = createSessionToken({ uid: user.uid, role: user.role });
      setSessionCookie(req, res, token);
      const { passwordHash, ...userResponse } = user;
      res.json({ user: userResponse, token });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: "Failed to create guest session." });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    clearSessionCookie(req, res);
    res.json({ success: true });
  });

  // Current Session Endpoint
  app.get("/api/auth/me", requireAuth, (req, res) => {
    const authUser = (req as any).authUser as { uid: string; role: "user" | "admin" };
    const user = database.users.find(u => u.uid === authUser.uid);
    if (!user) {
      return res.status(404).json({ error: "Session user not found." });
    }
    const { passwordHash, ...userResponse } = user;
    res.json({ user: userResponse });
  });

  // Update Settings Endpoint
  app.post("/api/users/update", requireAuth, (req, res) => {
    try {
      const authUser = (req as any).authUser as { uid: string; role: "user" | "admin" };
      const { uid, email, savedSettings, role } = req.body || {};
      const targetUid = typeof uid === "string" && uid.trim() ? uid.trim().slice(0, 128) : authUser.uid;

      if (targetUid !== authUser.uid && authUser.role !== "admin") {
        return res.status(403).json({ error: "Forbidden profile update." });
      }
      if (role !== undefined && authUser.role !== "admin") {
        return res.status(403).json({ error: "Administrator privileges required to modify role." });
      }
      const cleanEmail = typeof email === "string" && email.trim()
        ? email.toLowerCase().trim().slice(0, 254)
        : undefined;
      if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ error: "Invalid email format." });
      }
      let cleanSettings = savedSettings === null ? null : undefined;
      if (savedSettings !== undefined && savedSettings !== null) {
        if (typeof savedSettings !== "object" || Array.isArray(savedSettings)) {
          return res.status(400).json({ error: "Invalid settings payload." });
        }
        const sanitized = sanitizeJsonSafe(savedSettings);
        const serialized = JSON.stringify(sanitized);
        if (serialized.length > 128 * 1024) {
          return res.status(413).json({ error: "Settings payload exceeds maximum allowed size." });
        }
        cleanSettings = sanitized;
      }

      const userIndex = database.users.findIndex(u => u.uid === targetUid);
      if (userIndex === -1) {
        if (authUser.role !== "admin") {
          return res.status(404).json({ error: "Account not found." });
        }
        const assignedRole = role === "admin" ? "admin" : "user";
        database.users.push({
          uid: targetUid,
          email: cleanEmail || "anonymous@lenslogic.ai",
          passwordHash: "",
          role: assignedRole,
          savedSettings: cleanSettings ?? null,
          createdAt: new Date().toISOString()
        });
      } else {
        if (cleanSettings !== undefined) {
          database.users[userIndex].savedSettings = cleanSettings;
        }
        if (role && authUser.role === "admin") {
          database.users[userIndex].role = role === "admin" ? "admin" : "user";
        }
        if (cleanEmail) {
          database.users[userIndex].email = cleanEmail;
        }
      }
      saveDb();
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update profile settings." });
    }
  });

  // --- ASSETS ENDPOINTS ---
  const ALLOWED_ASSET_TYPES = new Set(["Photo", "Vector", "PSD", "Illustration", "Video"]);
  const ALLOWED_ASSET_STATUSES = new Set(["idle", "processing", "completed", "error"]);

  const sanitizePreviewValue = (val: unknown): string => {
    if (typeof val !== "string") return "";
    const trimmed = val.trim();
    if (!trimmed) return "";
    if (/^data:image\/(jpeg|jpg|png|webp|gif|heic|heif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
      return trimmed.slice(0, 2_000_000);
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed.slice(0, 2048);
    }
    return "";
  };

  // Load User Assets
  app.get("/api/assets", requireAuth, (req, res) => {
    try {
      const authUser = (req as any).authUser as { uid: string; role: "user" | "admin" };
      const userId = typeof req.query.userId === "string" && req.query.userId.trim()
        ? req.query.userId.trim()
        : authUser.uid;
      if (userId !== authUser.uid && authUser.role !== "admin") {
        return res.status(403).json({ error: "Forbidden asset access." });
      }

      const userAssets = database.assets.filter(a => a.userId === userId);
      res.json(userAssets);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to load assets." });
    }
  });

  // Save/Update Asset
  app.post("/api/assets", requireAuth, (req, res) => {
    try {
      const authUser = (req as any).authUser as { uid: string; role: "user" | "admin" };
      const { id, userId, name, type, preview, title, description, keywords, status, errorMsg, createdAt } = req.body || {};
      const cleanId = typeof id === "string" ? id.trim() : "";
      if (!cleanId || cleanId.length > 128) {
        return res.status(400).json({ error: "Valid asset ID is required." });
      }
      const effectiveUserId = typeof userId === "string" && userId.trim() ? userId.trim().slice(0, 128) : authUser.uid;
      if (effectiveUserId !== authUser.uid && authUser.role !== "admin") {
        return res.status(403).json({ error: "Forbidden asset write." });
      }

      const assetIndex = database.assets.findIndex(a => a.id === cleanId);
      if (assetIndex !== -1 && database.assets[assetIndex].userId !== authUser.uid && authUser.role !== "admin") {
        return res.status(403).json({ error: "Forbidden asset modification." });
      }

      const cleanKeywords = Array.isArray(keywords)
        ? keywords.slice(0, 100).map((k: unknown) => String(k ?? "").trim().slice(0, 120)).filter(Boolean)
        : [];
      const cleanType = typeof type === "string" && ALLOWED_ASSET_TYPES.has(type) ? type : "Photo";
      const cleanStatus = typeof status === "string" && ALLOWED_ASSET_STATUSES.has(status) ? status : "idle";

      const assetData = {
        id: cleanId,
        userId: effectiveUserId,
        name: (typeof name === "string" ? name.trim() : "").slice(0, 300) || "unnamed_asset",
        type: cleanType,
        preview: sanitizePreviewValue(preview),
        title: (typeof title === "string" ? title : "").slice(0, 500),
        description: (typeof description === "string" ? description : "").slice(0, 2500),
        keywords: cleanKeywords,
        status: cleanStatus,
        errorMsg: (typeof errorMsg === "string" ? errorMsg : "").slice(0, 500),
        createdAt: typeof createdAt === "string" && !Number.isNaN(Date.parse(createdAt)) ? createdAt : new Date().toISOString()
      };

      if (assetIndex === -1) {
        database.assets.push(assetData);
      } else {
        database.assets[assetIndex] = {
          ...database.assets[assetIndex],
          ...assetData
        };
      }

      saveDb();
      res.json({ success: true, asset: assetData });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to save asset." });
    }
  });

  // Delete Asset
  app.delete("/api/assets/:id", requireAuth, (req, res) => {
    try {
      const authUser = (req as any).authUser as { uid: string; role: "user" | "admin" };
      const cleanId = typeof req.params?.id === "string" ? req.params.id.trim() : "";
      const existing = database.assets.find(a => a.id === cleanId);
      if (!existing) {
        return res.status(404).json({ error: "Asset not found." });
      }
      if (existing.userId !== authUser.uid && authUser.role !== "admin") {
        return res.status(403).json({ error: "Forbidden asset deletion." });
      }

      database.assets = database.assets.filter(a => a.id !== cleanId);
      saveDb();
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to delete asset." });
    }
  });

  // Clear All Assets for a User
  app.post("/api/assets/clear", requireAuth, (req, res) => {
    try {
      const authUser = (req as any).authUser as { uid: string; role: "user" | "admin" };
      const targetUserId = typeof req.body?.userId === "string" && req.body.userId.trim()
        ? req.body.userId.trim()
        : authUser.uid;
      if (targetUserId !== authUser.uid && authUser.role !== "admin") {
        return res.status(403).json({ error: "Forbidden asset clear." });
      }

      database.assets = database.assets.filter(a => a.userId !== targetUserId);
      saveDb();
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to clear assets." });
    }
  });

  // --- ADMIN PANEL METRICS ---

  app.get("/api/admin/users", requireAdmin, (req, res) => {
    try {
      // Map out sensitive info like passwords and raw API keys
      const safeUsers = database.users.map(({ passwordHash, ...u }) => {
        const apiKeyCount = Array.isArray(u.savedSettings?.apiKeys)
          ? u.savedSettings.apiKeys.filter((k: any) => typeof k?.key === "string" && k.key.trim().length > 0).length
          : 0;
        return {
          ...u,
          hasApiKeys: apiKeyCount > 0,
          apiKeyCount,
          savedSettings: u.savedSettings ? { ...u.savedSettings, apiKeys: undefined } : null,
        };
      });
      res.json(safeUsers);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch admin users." });
    }
  });

  app.get("/api/admin/assets", requireAdmin, (req, res) => {
    try {
      res.json(database.assets);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch admin assets." });
    }
  });

  // --- SHARED GEMINI CLIENT UTILITY ---
  let cachedServerAi: GoogleGenAI | null = null;

  function getAiClient(customKey?: string) {
    const trimmed = typeof customKey === 'string' ? customKey.trim() : '';
    if (trimmed) {
      return new GoogleGenAI({
        apiKey: trimmed,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    if (!cachedServerAi) {
      cachedServerAi = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY || "",
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return cachedServerAi;
  }

  // Gemini Service Health Status
  app.get("/api/gemini/status", (req, res) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY),
      model: "gemini-3.1-flash-lite"
    });
  });

  // SEO prompt & sanitization are imported from ./api/_geminiShared.ts

  const ALLOWED_ASSET_TYPES_AI = new Set(["Photo", "Vector", "PSD", "Illustration", "Video"]);
  const ALLOWED_GEMINI_MODELS = new Set(["gemini-4-hydrogen", "gemini-3.1-flash-lite", "gemini-4-neon"]);

  // --- FAST AI METADATA GENERATION ENDPOINT ---
  app.post("/api/generate-metadata", async (req, res) => {
    try {
      const { base64Image, settings, apiKey, provider, assetType, fileExtension } = req.body || {};

      const customKey = typeof apiKey === 'string' ? apiKey.trim() : '';
      if (!customKey || customKey.length > 512) {
        return res.status(400).json({ 
          error: "API key required. Please add your Gemini or Groq API key in AI Configuration." 
        });
      }

      if (typeof base64Image !== 'string' || !base64Image.trim() || base64Image.startsWith('blob:')) {
        return res.status(400).json({
          error: "Invalid or missing image preview data. Please re-upload the file or attach a JPG/PNG preview."
        });
      }

      const safeSettings = settings && typeof settings === 'object' && !Array.isArray(settings) ? settings : {};
      const safeAssetType = typeof assetType === 'string' && ALLOWED_ASSET_TYPES_AI.has(assetType) ? assetType : 'Photo';
      const safeExt = typeof fileExtension === 'string' ? fileExtension.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) : undefined;
      const safeProvider = provider === 'Groq' ? 'Groq' : 'Gemini';

      const { mimeType, data } = parseImageDataPayload(base64Image);
      const dataUri = `data:${mimeType};base64,${data}`;

      const prompt = buildSeoPrompt(safeSettings, safeAssetType, safeExt);
      const keywordCount = Math.max(1, Math.min(60, Number(safeSettings?.keywordCount) || 30));

      const useGroq = safeProvider === 'Groq' || customKey.startsWith('gsk_');
      const result = useGroq
        ? await generateGroqMetadataServer({
            base64Image: dataUri,
            apiKey: customKey,
            prompt,
            settings: safeSettings,
            assetType: safeAssetType,
            fileExtension: safeExt,
            isServerless: false,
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
            isServerless: false,
          });

      res.json(result);
    } catch (err: any) {
      const cleanMsg = sharedExtractCleanUpstreamError(err, "AI metadata generation failed");
      const explicitStatus = Number(err?.status || 0);
      if (explicitStatus === 400) {
        return res.status(400).json({ error: cleanMsg, upstreamStatus: 400 });
      }
      const isQuota429 = isQuotaOrRateError(err);
      const isBusy503 = isTransientBusyError(err);
      const isAuth403 = isAuthOrAccessError(err);
      const status = isQuota429 ? 429 : isBusy503 ? 503 : isAuth403 ? 401 : 500;
      if (status === 500) {
        console.warn("Metadata generation error:", cleanMsg);
      }
      res.status(status).json({
        error: cleanMsg,
        upstreamStatus: isQuota429 ? 429 : isBusy503 ? 503 : isAuth403 ? (explicitStatus || 403) : 500
      });
    }
  });

  // --- STREAMING METADATA GENERATION ENDPOINT (SSE) ---
  app.post("/api/generate-metadata-stream", async (req, res) => {
    const streamAbortController = new AbortController();
    let clientClosed = false;
    req.on("close", () => {
      clientClosed = true;
      streamAbortController.abort();
    });

    try {
      const { base64Image, settings, apiKey, assetType, fileExtension } = req.body || {};

      const customKey = typeof apiKey === 'string' ? apiKey.trim() : '';
      if (!customKey || customKey.length > 512) {
        return res.status(400).json({ 
          error: "API key required. Please add your Gemini API key in AI Configuration." 
        });
      }

      if (typeof base64Image !== 'string' || !base64Image.trim() || base64Image.startsWith('blob:')) {
        return res.status(400).json({
          error: "Invalid or missing image preview data."
        });
      }

      const { mimeType, data } = parseImageDataPayload(base64Image);
      const safeSettings = settings && typeof settings === 'object' && !Array.isArray(settings) ? settings : {};
      const safeAssetType = typeof assetType === 'string' && ALLOWED_ASSET_TYPES_AI.has(assetType) ? assetType : 'Photo';
      const safeExt = typeof fileExtension === 'string' ? fileExtension.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) : undefined;

      const ai = getAiClient(customKey);
      const prompt = buildSeoPrompt(safeSettings, safeAssetType, safeExt);

      if (clientClosed || res.writableEnded || res.destroyed) return;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");

      const responseStream = await ai.models.generateContentStream({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            { text: prompt },
            {
              inlineData: {
                data,
                mimeType
              }
            }
          ]
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          abortSignal: streamAbortController.signal,
        }
      });

      for await (const chunk of responseStream) {
        if (clientClosed || res.writableEnded || res.destroyed) break;
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }

      if (!clientClosed && !res.writableEnded && !res.destroyed) {
        res.write("data: [DONE]\n\n");
        res.end();
      }
    } catch (err: any) {
      if (clientClosed) return;
      const explicitStatus = Number(err?.status || 0);
      const cleanMsg = sharedExtractCleanUpstreamError(err, "Streaming failed");
      if (explicitStatus !== 400) {
        console.error("Server streaming generation error:", cleanMsg);
      }
      if (!res.headersSent) {
        res.status(explicitStatus === 400 ? 400 : 500).json({ error: cleanMsg });
      } else if (!res.writableEnded && !res.destroyed) {
        res.write(`data: ${JSON.stringify({ error: cleanMsg })}\n\n`);
        res.end();
      }
    }
  });

  // --- GENERAL GEMINI SERVER PROXY ENDPOINTS ---
  app.post("/api/gemini/generate", requireAuth, async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Server Gemini API is not configured." });
      }
      const { prompt, model = "gemini-4-hydrogen", systemInstruction } = req.body || {};
      if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 20000) {
        return res.status(400).json({ error: "Valid prompt (1-20000 characters) is required." });
      }
      const safeModel = typeof model === "string" && ALLOWED_GEMINI_MODELS.has(model) ? model : "gemini-4-hydrogen";
      const safeSystem = typeof systemInstruction === "string" && systemInstruction.trim()
        ? systemInstruction.trim().slice(0, 4000)
        : undefined;

      const ai = getAiClient();

      const response = await ai.models.generateContent({
        model: safeModel,
        contents: prompt.trim(),
        config: safeSystem ? { systemInstruction: safeSystem } : undefined
      });

      res.json({ text: response.text });
    } catch (err: any) {
      const cleanMsg = sharedExtractCleanUpstreamError(err, "Gemini generation failed");
      console.error("Gemini proxy error:", cleanMsg);
      const isQuota = isQuotaOrRateError(err);
      const isBusy = isTransientBusyError(err);
      const isAuth = isAuthOrAccessError(err);
      const status = isQuota ? 429 : isBusy ? 503 : isAuth ? 401 : 500;
      res.status(status).json({ error: cleanMsg });
    }
  });

  app.post("/api/gemini/generate-stream", requireAuth, async (req, res) => {
    const streamAbortController = new AbortController();
    let clientClosed = false;
    req.on("close", () => {
      clientClosed = true;
      streamAbortController.abort();
    });

    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Server Gemini API is not configured." });
      }
      const { prompt, model = "gemini-4-hydrogen", systemInstruction } = req.body || {};
      if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 20000) {
        return res.status(400).json({ error: "Valid prompt (1-20000 characters) is required." });
      }
      const safeModel = typeof model === "string" && ALLOWED_GEMINI_MODELS.has(model) ? model : "gemini-4-hydrogen";
      const safeSystem = typeof systemInstruction === "string" && systemInstruction.trim()
        ? systemInstruction.trim().slice(0, 4000)
        : undefined;

      const ai = getAiClient();

      if (clientClosed || res.writableEnded || res.destroyed) return;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");

      const responseStream = await ai.models.generateContentStream({
        model: safeModel,
        contents: prompt.trim(),
        config: {
          ...(safeSystem ? { systemInstruction: safeSystem } : {}),
          abortSignal: streamAbortController.signal,
        }
      });

      for await (const chunk of responseStream) {
        if (clientClosed || res.writableEnded || res.destroyed) break;
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }

      if (!clientClosed && !res.writableEnded && !res.destroyed) {
        res.write("data: [DONE]\n\n");
        res.end();
      }
    } catch (err: any) {
      if (clientClosed) return;
      const cleanMsg = sharedExtractCleanUpstreamError(err, "Gemini streaming failed");
      console.error("Gemini stream proxy error:", cleanMsg);
      if (!res.headersSent) {
        res.status(500).json({ error: cleanMsg });
      } else if (!res.writableEnded && !res.destroyed) {
        res.write(`data: ${JSON.stringify({ error: cleanMsg })}\n\n`);
        res.end();
      }
    }
  });

  // Never allow unmatched /api/* routes to fall through to Vite/static index.html
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
  });

  // Always return JSON for Express errors on /api/* (e.g. body-parser PayloadTooLargeError or SyntaxError)
  app.use("/api", (err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) return next(err);
    const rawStatus = Number(err?.status || err?.statusCode) || 500;
    const status = [403, 502, 503, 504].includes(rawStatus) ? 500 : rawStatus;
    const message =
      err?.type === "entity.too.large"
        ? "Uploaded image payload is too large for processing. Please try a smaller preview image."
        : status === 400 && err instanceof SyntaxError
          ? "Invalid JSON request body."
          : status >= 500
            ? "Unexpected server API error."
            : String(err?.message || "Invalid API request.");
    res.status(status).json({ error: message });
  });

  // --- VITE DEV OR PROD MIDDLEWARE ---

  if (process.env.NODE_ENV !== "production") {
    const viteReadyPromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer },
      },
      appType: "spa",
    });

    app.use(async (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        return res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
      }
      try {
        const vite = await viteReadyPromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) {
        return res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
