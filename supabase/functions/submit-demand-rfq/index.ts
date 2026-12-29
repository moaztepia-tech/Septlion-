// Public request intake for www.septlion.com: the radar's intent pages and the
// customer site send a buyer's request here without any sign-in. The buyer gives
// a name, company and WhatsApp number (email optional); the request lands in the
// team's radar workbench with an alert, through public.create_public_demand_rfq.
// Abuse guards: allowed origins only, a honeypot field, 5 requests per hour per
// hashed IP. The IP itself is never stored.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { normalizeIntake } from "./intake.ts";

const allowedOrigins = new Set(["https://septlion.com", "https://www.septlion.com"]);
function corsFor(req: Request) {
  const origin = req.headers.get("origin") || "https://septlion.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://septlion.com",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
  };
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsFor(req), "Content-Type": "application/json" },
  });
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsFor(req) });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  const origin = req.headers.get("origin") || "";
  if (origin && !allowedOrigins.has(origin)) return json(req, { error: "Origin not allowed" }, 403);

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json(req, { error: "Invalid request" }, 400);

  const result = normalizeIntake(body as Record<string, unknown>);
  if (result.honeypot) return json(req, { ok: true }, 202);
  if (result.error) return json(req, { error: result.error }, 400);

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const forwarded = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "unknown";
  // Salted, so the address cannot be found again by trying every address.
  const ipHash = await sha256(forwarded.split(",")[0].trim() + "|" + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { count } = await db
    .from("DemandRfqSubmission")
    .select("id", { head: true, count: "exact" })
    .eq("ipHash", ipHash)
    .gte("createdAt", since);

  if ((count || 0) >= 5) return json(req, { error: "Too many requests. Please try again later." }, 429);

  const payload = { ...result.payload, ipHash, userAgent: (req.headers.get("user-agent") || "").slice(0, 500) };
  const { data, error } = await db.rpc("create_public_demand_rfq", { payload });
  if (error) {
    console.error("create_public_demand_rfq", error.message);
    return json(req, { error: "Unable to submit RFQ right now." }, 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  return json(req, {
    ok: true,
    reference: row?.reference,
    message: "RFQ received by Septlion Demand Intelligence.",
  }, 201);
});
