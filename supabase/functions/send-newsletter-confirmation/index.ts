import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isEmail, oneLine } from "../_shared/html.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const CONFIRMATION_WINDOW_MS = 15 * 60 * 1000;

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
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...corsHeaders } });

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ success: false, error: "method_not_allowed" }, 405);

  try {
    const body = await req.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    if (!isEmail(email)) return json({ success: false, error: "invalid_email" }, 400);
    const source = oneLine(body?.source ?? "blog", 50);

    const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Le message ne part que pour une inscription réelle et récente, une seule fois.
    // La réponse est la même dans tous les cas : elle ne dit pas si l'adresse est abonnée.
    const { data: subscriber, error: fetchError } = await supabaseAdmin
      .from("newsletter_subscribers")
      .select("unsubscribe_token, subscribed_at")
      .eq("email", email)
      .eq("status", "active")
      .gte("subscribed_at", new Date(Date.now() - CONFIRMATION_WINDOW_MS).toISOString())
      .maybeSingle();
    if (fetchError) throw new Error("subscriber_lookup_failed");
    if (!subscriber?.unsubscribe_token) return json({ success: true });

    const { count, error: logError } = await supabaseAdmin
      .from("email_logs")
      .select("id", { count: "exact", head: true })
      .eq("email_type", "newsletter_confirmation")
      .eq("recipient_email", email)
      .gte("created_at", subscriber.subscribed_at);
    if (logError) throw new Error("log_lookup_failed");
    if (count) return json({ success: true });

    const unsubscribeUrl = `https://ecolet3p.fr/unsubscribe?token=${subscriber.unsubscribe_token}`;
    const emailSubject = "Bienvenue dans notre newsletter !";

    const emailResponse = await resend.emails.send({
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
                    <td style="background: linear-gradient(135deg, #1a3a32 0%, #2d5a4a 100%); padding: 40px 30px; text-align: center;">
                      <h1 style="color: #d4af37; margin: 0; font-size: 28px; font-weight: bold;">ECOLE T3P</h1>
                      <p style="color: #f5f5f0; margin: 10px 0 0; font-size: 14px; opacity: 0.9;">Centre de formation Taxi, VTC & VMDTR</p>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <h2 style="color: #1a3a32; margin: 0 0 20px; font-size: 24px;">Merci pour votre inscription ! 🎉</h2>
                      
                      <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
                        Vous êtes maintenant inscrit(e) à notre newsletter. Vous recevrez régulièrement :
                      </p>
                      
                      <ul style="color: #4a5568; font-size: 16px; line-height: 1.8; margin: 0 0 25px; padding-left: 20px;">
                        <li>Les dernières actualités du secteur VTC et Taxi</li>
                        <li>Des conseils pratiques pour réussir votre carrière</li>
                        <li>Des informations sur nos formations et sessions</li>
                        <li>Des guides exclusifs pour les chauffeurs professionnels</li>
                      </ul>
                      
                      <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 0 0 30px;">
                        Nous sommes ravis de vous compter parmi nos abonnés !
                      </p>
                      
                      <!-- CTA Button -->
                      <table role="presentation" style="width: 100%;">
                        <tr>
                          <td style="text-align: center;">
                            <a href="https://ecolet3p.fr/formations" style="display: inline-block; background-color: #d4af37; color: #1a3a32; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                              Découvrir nos formations
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f7fafc; padding: 25px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                      <p style="color: #718096; font-size: 14px; margin: 0 0 10px;">
                        ECOLE T3P - Centre de formation professionnelle
                      </p>
                      <p style="color: #a0aec0; font-size: 12px; margin: 0 0 15px;">
                        Vous recevez cet email car vous vous êtes inscrit(e) à notre newsletter.
                      </p>
                      <a href="${unsubscribeUrl}" style="color: #718096; font-size: 12px; text-decoration: underline;">
                        Se désinscrire de la newsletter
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
    });

    // Log email to database
    const resendId = emailResponse.data?.id || null;
    await supabaseAdmin.from("email_logs").insert({
      email_type: "newsletter_confirmation",
      recipient_email: email,
      subject: emailSubject,
      status: resendId ? "sent" : "failed",
      resend_id: resendId,
      error_message: emailResponse.error ? "send_failed" : null,
      metadata: { source },
    });

    return json({ success: true });
  } catch {
    console.error("send-newsletter-confirmation failed");
    return json({ success: false, error: "internal_error" }, 500);
  }
};

serve(handler);
