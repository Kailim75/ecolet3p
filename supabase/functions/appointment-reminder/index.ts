import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { escapeHtml } from "../_shared/html.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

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

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  const json = (body: unknown, status: number) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...corsHeaders } });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // Seul le planificateur de l'école peut déclencher les rappels.
  const denied = authenticateCronRequest(req);
  if (denied) return json({ error: "unauthorized" }, denied.status);

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get tomorrow's date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    console.log("Checking appointments for:", tomorrowStr);

    // Fetch confirmed appointments for tomorrow
    const { data: appointments, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('appointment_date', tomorrowStr)
      .eq('status', 'confirmed');

    if (error) {
      console.error("Error fetching appointments");
      throw error;
    }

    console.log(`Found ${appointments?.length || 0} confirmed appointments for tomorrow`);

    if (!appointments || appointments.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No appointments to remind", count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    let sentCount = 0;
    let failedCount = 0;

    for (const apt of appointments) {
      try {
        // Format the date for display
        const dateObj = new Date(apt.appointment_date);
        const formattedDate = dateObj.toLocaleDateString('fr-FR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });

        const emailSubject = "⏰ Rappel : Votre rendez-vous demain à l'ECOLE T3P";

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
              <div style="background: linear-gradient(135deg, #1B4332 0%, #2D5A45 100%); padding: 40px 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">ECOLE T3P</h1>
                <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">Formation Taxi, VTC & VMDTR</p>
              </div>
              
              <!-- Content -->
              <div style="padding: 40px 30px;">
                <div style="text-align: center; margin-bottom: 30px;">
                  <div style="width: 70px; height: 70px; background-color: #FFF3E0; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
                    <span style="font-size: 35px;">⏰</span>
                  </div>
                  <h2 style="color: #F57C00; margin: 0 0 10px 0; font-size: 24px;">Rappel : Rendez-vous demain !</h2>
                </div>
                
                <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 25px;">
                  Bonjour <strong>${escapeHtml(apt.first_name, 100)} ${escapeHtml(apt.last_name, 100)}</strong>,
                </p>
                
                <p style="color: #555; font-size: 15px; line-height: 1.6; margin-bottom: 25px;">
                  Nous vous rappelons que vous avez rendez-vous <strong>demain</strong> à l'ECOLE T3P pour découvrir nos formations.
                </p>
                
                <!-- Appointment Details Card -->
                <div style="background-color: #FFF8E1; border-radius: 12px; padding: 25px; margin-bottom: 30px; border-left: 4px solid #F57C00;">
                  <h3 style="color: #E65100; margin: 0 0 20px 0; font-size: 18px;">📅 Votre rendez-vous</h3>
                  
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 14px; width: 40%;">Date :</td>
                      <td style="padding: 8px 0; color: #333; font-size: 14px; font-weight: 600;">${formattedDate}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 14px;">Heure :</td>
                      <td style="padding: 8px 0; color: #333; font-size: 14px; font-weight: 600;">${escapeHtml(apt.appointment_time, 20)}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 14px;">Formation :</td>
                      <td style="padding: 8px 0; color: #333; font-size: 14px; font-weight: 600;">${escapeHtml(apt.formation_choice, 200)}</td>
                    </tr>
                  </table>
                </div>

                <!-- Location -->
                <div style="background-color: #E8F5E9; border-radius: 12px; padding: 20px; margin-bottom: 30px;">
                  <h4 style="color: #1B4332; margin: 0 0 15px 0; font-size: 16px;">📍 Lieu du rendez-vous</h4>
                  <p style="color: #333; font-size: 14px; line-height: 1.6; margin: 0 0 10px 0;">
                    <strong>ECOLE T3P Montrouge</strong><br>
                    3 rue Corneille, 92120 Montrouge
                  </p>
                  <p style="color: #666; font-size: 13px; margin: 0;">
                    🚇 Métro : Mairie de Montrouge (Ligne 4)
                  </p>
                </div>
                
                <p style="color: #555; font-size: 15px; line-height: 1.6; margin-bottom: 25px;">
                  En cas d'empêchement, merci de nous prévenir :
                </p>
                
                <div style="text-align: center; margin-bottom: 30px;">
                  <a href="tel:0188750555" style="display: inline-block; background-color: #1B4332; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                    📞 01 88 75 05 55
                  </a>
                </div>
                
                <p style="color: #555; font-size: 15px; line-height: 1.6; text-align: center;">
                  À demain ! 👋
                </p>
              </div>
              
              <!-- Footer -->
              <div style="background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #eee;">
                <p style="color: #1B4332; font-weight: bold; margin: 0 0 5px 0; font-size: 16px;">ECOLE T3P Montrouge</p>
                <p style="color: #666; margin: 0 0 15px 0; font-size: 13px;">3 rue Corneille, 92120 Montrouge</p>
                <p style="color: #888; margin: 0; font-size: 12px;">
                  Formations certifiées RS5635 & RS5637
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
            to: [apt.email],
            subject: emailSubject,
            html: emailHtml,
          }),
        });

        const emailResult = await res.json();

        // Log email to database
        await supabase.from("email_logs").insert({
          email_type: "appointment_reminder",
          recipient_email: apt.email,
          subject: emailSubject,
          status: emailResult.id ? "sent" : "failed",
          resend_id: emailResult.id || null,
          error_message: emailResult.error?.message || null,
          metadata: { 
            appointment_id: apt.id,
            first_name: apt.first_name,
            last_name: apt.last_name,
            appointment_date: apt.appointment_date,
            appointment_time: apt.appointment_time
          },
        });

        sentCount++;
      } catch (emailError: any) {
        console.error("Reminder not sent for appointment", apt.id);
        failedCount++;
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Sent ${sentCount} reminders`, 
        count: sentCount,
        failed: failedCount
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("appointment-reminder failed");
    return new Response(
      JSON.stringify({ error: "internal_error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
