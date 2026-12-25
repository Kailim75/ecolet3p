import { parisTime } from "./parisTime";
import type { Database } from "@/integrations/supabase/types";

type Session = Database["public"]["Tables"]["formation_sessions"]["Row"];
export type PublicSession = Pick<Session,
  | "id" | "start_date" | "end_date" | "start_time" | "end_time"
  | "current_participants" | "max_participants" | "price_override" | "location"
  | "web_mode" | "web_title" | "web_schedule"
> & {
  formations: { title: string; category: string; price: number | null };
};

const categories: Record<string, string> = {
  taxi: "Initiale Taxi",
  vtc: "Initiale VTC",
  vmdtr: "Initiale Moto-taxi",
  "continue-taxi": "Continue Taxi",
  "continue-vtc": "Continue VTC",
  "continue-vmdtr": "Continue Moto-taxi",
  "passerelle-taxi": "Passerelle Taxi",
  "passerelle-vtc": "Passerelle VTC",
  "passerelle-vmdtr": "Passerelle Moto-taxi",
  "mobilite-taxi": "Mobilité Taxi",
  tpmr: "Accessibilité PMR",
  "recuperation-points": "Récupération de points",
  anglais: "Anglais",
  gestion: "Gestion",
};

export const categoryLabel = (category: string) => categories[category] || "Formation";
export const publicTitle = (session: PublicSession) =>
  session.web_title?.trim() || session.formations.title || categoryLabel(session.formations.category);
export const publicHours = (session: PublicSession) =>
  session.web_schedule?.trim() || `${session.start_time.slice(0, 5)} – ${session.end_time.slice(0, 5)}`;
export const publicLocation = (session: PublicSession) =>
  session.web_mode === "distance" ? "À distance" : session.location?.trim() || "Lieu à confirmer";
export const spotsLeft = (session: PublicSession) => {
  const { max_participants: capacity, current_participants: taken } = session;
  return Number.isInteger(capacity) && Number.isInteger(taken) && taken >= 0 ? Math.max(0, capacity - taken) : 0;
};
let euros: Intl.NumberFormat;
export function publicPrice(session: PublicSession): string {
  const price = session.price_override ?? session.formations.price;
  if (price == null || !Number.isFinite(price) || price < 0) return "Tarif sur demande";
  euros ??= new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 0 });
  return euros.format(price);
}

// Le CRM peut modifier les conditions pendant la saisie des coordonnées.
// Une simple évolution du nombre d'inscrits est acceptable s'il reste de la place.
export function isSameOffer(previous: PublicSession, current: PublicSession | undefined) {
  return !!current && current.id === previous.id && spotsLeft(current) > 0
    && previous.formations.category === current.formations.category
    && previous.start_date === current.start_date && previous.end_date === current.end_date
    && previous.start_time === current.start_time && previous.end_time === current.end_time
    && previous.web_mode === current.web_mode && publicTitle(current) === publicTitle(previous)
    && publicHours(current) === publicHours(previous) && publicPrice(current) === publicPrice(previous)
    && publicLocation(current) === publicLocation(previous);
}

const bridges = ["passerelle-taxi", "passerelle-vtc", "passerelle-vmdtr"];

// Les premières FCO manuelles ont leurs horaires de pause dans « notes ».
// Ne jamais afficher une note libre, y compris si un ancien dossier est synchronisé.
export function legacyHours(notes: string | null): string | null {
  if (!notes || notes.length > 100) return null;
  const time = String.raw`(?:[01]?\d|2[0-3])\s*[h:]\s*[0-5]\d`;
  const range = `${time}\\s*(?:-|–|—|à)\\s*${time}`;
  return new RegExp(`^${range}(?:\\s*(?:/|·|,|;|et|\\+)\\s*${range})?$`, "i").test(notes.trim())
    ? notes.trim() : null;
}

const publicFields = "id, start_date, end_date, start_time, end_time, max_participants, current_participants, location, price_override, web_title, web_schedule, web_mode, formations!inner(title, category, price)";

// Lecture anonyme de la seule liste publique. Aucun chargement de la session
// d’authentification, des services de stockage ou du client temps réel.
// Un contrôle individuel avant envoi passe toujours par le client habituel.
async function readCourseDates(url: string, key: string, category?: string): Promise<PublicSession[]> {
  const endpoint = new URL(url.replace(/\/+$/, "") + "/rest/v1/formation_sessions");
  endpoint.search = new URLSearchParams({
    select: publicFields.replace(/ /g, ""),
    status: "eq.upcoming",
    "formations.is_active": "eq.true",
    ...(category && { "formations.category": "eq." + category }),
    start_date: "gte." + parisTime(new Date()).slice(0, 10),
    order: "start_date.asc,start_time.asc,id.asc",
  }).toString();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(endpoint, {
      method: "GET", signal: controller.signal, credentials: "omit", cache: "no-store",
      headers: { apikey: key, ...(key.startsWith("eyJ") && { Authorization: "Bearer " + key }) },
    });
    if (!response.ok) throw new Error("Planning indisponible");
    const rows: PublicSession[] = await response.json();
    if (!Array.isArray(rows) || rows.some(row => !row?.formations?.category || (category && row.formations.category !== category) ||
        typeof row.start_date !== "string" || typeof row.start_time !== "string" ||
        typeof row.end_time !== "string" || !row.id)) throw new Error("Planning incohérent");
    return rows;
  } finally {
    clearTimeout(timeout);
  }
}

type Filter = { category?: string; id?: string; limit?: number; catalogue?: boolean };
export async function fetchPublicSessions({ category, id, limit, catalogue }: Filter = {}): Promise<PublicSession[]> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url && key && (catalogue || (typeof location !== "undefined" && location.pathname === "/")) && !category && !id && !limit) return readCourseDates(url, key);
  if (url && key && !id && !limit && category && (category === "mobilite-taxi" || /^(continue-|passerelle-)?(taxi|vtc|vmdtr)$/.test(category))) {
    return readCourseDates(url, key, category);
  }
  // Si les variables publiques sont absentes, conserver les valeurs de repli
  // du client généré, sans recopier la configuration dans un second fichier.
  const { supabase } = await import("@/integrations/supabase/client");
  let query = supabase.from("formation_sessions")
    .select(publicFields)
    .eq("status", "upcoming")
    .eq("formations.is_active", true)
    .gte("start_date", parisTime(new Date()).slice(0, 10));
  if (category === "passerelle") query = query.in("formations.category", bridges);
  else if (category) query = query.eq("formations.category", category);
  if (id) query = query.eq("id", id);
  query = query.order("start_date").order("start_time").order("id");
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  const sessions: PublicSession[] = data ?? [];

  // Aucune note n'est demandée au serveur : les horaires des sessions saisies à la main
  // sont recopiés dans web_schedule par la base, qui ne laisse pas lire les notes.
  return sessions;
}
