import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

interface AppointmentNotification {
  firstName: string;
  lastName: string;
  email: string;
  formationChoice: string;
  appointmentDate: string;
  appointmentTime: string;
}

const validPayload = (value: unknown): value is AppointmentNotification => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const fields = value as Record<string, unknown>;
  const names = ["firstName", "lastName", "email", "formationChoice", "appointmentDate", "appointmentTime"];
  if (Object.keys(value).length !== names.length || !names.every(key => {
    const text = fields[key];
    return typeof text === "string" && text.trim().length > 0 && text.length <= 160 && !/[\r\n]/.test(text);
  })) return false;
  const { email, appointmentDate, appointmentTime } = value as AppointmentNotification;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)
    && /^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)
    && Number.isFinite(Date.parse(appointmentDate)) && new Date(appointmentDate).toISOString().slice(0, 10) === appointmentDate
    && /^([01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime);
};

const escapeText = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));
  const reply = (status: number) => Response.json({ success: status === 200 }, {
    status, headers: { ...corsHeaders, "Cache-Control": "no-store" },
  });

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") return reply(405);
  if (Number(req.headers.get("content-length")) > 4096) return reply(413);
  try {
    const data: unknown = await req.json().catch(() => null);
    if (!validPayload(data)) return reply(400);

    const { appointmentDate, appointmentTime } = data;
    const firstName = escapeText(data.firstName);
    const lastName = escapeText(data.lastName);
    const formationChoice = escapeText(data.formationChoice);
    const email = escapeText(data.email);
    const adminEmail = "montrouge@ecolet3p.fr";

    // Format the date for display
    const dateObj = new Date(appointmentDate);
    const formattedDate = dateObj.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const emailSubject = "Nouvelle demande de rendez-vous à l’école";

    const emailHtml = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #1B4332 0%, #2D5A45 100%); padding: 30px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">📅 Nouvelle demande de RDV</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">ECOLE T3P - Dashboard Admin</p>
          </div>
          
          <!-- Content -->
          <div style="padding: 30px;">
            <div style="background-color: #E3F2FD; border-radius: 12px; padding: 20px; margin-bottom: 25px; border-left: 4px solid #1976D2;">
              <h3 style="color: #1565C0; margin: 0 0 5px 0; font-size: 16px;">⏰ Action requise</h3>
              <p style="color: #1976D2; margin: 0; font-size: 14px;">
                Un visiteur souhaite prendre rendez-vous. Contactez-le pour confirmer.
              </p>
            </div>
            
            <!-- Contact Info -->
            <div style="background-color: #f8f9fa; border-radius: 12px; padding: 25px; margin-bottom: 25px;">
              <h3 style="color: #1B4332; margin: 0 0 20px 0; font-size: 18px;">👤 Informations du contact</h3>
              
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px 0; color: #666; font-size: 14px; width: 35%; border-bottom: 1px solid #eee;">Nom complet</td>
                  <td style="padding: 10px 0; color: #333; font-size: 14px; font-weight: 600; border-bottom: 1px solid #eee;">${firstName} ${lastName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; color: #666; font-size: 14px; border-bottom: 1px solid #eee;">Email</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #eee;">
                    <span style="font-weight: 600;">${email}</span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Appointment Details -->
            <div style="background-color: #FFF8E1; border-radius: 12px; padding: 25px; margin-bottom: 25px; border-left: 4px solid #F57C00;">
              <h3 style="color: #E65100; margin: 0 0 20px 0; font-size: 18px;">📋 Détails du rendez-vous souhaité</h3>
              
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px 0; color: #666; font-size: 14px; width: 35%;">Formation</td>
                  <td style="padding: 10px 0; color: #333; font-size: 14px; font-weight: 600;">${formationChoice}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; color: #666; font-size: 14px;">Date souhaitée</td>
                  <td style="padding: 10px 0; color: #333; font-size: 14px; font-weight: 600;">${formattedDate}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; color: #666; font-size: 14px;">Heure souhaitée</td>
                  <td style="padding: 10px 0; color: #333; font-size: 14px; font-weight: 600;">${appointmentTime}</td>
                </tr>
              </table>
            </div>
            
            <!-- CTA -->
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://ecolet3p.fr/admin" style="display: inline-block; background-color: #1B4332; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                Voir dans le Dashboard
              </a>
            </div>
          </div>
          
          <!-- Footer -->
          <div style="background-color: #f0f0f0; padding: 20px; text-align: center; border-top: 1px solid #ddd;">
            <p style="color: #888; margin: 0; font-size: 12px;">
              Email automatique - ECOLE T3P Montrouge
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "ECOLE T3P <montrouge@ecolet3p.fr>",
        to: [adminEmail],
        subject: emailSubject,
        html: emailHtml,
      }),
    });

    const emailResponse = await res.json();
    const sent = res.ok && typeof emailResponse?.id === "string" && emailResponse.id.length > 0;

    // Log email to database
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
    await supabase.from("email_logs").insert({
      email_type: "admin_notification_appointment",
      recipient_email: adminEmail,
      subject: emailSubject,
      status: sent ? "sent" : "failed",
      resend_id: sent ? emailResponse.id : null,
      error_message: sent ? null : "Envoi indisponible",
      metadata: {},
    });

    return reply(sent ? 200 : 502);
  } catch {
    return reply(500);
  }
};

serve(handler);
