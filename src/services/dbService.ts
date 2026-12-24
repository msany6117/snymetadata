import type { ImageMetadata } from "../types";
import { compressToDataUrl } from "../lib/utils";

const AUTH_TOKEN_STORAGE_KEY = "lenslogic_token";
const USER_STORAGE_KEY = "lenslogic_user";

// Keep bearer token strictly in memory; persistent sessions rely on HttpOnly cookies on same-origin.
let inMemoryAuthToken: string | null = null;
try {
  localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
} catch {
  // Ignore storage restrictions
}

function sameOriginCredentials(targetUrl: string): RequestCredentials {
  return targetUrl.startsWith("/") ? "same-origin" : "omit";
}

function hasCachedSessionUser(): boolean {
  try {
    return Boolean(localStorage.getItem(USER_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token && typeof token === "string" && token.trim() ? token.trim() : null;
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function logoutSession(): Promise<void> {
  setAuthToken(null);
  try {
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    const targetUrl = getApiUrl("/api/auth/logout");
    await fetch(targetUrl, {
      method: "POST",
      credentials: sameOriginCredentials(targetUrl),
    });
  } catch {
    // Offline/serverless ignore
  }
}

export async function ensureGuestSession(existingUid?: string): Promise<any> {
  const targetUrl = getApiUrl("/api/auth/guest");
  const res = await fetch(targetUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: sameOriginCredentials(targetUrl),
    body: JSON.stringify(existingUid ? { uid: existingUid } : {})
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || "Failed to start guest session.");
  }
  const data = await res.json();
  if (data?.token) {
    setAuthToken(data.token);
  }
  if (data?.user) {
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    } catch {
      // Ignore storage quota errors
    }
  }
  return data.user;
}

export async function verifyAuthSession(): Promise<any | null> {
  try {
    const targetUrl = getApiUrl("/api/auth/me");
    const res = await fetch(targetUrl, {
      headers: getAuthHeaders(),
      credentials: sameOriginCredentials(targetUrl),
    });
    if (res.status === 401) {
      setAuthToken(null);
      return null;
    }
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.user) {
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
      } catch {
        // Ignore storage quota errors
      }
      return data.user;
    }
  } catch {
    return null;
  }
  return null;
}

// Helper to determine the backend API base URL
export function getApiUrl(path: string): string {
  const safePath = typeof path === "string" && path.startsWith("/") ? path : `/${String(path || "").replace(/^\/+/, "")}`;
  try {
    const localUrl = localStorage.getItem("LENS_LOGIC_API_URL")?.trim();
    if (localUrl && (localUrl.startsWith("http://") || localUrl.startsWith("https://"))) {
      try {
        const parsed = new URL(localUrl);
        const isSafe =
          (parsed.protocol === "http:" || parsed.protocol === "https:") &&
          !parsed.username &&
          !parsed.password;
        if (!isSafe) {
          localStorage.removeItem("LENS_LOGIC_API_URL");
          return safePath;
        }
        // Ignore any stale API URL override from another deployment/origin so same-origin /api is always preferred
        if (typeof window !== "undefined" && parsed.origin !== window.location.origin) {
          localStorage.removeItem("LENS_LOGIC_API_URL");
          return safePath;
        }
        return `${localUrl.replace(/\/$/, "")}${safePath}`;
      } catch {
        localStorage.removeItem("LENS_LOGIC_API_URL");
        return safePath;
      }
    }
    const envUrl = (import.meta as any).env?.VITE_API_URL;
    if (typeof envUrl === "string" && (envUrl.startsWith("http://") || envUrl.startsWith("https://"))) {
      try {
        const parsedEnv = new URL(envUrl.trim());
        if (
          (parsedEnv.protocol === "http:" || parsedEnv.protocol === "https:") &&
          !parsedEnv.username &&
          !parsedEnv.password
        ) {
          return `${envUrl.trim().replace(/\/$/, "")}${safePath}`;
        }
      } catch {
        // Ignore invalid env URL
      }
    }
  } catch (_) {}
  // Default to relative path which is always safe and on the same origin (no CORS or invalid URL issues)
  return safePath;
}

// Save or update user profile settings
export async function saveUserProfile(uid: string, email: string, data?: Partial<{
  savedApiKey: string;
  savedGroqKey: string;
  savedSettings: any;
  role: "user" | "admin";
}>) {
  if (!getAuthToken() && !hasCachedSessionUser()) {
    return;
  }
  const payload: Record<string, any> = { uid, email };
  if (data && "savedSettings" in data && data.savedSettings !== undefined) {
    if (data.savedSettings && typeof data.savedSettings === "object" && !Array.isArray(data.savedSettings)) {
      const sanitizedSettings = { ...data.savedSettings };
      if ("apiKeys" in sanitizedSettings) {
        const rawKeys = Array.isArray(sanitizedSettings.apiKeys) ? sanitizedSettings.apiKeys : [];
        sanitizedSettings.apiKeyCount = rawKeys.filter(
          (k: any) => typeof k?.key === "string" && k.key.trim().length > 0
        ).length;
        delete sanitizedSettings.apiKeys;
      }
      payload.savedSettings = sanitizedSettings;
    } else {
      payload.savedSettings = data.savedSettings;
    }
  }
  if (data?.role) {
    payload.role = data.role;
  }

  const targetUrl = getApiUrl("/api/users/update");
  const postUpdate = () =>
    fetch(targetUrl, {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      credentials: sameOriginCredentials(targetUrl),
      body: JSON.stringify(payload)
    });

  let res: Response;
  try {
    res = await postUpdate();
  } catch {
    // Offline or cross-origin unreachable; settings remain persisted in localStorage
    return;
  }

  if (res.status === 401) {
    const isGuest = uid.startsWith("guest_") || email === "guest@lenslogic.ai";
    setAuthToken(null);
    if (isGuest) {
      try {
        await ensureGuestSession(uid);
        if (getAuthToken()) {
          res = await postUpdate();
        } else {
          return;
        }
      } catch {
        return;
      }
    } else {
      return;
    }
  }

  // On serverless deployments (e.g. Vercel without DB persistence), 404/405/HTML is expected; keep localStorage state
  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  if (res.status === 404 || res.status === 405 || contentType.includes("text/html")) {
    return;
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || "Failed to update profile settings.");
  }
}

