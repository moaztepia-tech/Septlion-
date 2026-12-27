// Pure helpers for track-visit (tested in tests/track-visit.test.mjs).
const BOT = /bot|crawl|spider|slurp|bing|facebookexternalhit|preview|headless|lighthouse|curl|wget|python|node-fetch|deno|monitor|uptime/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);
export const deviceOf = (ua: string) => /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "desktop";
export function cleanPath(v: unknown): string | null {
  const s = String(v ?? "");
  if (!s.startsWith("/") || s.length > 200) return null;
  const p = s.split(/[?#]/)[0].replace(/\/{2,}/g, "/");
  return /^[\w\-./%]*$/.test(p) ? (p.length > 1 ? p.replace(/\/$/, "") : "/") : null;
}
export function cleanReferrer(v: unknown): string | null {
  try { const u = new URL(String(v ?? "")); if (!/^https?:$/.test(u.protocol)) return null; const h = u.hostname.replace(/^www\./, ""); return h === "septlion.com" ? null : h.slice(0, 100); } catch { return null; }
}
// Country: from the network header when there is one, otherwise from the
// browser's time zone (e.g. "Africa/Khartoum" -> SD). Never from the IP.
export function countryOf(h: Headers, tz?: unknown, tzMap: Record<string, string> = {}): string | null {
  const c = (h.get("cf-ipcountry") || h.get("x-country") || "").toUpperCase();
  if (/^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1") return c;
  const z = cleanTimeZone(tz);
  return z && tzMap[z] ? tzMap[z] : null;
}
export function cleanTimeZone(v: unknown): string | null {
  const s = String(v ?? "");
  return /^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){1,2}$/.test(s) && s.length <= 40 ? s : null;
}
// City: the network header if present, else the time-zone city ("Africa/Cairo" -> "Cairo").
export function cityOf(h: Headers, tz?: unknown): string | null {
  const raw = h.get("cf-ipcity") || h.get("x-city") || "";
  if (raw) { try { const c = decodeURIComponent(raw).trim(); if (c && c.length <= 60 && !/[<>]/.test(c)) return c; } catch { /* ignore */ } }
  const z = cleanTimeZone(tz);
  return z ? z.split("/").pop()!.replace(/_/g, " ") : null;
}
export function cleanLang(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(s) ? s.slice(0, 12) : null;
}
// Campaign source from ?utm_source= (or ?ref=), short and plain only.
export function cleanSource(v: unknown): string | null {
  const s = String(v ?? "").trim().toLowerCase();
  return /^[a-z0-9_.\-]{1,40}$/.test(s) ? s : null;
}
export function cleanSeconds(v: unknown): number | null {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 4 * 3600) : null;
}
export function osOf(ua: string): string {
  return /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Android/i.test(ua) ? "Android" : /Windows/i.test(ua) ? "Windows"
    : /Mac OS X|Macintosh/i.test(ua) ? "macOS" : /CrOS/i.test(ua) ? "ChromeOS" : /Linux/i.test(ua) ? "Linux" : "other";
}
export function browserOf(ua: string): string {
  return /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung"
    : /FBAN|FBAV|Instagram/.test(ua) ? "Facebook/Instagram"
    : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "other";
}
// Random first-party id kept by the site in the visitor's browser (not derived from the device).
export function cleanUid(v: unknown): string | null {
  const s = String(v ?? "");
  return /^[a-z0-9]{16,40}$/.test(s) ? s : null;
}
export function cleanScroll(v: unknown): number | null {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 100) : null;
}
// Text of a clicked button or link: one short line, no markup, no digits runs
// that could be a phone number someone typed into a button label.
export function cleanLabel(v: unknown): string | null {
  const s = String(v ?? "").replace(/\s+/g, " ").trim().replace(/[<>]/g, "").replace(/\d{6,}/g, "…");
  return s ? s.slice(0, 60) : null;
}
export function cleanRef(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return /^[A-Za-z0-9_\-]{3,40}$/.test(s) ? s : null;
}
// Limits for one day: rows kept for one visitor, and visitor alerts sent to the team.
export const MAX_ROWS = 300, MAX_VISIT_ALERTS = 40;
// Which team alert (if any) a visit row should raise.
// "abroad": the first page of the day for a visitor outside Egypt.
// "contact": a visitor pressed WhatsApp or email, so the team can check a message arrived.
// "request": a visitor opened the request form.
export function alertKind(path: string, country: string | null, firstToday: boolean): "abroad" | "request" | "contact" | null {
  if (/^\/e\/(wa|email)(\/|$)/.test(path)) return "contact";
  if (path === "/e/request-open") return "request";
  if (firstToday && !path.startsWith("/e/") && country && country !== "EG") return "abroad";
  return null;
}
