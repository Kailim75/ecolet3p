import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const origins = new Set(["https://ecolet3p.fr", "https://www.ecolet3p.fr"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function database() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type Mail = { kind: "guide" | "newsletter"; subject: string; render: (link: string) => string };

// Garde de charge locale supplémentaire. L'unicité d'un envoi entre instances est
// assurée par le fournisseur sur une fenêtre supérieure à celle de l’inscription.
let windowStart = 0;
let sent = 0;
function capacity() {
  if (Date.now() - windowStart >= 60_000) {
    windowStart = Date.now();
    sent = 0;
  }
  return ++sent <= 30;
}

export function newsletterHandler(mail?: Mail) {
  return async (req: Request): Promise<Response> => {
    const origin = req.headers.get("origin") ?? "";
    const headers = {
      "Access-Control-Allow-Origin": origins.has(origin) ? origin : "https://ecolet3p.fr",
      "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    const reject = (status: number) =>
      Response.json({ success: false, error: "Demande non traitée." }, { status, headers });
    if (!origins.has(origin)) return reject(403);
    if (req.method === "OPTIONS") return new Response(null, { headers });
    if (req.method !== "POST") return reject(405);
    if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reject(415);
    if (Number(req.headers.get("content-length")) > 2048) return reject(413);
    try {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== "object" || Array.isArray(body)) return reject(400);
      if (!mail) {
        if (typeof body.token !== "string" || !uuid.test(body.token)) return reject(400);
        // Une seule mutation atomique, sans lire les coordonnées ni révéler l'état antérieur.
        const { error } = await database()
          .from("newsletter_subscribers")
          .update({ status: "unsubscribed" })
          .eq("unsubscribe_token", body.token)
          .eq("status", "active");
        if (error) return reject(503);
        return Response.json(
          { success: true, message: "La demande de désinscription a été prise en compte." },
          { headers },
        );
      }
      const { email, source = "blog" } = body;
      if (
        typeof email !== "string" ||
        email.length > 254 ||
        !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
      )
        return reject(400);
      if (
        typeof source !== "string" ||
        !(mail.kind === "guide"
          ? /^blog-lead-magnet-[a-z0-9-]{1,140}$/.test(source)
          : ["blog", "blog-article"].includes(source))
      )
        return reject(400);

      const now = Date.now();
      const { data: row, error } = await database()
        .from("newsletter_subscribers")
        .select("id,email,unsubscribe_token")
        .eq("email", email)
        .eq("source", source)
        .eq("status", "active")
        .gte("subscribed_at", new Date(now - 10 * 60_000).toISOString())
        .lte("subscribed_at", new Date(now + 30_000).toISOString())
        .maybeSingle();
      if (error) return reject(503);
      const accepted = () => Response.json({ success: true }, { headers });
      // Même réponse pour une demande ignorée, sans révéler l’existence d'un abonné.
      if (!row || row.email !== email || !uuid.test(row.id) || !uuid.test(row.unsubscribe_token))
        return accepted();
      if (!capacity()) return reject(429);
      const key = Deno.env.get("RESEND_API_KEY");
      if (!key) return reject(503);
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": "welcome/" + row.id,
        },
        body: JSON.stringify({
          from: "ECOLE T3P <montrouge@ecolet3p.fr>",
          to: [row.email],
          subject: mail.subject,
          html: mail.render(
            "https://ecolet3p.fr/unsubscribe?token=" + encodeURIComponent(row.unsubscribe_token),
          ),
        }),
      });
      // Ni adresse, ni contenu du fournisseur dans les journaux ou la réponse.
      await response.body?.cancel();
      return response.ok ? accepted() : reject(503);
    } catch {
      return reject(503);
    }
  };
}