// Fetch user profile (locally cached during login or retrieved if needed)
export async function getUserProfile(uid: string) {
  try {
    const saved = localStorage.getItem(USER_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.uid === uid) {
        return parsed;
      }
    }
  } catch (e) {
    console.error(e);
  }
  return null;
}

// Save an asset to the Express custom database
export async function saveAsset(asset: ImageMetadata, userId: string) {
  try {
    if (!getAuthToken() && !hasCachedSessionUser()) return;
    // Compress preview image to optimize transmission size
    let compressedPreview = asset.preview;
    if (asset.preview) {
      if (asset.preview.startsWith("blob:")) {
        try {
          // Compress the blob: URL on the client side without mutating caller's blob URL reference
          compressedPreview = await compressToDataUrl(asset.preview, 400, 400, 0.7);
        } catch (e) {
          console.warn("Failed to compress blob preview:", e);
        }
      } else if (asset.preview.startsWith("data:image")) {
        compressedPreview = asset.preview;
      }
    }

    const assetData = {
      id: asset.id,
      userId,
      name: asset.fileName || asset.file?.name || "unnamed_asset",
      type: asset.type,
      preview: compressedPreview || "",
      title: asset.title || "",
      description: asset.description || "",
      keywords: asset.keywords || [],
      status: asset.status,
      errorMsg: asset.error || "",
      createdAt: asset.createdAt || new Date().toISOString()
    };

    const targetUrl = getApiUrl("/api/assets");
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      credentials: sameOriginCredentials(targetUrl),
      body: JSON.stringify(assetData)
    });

    if (!res.ok) {
      throw new Error("Failed to save asset.");
    }
  } catch (err) {
    console.error("saveAsset error:", err);
  }
}

// Load all assets for a user
export async function loadUserAssets(userId: string): Promise<ImageMetadata[]> {
  try {
    if (!getAuthToken() && !hasCachedSessionUser()) return [];
    const targetUrl = getApiUrl(`/api/assets?userId=${encodeURIComponent(userId)}`);
    const res = await fetch(targetUrl, {
      headers: getAuthHeaders(),
      credentials: sameOriginCredentials(targetUrl),
    });
    if (!res.ok) {
      throw new Error("Failed to load assets.");
    }
    const data = await res.json();
    if (Array.isArray(data)) {
      return data
        .filter((item: any) => item && typeof item === "object" && typeof item.id === "string")
        .map((item: any) => ({
          id: item.id,
          fileName: typeof item.name === "string" ? item.name : "unnamed_asset",
          type: item.type,
          preview: typeof item.preview === "string" ? item.preview : "",
          title: typeof item.title === "string" ? item.title : "",
          description: typeof item.description === "string" ? item.description : "",
          keywords: Array.isArray(item.keywords) ? item.keywords.map((k: any) => String(k ?? "")) : [],
          status: item.status,
          error: typeof item.errorMsg === "string" ? item.errorMsg : "",
          createdAt: item.createdAt
        }));
    }
  } catch (err) {
    console.error("loadUserAssets error:", err);
  }
  return [];
}

// Delete an asset from database
export async function deleteAssetFromDb(assetId: string) {
  try {
    if (!getAuthToken() && !hasCachedSessionUser()) return;
    const targetUrl = getApiUrl(`/api/assets/${encodeURIComponent(assetId)}`);
    const res = await fetch(targetUrl, {
      method: "DELETE",
      headers: getAuthHeaders(),
      credentials: sameOriginCredentials(targetUrl),
    });
    if (!res.ok) {
      throw new Error("Failed to delete asset.");
    }
  } catch (err) {
    console.error("deleteAssetFromDb error:", err);
  }
}

// Clear all assets for a user from database
export async function clearAllAssetsFromDb(userId: string) {
  try {
    if (!getAuthToken() && !hasCachedSessionUser()) return;
    const targetUrl = getApiUrl("/api/assets/clear");
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      credentials: sameOriginCredentials(targetUrl),
      body: JSON.stringify({ userId })
    });
    if (!res.ok) {
      throw new Error("Failed to clear assets.");
    }
  } catch (err) {
    console.error("clearAllAssetsFromDb error:", err);
  }
}

// Admin function: Load all users
export async function adminLoadAllUsers() {
  const targetUrl = getApiUrl("/api/admin/users");
  const res = await fetch(targetUrl, {
    headers: getAuthHeaders(),
    credentials: sameOriginCredentials(targetUrl),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || "Failed to load admin users.");
  }
  return await res.json();
}

// Admin function: Load all assets for metrics
export async function adminLoadAllAssets() {
  const targetUrl = getApiUrl("/api/admin/assets");
  const res = await fetch(targetUrl, {
    headers: getAuthHeaders(),
    credentials: sameOriginCredentials(targetUrl),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || "Failed to load admin assets.");
  }
  return await res.json();
}
