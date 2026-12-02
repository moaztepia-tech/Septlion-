import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@1.6.0";
import { type Context, GEMINI_FALLBACK_MODEL, GEMINI_MODEL, buildGeminiRequest, catalogSummary, buildRequest, cleanContext, createRateLimiter, guardReply, interpretGeminiResponse, interpretResponse, validInput } from "./interpret.ts";

// Optional AI guidance for the public request composer. The browser's local parser stays
// authoritative: any failure here returns no result and the buyer keeps the local answer.
// Provider: Google Gemini (free tier) when GEMINI_API_KEY is set, otherwise Claude when
// ANTHROPIC_API_KEY is set. Contact details are removed before the text leaves SEPTLION.
const allowedOrigins = new Set(["https://septlion.com", "https://www.septlion.com"]);
for (const value of (Deno.env.get("SEPTLION_ALLOWED_ORIGINS") || "").split(",")) {
  try { const u = new URL(value.trim()); if (u.protocol === "https:" && u.origin === value.trim()) allowedOrigins.add(u.origin); } catch {}
}
const withinLimit = createRateLimiter(6);
const apiKey = Deno.env.get("ANTHROPIC_API_KEY") || "";
const client = apiKey ? new Anthropic({ apiKey, timeout: 12000, maxRetries: 0 }) : null;
const geminiKey = Deno.env.get("GEMINI_API_KEY") || "";
const geminiModel = (Deno.env.get("GEMINI_MODEL") || GEMINI_MODEL).replace(/[^a-z0-9.\-]/gi, "");
const geminiFallback = (Deno.env.get("GEMINI_FALLBACK_MODEL") || GEMINI_FALLBACK_MODEL).replace(/[^a-z0-9.\-]/gi, "");

// The public catalog, read from trade-api and kept for 10 minutes, so the reader knows what SEPTLION offers.
let catalogCache = { text: "", until: 0 };
async function catalog() {
  if (Date.now() < catalogCache.until) return catalogCache.text;
  try {
    const base = Deno.env.get("SUPABASE_URL") || "", key = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const res = await fetch(`${base}/functions/v1/trade-api`, { method: "POST", headers: { "Content-Type": "application/json", apikey: key }, body: JSON.stringify({ action: "catalog.public" }), signal: AbortSignal.timeout(1500) });
    const body = res.ok ? await res.json() : null;
    catalogCache = { text: catalogSummary(body?.items), until: Date.now() + 600000 };
  } catch { catalogCache = { text: catalogCache.text, until: Date.now() + 60000 }; }
  return catalogCache.text;
}

// The fast model (about 1.2 s) gets up to 4.5 s; if it fails, the larger model answers in the time left,
// so the function always replies within about 6.5 s, before the browser stops waiting at 7 s.
async function askGemini(text: string, context: Context) {
  const t0 = Date.now();
  const cat = await catalog();
  const first = await callGemini(geminiModel, text, context, cat, Math.min(4500, 6500 - (Date.now() - t0)), Date.now() - t0);
  if (first) return first;
  const left = 6500 - (Date.now() - t0);
  return left > 1500 ? callGemini(geminiFallback, text, context, cat, left, 0) : null;
}

// One log line per request (no buyer text): how long it took and how Gemini answered.
async function callGemini(model: string, text: string, context: Context, cat: string, budgetMs: number, catalogMs: number) {
  const t0 = Date.now();
  const log: Record<string, unknown> = { model, catalogMs };
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
      body: JSON.stringify(buildGeminiRequest(text, context, cat)),
      signal: AbortSignal.timeout(Math.max(1500, budgetMs)),
    });
    log.status = res.status;
    const body = await res.json().catch(() => null);
    if (!res.ok) { log.apiStatus = body?.error?.status; return null; }
    log.finishReason = body?.candidates?.[0]?.finishReason ?? body?.promptFeedback?.blockReason;
    log.thoughtTokens = body?.usageMetadata?.thoughtsTokenCount;
    log.outTokens = body?.usageMetadata?.candidatesTokenCount;
    const result = interpretGeminiResponse(body);
    log.ok = !!result;
    return result ? { ...result, reply: guardReply(result.reply, text, result.fields.product || context.fields.product || '', cat) } : null;
  } catch (error) {
    log.error = (error as Error)?.name || "error";
    return null;
  } finally {
    log.ms = Date.now() - t0;
    console.log("[Septlion interpreter]", JSON.stringify(log));
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") || "";
  const allowed = allowedOrigins.has(origin);
  const headers = {
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "600",
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
  };
  const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (!allowed) return out({ error: "الطلب غير مسموح" }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return out({ error: "Method not allowed" }, 405);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (!withinLimit(ip)) return out({ error: "حاول بعد دقيقة" }, 429);
  if (Number(req.headers.get("Content-Length")) > 16000) return out({ error: "Request too large" }, 413);
  let text: unknown;
  let context: Context = { fields: {}, history: [] };
  try { const raw = await req.text(); if (raw.length > 16000) return out({ error: "Request too large" }, 413); const body = JSON.parse(raw); text = body?.text; context = cleanContext(body?.context); }
  catch { return out({ error: "بيانات غير صالحة" }, 400); }
  if (!validInput(text)) return out({ error: "اكتب وصفًا لا يتجاوز ٤٠٠٠ حرف" }, 400);
  if (geminiKey) {
    try {
      const interpreted = await askGemini(text, context);
      return interpreted ? out(interpreted) : out({ result: null, mode: "unavailable" }, 503);
    } catch {
      console.error("[Septlion interpreter] Gemini request failed");
      return out({ result: null, mode: "unavailable" }, 503);
    }
  }
  if (!client) return out({ result: null, mode: "unavailable" }, 503);
  try {
    const message = await client.messages.create(buildRequest(text, context));
    const interpreted = interpretResponse(message);
    return interpreted ? out(interpreted) : out({ result: null, mode: "unavailable" }, 503);
  } catch (error) {
    const status = error instanceof Anthropic.APIError ? error.status : "network";
    console.error("[Septlion interpreter] provider request failed:", status);
    return out({ result: null, mode: "unavailable" }, 503);
  }
});
