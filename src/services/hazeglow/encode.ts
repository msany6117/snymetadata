import { parseConfig, type GradientConfig } from "./config";

export function encodeConfig(config: GradientConfig): string {
  const bytes = new TextEncoder().encode(JSON.stringify(config));
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeConfig(encoded: string): GradientConfig {
  try {
    if (typeof encoded !== "string" || !encoded || encoded.length > 65_536) {
      return parseConfig(undefined);
    }
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const jsonText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return parseConfig(JSON.parse(jsonText));
  } catch {
    return parseConfig(undefined);
  }
}
