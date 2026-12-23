import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { escapeHtml, oneLine } from "../_shared/html.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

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

const NOTIFY_WINDOW_MS = 15 * 60 * 1000;

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...corsHeaders } });

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const payload = await req.json().catch(() => null);
    if (payload?.type !== "INSERT" || payload?.table !== "pre_registrations") {
      return json({ message: "Ignored" });
    }
    const id = String(payload?.record?.id ?? "");
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return json({ error: "invalid_record" }, 400);

    // Le contenu vient de la pré-inscription enregistrée, jamais du corps de la requête :
    // une demande inventée ne produit ni e-mail ni trace.
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: row, error: rowError } = await supabase
      .from("pre_registrations")
      .select("id, first_name, last_name, email, phone, formation_title, formation_duration, created_at")
      .eq("id", id)
      .gte("created_at", new Date(Date.now() - NOTIFY_WINDOW_MS).toISOString())
      .maybeSingle();
    if (rowError) throw new Error("lookup_failed");
    if (!row) return json({ message: "Ignored" });

    const { count, error: logError } = await supabase
      .from("email_logs")
      .select("id", { count: "exact", head: true })
      .eq("email_type", "admin_notification_registration")
      .eq("metadata->>registration_id", id);
    if (logError) throw new Error("log_lookup_failed");
    if (count) return json({ message: "Ignored" });

    const record = {
      id: row.id,
      first_name: escapeHtml(row.first_name, 100),
      last_name: escapeHtml(row.last_name, 100),
      email: escapeHtml(row.email, 254),
      phone: escapeHtml(row.phone, 30),
      formation_title: escapeHtml(row.formation_title, 200),
      formation_duration: escapeHtml(row.formation_duration, 100),
    };
    const adminEmail = "montrouge@ecolet3p.fr";

    // Format date
    const createdDate = new Date(row.created_at).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Paris",
    });

    const emailSubject = `🎓 Nouvelle pré-inscription : ${oneLine(`${row.first_name} ${row.last_name}`, 100)}`;

    // Send notification email to admin using Resend API directly
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "ECOLE T3P <montrouge@ecolet3p.fr>",
        to: [adminEmail],
        subject: emailSubject,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #1B4D3E, #2D6A4F); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
              .content { background: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
              .info-row { padding: 10px 0; border-bottom: 1px solid #eee; }
              .label { font-weight: bold; color: #1B4D3E; }
              .cta { display: inline-block; background: #D4AF37; color: #1B4D3E; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 20px; }
              .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1 style="margin: 0;">🎓 Nouvelle Pré-inscription</h1>
                <p style="margin: 5px 0 0;">Un nouveau prospect s'est inscrit sur le site</p>
              </div>
              <div class="content">
                <div class="info-row">
                  <span class="label">👤 Nom complet :</span><br>
                  ${record.first_name} ${record.last_name}
                </div>
                <div class="info-row">
                  <span class="label">📧 Email :</span><br>
                  <a href="mailto:${record.email}">${record.email}</a>
                </div>
                <div class="info-row">
                  <span class="label">📱 Téléphone :</span><br>
                  <a href="tel:${record.phone}">${record.phone}</a>
                </div>
                <div class="info-row">
                  <span class="label">📚 Formation souhaitée :</span><br>
                  ${record.formation_title}
                </div>
                <div class="info-row">
                  <span class="label">⏱️ Durée :</span><br>
                  ${record.formation_duration}
                </div>
                <div class="info-row">
                  <span class="label">📅 Date d'inscription :</span><br>
                  ${createdDate}
                </div>
                
                <a href="https://ecolet3p.fr/admin" class="cta">
                  Voir dans l'admin →
                </a>
              </div>
              <div class="footer">
                <p>Cette notification a été envoyée automatiquement par T3P Formation</p>
              </div>
            </div>
          </body>
          </html>
        `,
      }),
    });

    const emailData = await emailResponse.json();

    await supabase.from("email_logs").insert({
      email_type: "admin_notification_registration",
      recipient_email: adminEmail,
      subject: emailSubject,
      status: emailData.id ? "sent" : "failed",
      resend_id: emailData.id || null,
      error_message: emailData.id ? null : "send_failed",
      metadata: { registration_id: row.id },
    });

    return json({ success: true, message: "Notification sent" });
  } catch {
    console.error("notify-new-registration failed");
    return json({ error: "internal_error" }, 500);
  }
};

serve(handler);
