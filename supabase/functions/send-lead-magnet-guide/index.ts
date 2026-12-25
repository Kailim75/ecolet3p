import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { deliverGuide } from "./delivery.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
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
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const respond = (status: number) => new Response(
    JSON.stringify({ success: status === 200, sent: status === 200 }),
    { status, headers: { "Content-Type": "application/json", ...corsHeaders } },
  );
  if (req.method !== "POST") return respond(405);
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.includes(origin)) return respond(403);

  try {
    const { email, source } = await req.json();
    if (typeof email !== "string" || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || typeof source !== "string" || !/^blog-lead-magnet-[a-z0-9-]{1,160}$/.test(source)) return respond(400);

    const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
    const { data: subscriber, error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .select("unsubscribe_token")
      .eq("email", email)
      .eq("status", "active")
      .maybeSingle();
    if (error || !subscriber?.unsubscribe_token) return respond(400);

    // Les échecs restent réessayables sans délai. Limiter les renvois rapprochés.
    const { data: recent, error: historyError } = await supabaseAdmin
      .from("email_logs")
      .select("id")
      .eq("email_type", "lead_magnet_guide")
      .eq("recipient_email", email)
      .eq("status", "sent")
      .gte("created_at", new Date(Date.now() - 60_000).toISOString())
      .limit(1);
    if (historyError) return respond(503);
    if (recent?.length) return respond(429);

    const unsubscribeUrl = "https://ecolet3p.fr/unsubscribe?token=" + encodeURIComponent(subscriber.unsubscribe_token);
    const guideUrl = "https://ecolet3p.fr/guide-formation";
    const emailSubject = "Votre guide de la première carte Taxi, VTC ou moto-taxi";

    const sent = await deliverGuide(() => resend.emails.send({
      from: "ECOLE T3P <montrouge@ecolet3p.fr>",
      to: [email],
      subject: emailSubject,
      html: `
        <!DOCTYPE html>
        <html lang="fr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f0;">
          <table role="presentation" style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                  <!-- Header -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #1B4332 0%, #2d5a4a 100%); padding: 40px 30px; text-align: center;">
                      <h1 style="color: #d4af37; margin: 0; font-size: 28px; font-weight: bold;">ECOLE T3P</h1>
                      <p style="color: #f5f5f0; margin: 10px 0 0; font-size: 14px; opacity: 0.9;">Votre guide gratuit est prêt !</p>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <h2 style="color: #1B4332; margin: 0 0 20px; font-size: 22px;">Votre première carte Taxi, VTC ou moto-taxi</h2>
                      
                      <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
                        Retrouvez les étapes de la préparation à l’examen et de la demande de carte professionnelle.
                      </p>
                      
                      <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 0 0 10px; font-weight: bold;">
                        Le guide vous aide à
                      </p>
                      
                      <ul style="color: #4a5568; font-size: 15px; line-height: 1.8; margin: 0 0 25px; padding-left: 20px;">
                        <li>Comparer les formules en salle et en ligne</li>
                        <li>Identifier les matières communes et les spécialités de votre métier</li>
                        <li>Préparer la conduite et les démarches après la réussite</li>
                      </ul>
                      
                      <!-- CTA Button -->
                      <table role="presentation" style="width: 100%;">
                        <tr>
                          <td style="text-align: center; padding: 10px 0 25px;">
                            <a href="${guideUrl}" style="display: inline-block; background-color: #E8793A; color: #ffffff; text-decoration: none; padding: 16px 36px; border-radius: 8px; font-weight: bold; font-size: 17px;">
                              Lire le guide
                            </a>
                          </td>
                        </tr>
                      </table>
                      
                      <div style="background-color: #f0fdf4; border-left: 4px solid #1B4332; padding: 16px 20px; border-radius: 0 8px 8px 0; margin: 0 0 20px;">
                        <p style="color: #1B4332; font-size: 15px; line-height: 1.6; margin: 0;">
                          <strong>Besoin d’aide pour choisir ?</strong><br>
                          Précisez votre projet et vos disponibilités à l’équipe de Montrouge.
                        </p>
                      </div>
                      
                      <table role="presentation" style="width: 100%;">
                        <tr>
                          <td style="text-align: center;">
                            <a href="https://ecolet3p.fr/contact" style="display: inline-block; background-color: #1B4332; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: bold; font-size: 15px;">
                              Contacter l’école
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f7fafc; padding: 25px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                      <p style="color: #718096; font-size: 14px; margin: 0 0 5px;">
                        ECOLE T3P — Centre de formation Taxi, VTC & VMDTR
                      </p>
                      <p style="color: #a0aec0; font-size: 12px; margin: 0 0 5px;">
                        3 rue Corneille, 92120 Montrouge · 01 88 75 05 55
                      </p>
                      <p style="color: #a0aec0; font-size: 12px; margin: 0 0 15px;">
                        Vous recevez ce message à la suite de votre demande de guide par e-mail. Vous pouvez vous désinscrire de la newsletter à tout moment.
                      </p>
                      <a href="${unsubscribeUrl}" style="color: #718096; font-size: 12px; text-decoration: underline;">
                        Se désinscrire
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    }), async delivery => {
      const { error: logError } = await supabaseAdmin.from("email_logs").insert({
        email_type: "lead_magnet_guide",
        recipient_email: email,
        subject: emailSubject,
        ...delivery,
        metadata: { source },
      });
      if (logError) throw logError;
    });
    return respond(sent ? 200 : 502);
  } catch {
    console.error("send-lead-magnet-guide failed");
    return respond(500);
  }
};

serve(handler);
