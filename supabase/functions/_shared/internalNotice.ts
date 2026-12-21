import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const recipient = "montrouge@ecolet3p.fr";
const notices = {
  "new-registration": ["Nouvelle demande de préinscription", "admin_notification_registration"],
  "new-appointment": ["Nouvelle demande de rendez-vous", "admin_notification_appointment"],
  "contact-request": ["Nouvelle demande de contact", "contact_request_notification"],
  "simulation-lead": ["Nouvelle demande via le simulateur", "simulation_lead_notification"],
} as const;
type Kind = keyof typeof notices;
type Row = Record<string, unknown>;
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const same = (left: unknown, right: unknown) => text(left) === text(right);
const name = (row: Row) => text(row.full_name) || [text(row.first_name), text(row.last_name)].filter(Boolean).join(" ");
const escape = (value: string) => value.slice(0, 1800)
  .replace(/[\p{Cc}\p{Cf}]/gu, " ").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const sources = {
  pre_registrations: "id,created_at,status,first_name,last_name,email,phone,formation_title,formation_duration,message",
  appointments: "id,created_at,status,first_name,last_name,email,formation_choice,appointment_date,appointment_time",
  contact_requests: "id,created_at,status,full_name,email,phone,formation,message",
  simulations: "id,created_at,simulation_level,first_name,last_name,email,phone,profession",
} as const;
type Table = keyof typeof sources;

// Le navigateur historique ne reçoit pas l'identifiant de la ligne insérée.
// Ne jamais placer le nom, l’adresse ou le téléphone dans une URL PostgREST.
// Seule une ligne récente, enregistrée et non annulée peut déclencher un avis.
async function findStored(db: SupabaseClient, kind: Kind, payload: Row): Promise<Row | undefined> {
  const request = (kind === "new-registration" || kind === "contact-request" ? payload.record : payload) as Row;
  if (!request || !text(request.email)) return;
  const matches = async (table: Table, check: (row: Row) => boolean, id?: string) => {
    const now = Date.now();
    const filter = db.from(table).select(sources[table])
      .gte("created_at", new Date(now - 10 * 60_000).toISOString())
      .lte("created_at", new Date(now + 30_000).toISOString());
    if (id) filter.eq("id", id);
    const { data, error } = await filter.order("created_at", { ascending: false }).limit(id ? 1 : 50);
    if (error) throw new Error("lookup_failed");
    return (data as unknown as Row[]).find(row =>
      same(row.email, request.email) && !/^(cancelled|canceled|annulé|annulée|annule|annulee|test|deleted)$/i.test(text(row.status)) &&
      !!name(row) && !!text(row.id) && check(row));
  };
  if (kind === "new-registration") {
    if (payload.type !== "INSERT" || payload.table !== "pre_registrations" ||
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(text(request.id))) return;
    return matches("pre_registrations", row => same(row.id, request.id), text(request.id));
  }
  const bothNames = (row: Row) => same(row.first_name, request.firstName) && same(row.last_name, request.lastName);
  if (kind === "new-appointment") {
    return matches("appointments", row => bothNames(row) && same(row.formation_choice, request.formationChoice) &&
      same(row.appointment_date, request.appointmentDate) && text(row.appointment_time).slice(0, 5) === text(request.appointmentTime).slice(0, 5));
  }
  if (!text(request.phone)) return;
  if (kind === "simulation-lead") {
    return matches("simulations", row => row.simulation_level === 2 && bothNames(row) &&
      same(row.phone, request.phone) && same(row.profession, request.profession));
  }
  const contact = (row: Row) => same(name(row), request.full_name) && same(row.phone, request.phone);
  if (/^Demande de devis (?:— |\(sans message\))/.test(text(request.message))) {
    const quote = await matches("pre_registrations", row => contact(row) && row.formation_duration === "Devis demandé");
    if (quote) return quote;
  }
  return matches("contact_requests", row => contact(row) && same(row.formation, request.formation) && same(row.message, request.message));
}

