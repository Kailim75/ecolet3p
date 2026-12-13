import { supabase } from "@/integrations/supabase/client";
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
  vmdtr: "Initiale VMDTR",
  "continue-taxi": "Continue Taxi",
  "continue-vtc": "Continue VTC",
  "continue-vmdtr": "Continue VMDTR",
  "passerelle-taxi": "Passerelle Taxi",
  "passerelle-vtc": "Passerelle VTC",
  "passerelle-vmdtr": "Passerelle VMDTR",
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
const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 0 });
export function publicPrice(session: PublicSession): string {
  const price = session.price_override ?? session.formations.price;
  return price != null && Number.isFinite(price) && price >= 0 ? euros.format(price) : "Tarif sur demande";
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

const parisDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" });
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

type Filter = { category?: string; id?: string; limit?: number };
export async function fetchPublicSessions({ category, id, limit }: Filter = {}): Promise<PublicSession[]> {
  let query = supabase.from("formation_sessions")
    .select("id, start_date, end_date, start_time, end_time, max_participants, current_participants, location, price_override, web_title, web_schedule, web_mode, formations!inner(title, category, price)")
    .eq("status", "upcoming")
    .eq("formations.is_active", true)
    .gte("start_date", parisDate.format(new Date()));
  if (category === "passerelle") query = query.in("formations.category", bridges);
  else if (category) query = query.eq("formations.category", category);
  if (id) query = query.eq("id", id);
  query = query.order("start_date").order("start_time").order("id");
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  const sessions: PublicSession[] = data ?? [];

  // Aucune note des sessions du CRM n'est demandée au serveur.
  const legacyIds = sessions
    .filter(s => s.formations.category.startsWith("continue-") && !s.web_mode && !s.web_schedule && !s.web_title)
    .map(s => s.id);
  if (legacyIds.length) {
    const { data: legacy, error: legacyError } = await supabase.from("formation_sessions")
      .select("id, notes").in("id", legacyIds).is("source_id", null);
    if (legacyError) throw legacyError;
    const schedules = new Map(legacy?.map(s => [s.id, legacyHours(s.notes)]));
    for (const session of sessions) session.web_schedule ??= schedules.get(session.id) ?? null;
  }
  return sessions;
}
