// Privacy-friendly page-view counter for www.septlion.com.
// No cookies and the IP address is never saved: the daily visitor id is a hash.
// The site may also send a random first-party id it keeps in localStorage (u),
// so the team can recognise a returning visitor. Alerts (email + phone) go to the team
// when a visitor from outside Egypt arrives or anyone opens the request form.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { cleanPath, cleanReferrer, deviceOf, isBot, countryOf, cityOf, cleanLang, cleanSource, cleanSeconds, osOf, browserOf, cleanUid, cleanScroll, cleanLabel, cleanRef, alertKind, MAX_ROWS, MAX_VISIT_ALERTS } from "./visit.ts";
import { TZ_COUNTRY } from "./tz-country.ts";

const allowed = new Set(["https://septlion.com", "https://www.septlion.com"]);

const regions = (() => { try { return new Intl.DisplayNames(["ar"], { type: "region" }); } catch { return null; } })();
const countryName = (c: string) => regions?.of(c) || c;

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") || "";
  const headers = { "Access-Control-Allow-Origin": allowed.has(origin) ? origin : "https://www.septlion.com", "Vary": "Origin" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...headers, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "content-type" } });
  if (req.method !== "POST") return new Response(null, { status: 405, headers });
  if (!allowed.has(origin)) return new Response(null, { status: 204, headers });
  const ua = req.headers.get("User-Agent") || "";
  if (isBot(ua)) return new Response(null, { status: 204, headers });
  let body: Record<string, unknown> = {};
  try { const raw = await req.text(); if (raw.length > 2000) return new Response(null, { status: 413, headers }); body = JSON.parse(raw || "{}"); } catch { /* ignore */ }
  const path = cleanPath(body.p);
  if (!path) return new Response(null, { status: 204, headers });
  const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${day}|${ip}|${ua}|${secret}`));
  const visitor = Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
  const db = createClient(Deno.env.get("SUPABASE_URL")!, secret, { auth: { persistSession: false } }).schema("core");
  const country = countryOf(req.headers, body.tz, TZ_COUNTRY), city = cityOf(req.headers, body.tz);
  const { count: seen } = await db.from("SiteVisit").select("id", { head: true, count: "exact" }).eq("day", day).eq("visitor", visitor);
  if ((seen || 0) >= MAX_ROWS) return new Response(null, { status: 204, headers });
  const firstToday = !seen;
  const { error } = await db.from("SiteVisit").insert({
    day, visitor, path, country, city, uid: cleanUid(body.u),
    device: deviceOf(ua), os: osOf(ua), browser: browserOf(ua), lang: cleanLang(body.l),
    referrer: cleanReferrer(body.r), source: cleanSource(body.s),
    seconds: path === "/e/leave" ? cleanSeconds(body.d) : null,
    scroll: path === "/e/leave" ? cleanScroll(body.sc) : null,
    label: path === "/e/click" ? cleanLabel(body.t) : null,
    ref: path === "/e/request-sent" ? cleanRef(body.x) : null,
  });
  if (error) console.error("[track-visit] insert failed", error.code);
  const kind = error ? null : alertKind(path, country, firstToday);
  const { count: alerts } = kind ? await db.schema("public").from("TeamAlert").select("id", { head: true, count: "exact" }).like("reference", "visit-%").eq("channel", "email").gte("createdAt", day) : { count: 0 };
  if (kind && (alerts || 0) < MAX_VISIT_ALERTS) {
    const where = [country ? countryName(country) : "دولة غير معروفة", city].filter(Boolean).join(" · ");
    const from = cleanSource(body.s) || cleanReferrer(body.r) || "دخول مباشر";
    const subject = kind === "contact" ? `زائر ضغط ${path.startsWith("/e/wa") ? "واتساب" : "البريد"} الآن (${where})، تأكد من وصول رسالته` : kind === "request" ? `زائر فتح نموذج الطلب الآن (${where})` : `زائر من ${where} على الموقع الآن`;
    const text = `${subject}\nالصفحة: ${path === "/e/request-open" ? "نموذج الطلب" : path}\nالجهاز: ${deviceOf(ua)} · ${osOf(ua)}\nالمصدر: ${from}\nالتفاصيل: www.septlion.com/analytics`;
    const { error: alertError } = await db.rpc("site_visit_alert", { p_reference: `visit-${kind}-${visitor}`, p_subject: subject, p_body: text });
    if (alertError) console.error("[track-visit] alert failed", alertError.code);
  }
  return new Response(null, { status: 204, headers });
});
