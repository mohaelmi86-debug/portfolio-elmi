import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const primaryOrigin = "https://elmihdhoirmohamedali.netlify.app";
const configuredOrigin = (Deno.env.get("PORTFOLIO_ALLOWED_ORIGIN") ?? primaryOrigin).replace(/\/$/, "");
const allowedOrigins = new Set([primaryOrigin, configuredOrigin]);
const isAllowedOrigin = (origin: string | null) => !!origin && (
  allowedOrigins.has(origin) ||
  /^https:\/\/deploy-preview-[0-9]+--elmihdhoirmohamedali\.netlify\.app$/.test(origin) ||
  /^https:\/\/[a-z0-9-]+--elmihdhoirmohamedali\.netlify\.app$/.test(origin)
);
const corsHeaders = (origin: string | null): Record<string, string> => ({
  "Vary": "Origin",
  ...(origin && isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});

const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });

const clean = (value: unknown, max = 5000) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  const reply = (body: unknown, status = 200) => json(body, status, origin);
  if (origin && !isAllowedOrigin(origin)) return reply({ error: "Origine non autorisée." }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (req.method !== "POST") return reply({ error: "Méthode non autorisée." }, 405);

  try {
    const payload = await req.json();
    // Honeypot: bots fill this invisible field; respond normally without storing.
    if (clean(payload.website, 200)) return reply({ ok: true });

    const name = clean(payload.name, 120);
    const email = clean(payload.email, 254).toLowerCase();
    const message = clean(payload.message, 5000);
    const requestType = clean(payload.request_type, 30);
    const allowedTypes = ["devis", "partenariat", "investissement", "collaboration", "autre"];

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        message.length < 10 || !allowedTypes.includes(requestType) ||
        payload.consent !== true) {
      return reply({ error: "Vérifiez les champs obligatoires et le consentement." }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Configuration serveur submit-lead manquante.");
      return reply({ error: "Service temporairement indisponible." }, 503);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await admin.from("contact_leads").insert({
      name,
      email,
      organization: clean(payload.organization, 160) || null,
      request_type: requestType,
      service_slug: clean(payload.service_slug, 80) || null,
      project_slug: clean(payload.project_slug, 80) || null,
      budget_range: clean(payload.budget_range, 80) || null,
      timeline: clean(payload.timeline, 80) || null,
      message,
      consent_at: new Date().toISOString(),
      source: "portfolio",
    });
    if (error) {
      console.error("Insertion lead échouée:", error.code);
      return reply({ error: "Impossible d'enregistrer la demande." }, 500);
    }
    return reply({ ok: true, message: "Demande enregistrée." }, 201);
  } catch {
    return reply({ error: "Requête invalide." }, 400);
  }
});