function internalHtml(kind: Kind, row: Row) {
  const entries = [
    ["Nom", name(row)], ["E-mail", text(row.email)], ["Téléphone", text(row.phone)],
    ["Formation", text(row.formation_title ?? row.formation_choice ?? row.formation ?? row.profession)],
    ["Parcours", text(row.formation_duration)],
    ["Date souhaitée", text(row.appointment_date)], ["Heure souhaitée", text(row.appointment_time).slice(0, 5)],
    ["Message", kind === "contact-request" ? text(row.message) : ""],
  ];
  return '<div style="font:16px Arial;color:#103628"><h2>' + notices[kind][0] + '</h2>' +
    '<p>Demande reçue sur le site. Vérifiez le dossier avant de confirmer une place.</p>' +
    entries.filter(([, value]) => value).map(([label, value]) => '<p><b>' + label + '</b> · ' + escape(value) + '</p>').join("") +
    '<a href="https://ecolet3p.fr/admin">Ouvrir l’administration</a></div>';
}

export function internalNotice(kind: Kind) {
  return async (req: Request): Promise<Response> => {
    const origin = req.headers.get("origin");
    const allowed = ["https://ecolet3p.fr", "https://www.ecolet3p.fr"];
    const headers = {
      "Access-Control-Allow-Origin": origin && allowed.includes(origin) ? origin : allowed[0],
      "Access-Control-Allow-Headers": "authorization,x-client-info,apikey,content-type,x-supabase-client-platform,x-supabase-client-platform-version,x-supabase-client-runtime,x-supabase-client-runtime-version",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Cache-Control": "no-store",
      "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers });
    if (req.method !== "POST") return new Response(null, { status: 405, headers });
    const accepted = () => Response.json({ accepted: true }, { status: 202, headers });
    if (origin && !allowed.includes(origin)) return accepted();
    if (Number(req.headers.get("content-length")) > 65536) return new Response(null, { status: 413, headers });
    try {
      const payload = await req.json();
      if (!payload || typeof payload !== "object") return accepted();
      const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const row = await findStored(db, kind, payload);
      if (!row || /@example\.(?:com|org|net)$|\.invalid$/i.test(text(row.email)) ||
          /\bESSAI\b|test technique|ne pas traiter|testads12112026/i.test(name(row)) ||
          /^ESSAI V\d/i.test(text(row.message))) return accepted();

      const [subject, emailType] = notices[kind];
      const token = Deno.env.get("WHATSAPP_TOKEN");
      const phoneId = Deno.env.get("WHATSAPP_PHONE_ID");
      if (kind === "simulation-lead" && token && phoneId) {
        const response = await fetch("https://graph.facebook.com/v18.0/" + phoneId + "/messages", {
          method: "POST",
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: Deno.env.get("ADMIN_WHATSAPP_NUMBER") || "33188750555",
            type: "text",
            text: { body: "Nouvelle demande via le simulateur. Consultez la fiche dans le CRM de l’école." },
          }),
        });
        if (!response.ok) console.error("Échec de la notification interne WhatsApp.");
        return accepted();
      }

      const key = Deno.env.get("RESEND_API_KEY");
      if (!key) throw new Error("missing_configuration");
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key, "Content-Type": "application/json",
          "Idempotency-Key": "internal/" + kind + "/" + text(row.id),
        },
        body: JSON.stringify({
          from: "ECOLE T3P <montrouge@ecolet3p.fr>", to: [recipient], subject, html: internalHtml(kind, row),
        }),
      });
      const sent = result.ok && !!(await result.json()).id;
      await db.from("email_logs").insert({
        email_type: emailType, recipient_email: recipient, subject, status: sent ? "sent" : "failed",
        error_message: sent ? null : "notification_failed", metadata: {},
      });
    } catch {
      console.error("Notification interne indisponible.");
    }
    // Ne pas révéler à l’appelant la présence d’un prospect ni la réponse du prestataire.
    return accepted();
  };
}
