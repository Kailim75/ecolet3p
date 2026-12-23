import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { escapeHtml, oneLine } from "../_shared/html.ts";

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
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Vary": "Origin",
  };
};

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    // Champs bornés ; les versions échappées servent à l'e-mail HTML.
    const text = (v: unknown, max: number) => oneLine(v, max);
    const firstName = text(body?.firstName, 100);
    const lastName = text(body?.lastName, 100);
    const phone = text(body?.phone, 30);
    const email = text(body?.email, 254);
    const profession = text(body?.profession, 50);
    const net = Number(body?.monthlyNet);
    const monthlyNet = Number.isFinite(net) ? Math.round(net) : undefined;

    const WHATSAPP_TOKEN = Deno.env.get("WHATSAPP_TOKEN");
    const WHATSAPP_PHONE_ID = Deno.env.get("WHATSAPP_PHONE_ID");
    const ADMIN_WHATSAPP = Deno.env.get("ADMIN_WHATSAPP_NUMBER") || "33188750555";

    if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID) {
      console.log("WhatsApp Business API not configured, falling back to email notification");
      
      // Fallback: send email notification via Resend
      const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
      if (RESEND_API_KEY) {
        const { Resend } = await import("npm:resend@2.0.0");
        const resend = new Resend(RESEND_API_KEY);
        
        await resend.emails.send({
          from: "ECOLE T3P <notifications@ecolet3p.fr>",
          to: ["montrouge@ecolet3p.fr"],
          subject: `🎯 Nouveau lead simulateur — ${firstName} ${lastName || ""}`,
          html: `
            <h2>Nouveau lead via le simulateur de revenus</h2>
            <p><strong>Prénom :</strong> ${escapeHtml(firstName)}</p>
            <p><strong>Nom :</strong> ${escapeHtml(lastName) || "-"}</p>
            <p><strong>Email :</strong> ${escapeHtml(email)}</p>
            <p><strong>Téléphone :</strong> ${escapeHtml(phone)}</p>
            <p><strong>Profession :</strong> ${escapeHtml(profession.toUpperCase())}</p>
            <p><strong>Revenu net estimé :</strong> ${monthlyNet?.toLocaleString("fr-FR")}€/mois</p>
            <hr />
            <p>Ce lead a complété la simulation avancée (Niveau 2). Contactez-le sous 24h.</p>
          `,
        });
      }

      return new Response(JSON.stringify({ success: true, method: "email" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // WhatsApp Business API notification
    const message = `🎯 *Nouveau lead simulateur*\n\n` +
      `👤 ${firstName} ${lastName || ""}\n` +
      `📧 ${email}\n` +
      `📱 ${phone}\n` +
      `🚗 ${profession?.toUpperCase()}\n` +
      `💰 Net estimé: ${monthlyNet?.toLocaleString("fr-FR")}€/mois\n\n` +
      `_Lead simulation avancée — à contacter sous 24h_`;

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: ADMIN_WHATSAPP,
          type: "text",
          text: { body: message },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(`WhatsApp API error [${response.status}]`);
    }

    return new Response(JSON.stringify({ success: true, method: "whatsapp" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("notify-simulation-lead failed");
    return new Response(JSON.stringify({ success: false, error: "internal_error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
