import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = [
  "https://ecolet3p.fr",
  "https://www.ecolet3p.fr",
  "https://ecolet3p.lovable.app",
  "https://id-preview--4d214708-ccf7-4a10-9cb5-0493cee9937c.lovable.app",
  "http://localhost:8080",
  "http://localhost:5173",
];

const buildCorsHeaders = (origin: string | null) => {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Méthode non autorisée" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return new Response(
        JSON.stringify({ error: "Authentification requise" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user || user.is_anonymous) {
      return new Response(
        JSON.stringify({ error: "Session invalide" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: adminRole, error: roleError } = await supabase
      .from("user_roles")
      .select("user_id,role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError) {
      console.error("seo-fix-proposal: échec de vérification du rôle administrateur");
      return new Response(
        JSON.stringify({ error: "Vérification des droits impossible" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!adminRole || adminRole.user_id !== user.id || adminRole.role !== "admin") {
      return new Response(
        JSON.stringify({ error: "Accès administrateur requis" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { pageAudit, auditId } = await req.json();

    if (!pageAudit || !pageAudit.url) {
      return new Response(
        JSON.stringify({ error: "pageAudit with url is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = `Tu es un expert SEO technique francophone. On te donne l'audit d'une page web d'un centre de formation Taxi/VTC/VMDTR à Montrouge (92).

Tu dois générer des corrections CONCRÈTES et APPLICABLES pour chaque problème détecté. Pour chaque fix, fournis :
- Le type : "metadata" (title, description, OG), "jsonld" (données structurées), ou "content" (texte, H1, contenu)
- La catégorie précise (title, description, h1, og_title, og_description, faq_schema, course_schema, breadcrumb, content_length, internal_linking, etc.)
- La valeur actuelle exacte
- La valeur corrigée proposée (prête à copier-coller)
- L'impact (high/medium/low)
- Une explication courte de pourquoi cette correction améliore le SEO

IMPORTANT: Les corrections doivent être directement applicables. Pour les metadata, donne le texte exact. Pour le JSON-LD, donne le JSON complet corrigé. Pour le contenu, donne le texte de remplacement.

Réponds UNIQUEMENT avec un JSON valide, sans markdown, sans backticks.`;

    const userPrompt = `Génère les corrections SEO pour cette page :

URL: ${pageAudit.url}
Score: ${pageAudit.score}/100

Problèmes détectés:
${JSON.stringify(pageAudit.issues, null, 2)}

Recommandations existantes:
${JSON.stringify(pageAudit.recommendations, null, 2)}

Format de réponse attendu:
{
  "fixes": [
    {
      "fix_type": "metadata" | "jsonld" | "content",
      "category": string,
      "current_value": string,
      "proposed_value": string,
      "impact": "high" | "medium" | "low",
      "explanation": string
    }
  ]
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requêtes atteinte, réessayez dans quelques minutes." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Crédits IA insuffisants." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.error("seo-fix-proposal: échec du service IA");
      return new Response(
        JSON.stringify({ error: "Erreur du service IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return new Response(
        JSON.stringify({ error: "Réponse IA vide" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let parsed;
    try {
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("seo-fix-proposal: réponse IA illisible");
      return new Response(
        JSON.stringify({ error: "Impossible de parser la réponse IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Save fixes to database
    if (parsed.fixes?.length && auditId) {
      const rows = parsed.fixes.map((f: any) => ({
        audit_id: auditId,
        page_url: pageAudit.url,
        fix_type: f.fix_type,
        category: f.category,
        current_value: f.current_value || null,
        proposed_value: f.proposed_value,
        impact: f.impact || "medium",
        ai_explanation: f.explanation || null,
        status: "pending",
      }));

      const { error: insertErr } = await supabase.from("seo_fixes").insert(rows);
      if (insertErr) console.error("seo-fix-proposal: échec d’enregistrement des corrections");
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch {
    console.error("seo-fix-proposal: échec du traitement");
    return new Response(
      JSON.stringify({ error: "Erreur interne" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
