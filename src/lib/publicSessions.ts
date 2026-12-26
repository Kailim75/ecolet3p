import { parisTime } from "./parisTime";
import rates from "@/data/tarifs.json";
import { eveningHours } from "@/data/eveningProgramme";
import type { Database } from "@/integrations/supabase/types";

type Session = Database["public"]["Tables"]["formation_sessions"]["Row"];
export type PublicSession = Pick<Session,
  | "id" | "start_date" | "end_date" | "start_time" | "end_time"
  | "current_participants" | "max_participants" | "price_override" | "location"
  | "web_mode" | "web_title" | "web_schedule"
> & Partial<Pick<Session, "source_id" | "web_duration_hours">> & {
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

const initial = /^(vtc|taxi|vmdtr)$/;
const bridges = ["passerelle-taxi", "passerelle-vtc", "passerelle-vmdtr"];
const bridgeHours = (category: string) =>
  category === "passerelle-taxi" ? rates.dureePasserelleTaxiHeures : rates.dureePasserelleHeures;

// Tant que la colonne de durée est absente, se limiter aux conditions
// vérifiées. L'amplitude entre la première et la dernière heure inclut la pause.
function legacyDuration(row: PublicSession, sector?: string) {
  if ((row.web_mode ?? "sur_place") !== "sur_place") return;
  const { category } = row.formations;
  const price = row.price_override ?? row.formations.price;
  if (category === "tpmr" && price === rates.pmr) return rates.dureePmrHeures;
  if (bridges.includes(category) && price === rates.passerelle) return bridgeHours(category);
  if (category === "mobilite-taxi" && price === rates.mobiliteGeographique) {
    if (sector === "75") return rates.dureeMobilite75Heures;
    if (sector === "92") return rates.dureeMobilite92Heures;
  }
  if (category === "vtc" && row.source_id && price === rates.initiale
      && row.start_date === "2027-02-15" && row.end_date === "2027-02-19"
      && row.start_time === "09:30:00" && row.end_time === "16:30:00"
      && row.web_schedule === "09:30 – 12:30 et 13:30 – 16:30") return 30;
}

// L'ancien catalogue Campus indiquait 40 h pour le soir. Le programme validé
// à 990 € compte aussi la conduite et l'examen blanc, même avant la migration.
export function courseDuration(row: PublicSession, sector?: string): string | undefined {
  const hours = row.web_duration_hours === undefined ? legacyDuration(row, sector) : row.web_duration_hours;
  if (initial.test(row.formations.category) && row.web_mode !== "distance" && row.start_time >= "17:00") {
    const start = new Date(row.start_date + "T00:00:00Z");
    const end = new Date(row.end_date + "T00:00:00Z");
    if (start.getUTCDay() !== 1 || end.getTime() - start.getTime() !== 11 * 86400000 ||
        row.start_time.slice(0, 5) !== "18:00" || row.end_time.slice(0, 5) !== "21:30" ||
        (row.price_override ?? row.formations.price) !== rates.initiale ||
        (hours != null && hours !== 40 && hours !== eveningHours)) return;
    return eveningHours + " h au total";
  }
  if (!hours || !Number.isFinite(hours) || hours <= 0) return;
  return hours.toLocaleString("fr-FR") + " h";
}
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
    && current.source_id === previous.source_id
    && (current.web_duration_hours ?? null) === (previous.web_duration_hours ?? null)
    && previous.formations.category === current.formations.category
    && previous.start_date === current.start_date && previous.end_date === current.end_date
    && previous.start_time === current.start_time && previous.end_time === current.end_time
    && previous.web_mode === current.web_mode && publicTitle(current) === publicTitle(previous)
    && publicHours(current) === publicHours(previous)
    && (current.price_override ?? current.formations.price) === (previous.price_override ?? previous.formations.price)
    && publicLocation(current) === publicLocation(previous);
}

// Les premières FCO manuelles ont leurs horaires de pause dans « notes ».
// Ne jamais afficher une note libre, y compris si un ancien dossier est synchronisé.
export function legacyHours(notes: string | null): string | null {
  if (!notes || notes.length > 100) return null;
  const time = String.raw`(?:[01]?\d|2[0-3])\s*[h:]\s*[0-5]\d`;
  const range = `${time}\\s*(?:-|–|—|à)\\s*${time}`;
  return new RegExp(`^${range}(?:\\s*(?:/|·|,|;|et|\\+)\\s*${range})?$`, "i").test(notes.trim())
    ? notes.trim() : null;
}

// Exception transitoire pour les trois soirées confirmées à Montrouge.
// En cas de doublon, seule la ligne liée à Campus peut rester disponible.
function approvedJanuaryEvening(row: PublicSession, rows: PublicSession[]) {
  return row.source_id === null && row.start_date === "2027-01-11" && row.end_date === "2027-01-22"
    && row.start_time === "18:00:00" && row.end_time === "21:30:00"
    && (row.web_mode ?? "sur_place") === "sur_place" && !row.web_title?.trim() && !row.web_schedule?.trim()
    && row.location === "3 rue Corneille, 92120 Montrouge"
    && (row.price_override ?? row.formations.price) === rates.initiale
    && !rows.some(other => other !== row && other.formations.category === row.formations.category
      && other.start_date === row.start_date && other.start_time >= "17:00"
      && (other.web_mode ?? "sur_place") === "sur_place");
}

function fromPublicSchedule(rows: PublicSession[]) {
  return rows.filter(row => {
    const category = row.formations.category;
    const price = row.price_override ?? row.formations.price;
    if (initial.test(category)) {
      return (typeof row.source_id === "string" && row.source_id.trim().length > 0)
        || approvedJanuaryEvening(row, rows);
    }
    // Un tarif particulier en salle ne doit pas être proposé comme l'offre
    // standard à 665 €. Le distanciel est une formule distincte.
    if (bridges.includes(category) && row.web_mode !== "distance") {
      const hours = bridgeHours(category);
      return price === rates.passerelle && (row.web_duration_hours == null || row.web_duration_hours === hours);
    }
    if (category === "tpmr") {
      return (row.web_mode ?? "sur_place") === "sur_place" && price === rates.pmr &&
        (row.web_duration_hours == null || row.web_duration_hours === rates.dureePmrHeures);
    }
    return true;
  });
}

const existingFields = "id, source_id, start_date, end_date, start_time, end_time, max_participants, current_participants, location, price_override, web_title, web_schedule, web_mode, formations!inner(title, category, price)";
const publicFields = `${existingFields}, web_duration_hours` as const;
// Pendant la transition, une ancienne base ne fournit pas encore la durée.
// Ne jamais masquer une panne de connexion ou un problème de droits.
function missingDuration(error: { code?: string; message?: string } | null) {
  return error?.code === "42703" && error.message?.includes("web_duration_hours");
}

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
    const request = () => fetch(endpoint.href, {
      method: "GET", signal: controller.signal, credentials: "omit", cache: "no-store",
      headers: { apikey: key, ...(key.startsWith("eyJ") && { Authorization: "Bearer " + key }) },
    });
    let response = await request();
    if (response.status === 400 && missingDuration(await response.json().catch(() => null))) {
      endpoint.searchParams.set("select", existingFields.replace(/ /g, ""));
      response = await request();
    }
    if (!response.ok) throw new Error("Planning indisponible");
    const rows: PublicSession[] = await response.json();
    if (!Array.isArray(rows) || rows.some(row => !row?.formations?.category || (category && row.formations.category !== category) ||
        typeof row.start_date !== "string" || typeof row.start_time !== "string" ||
        typeof row.end_time !== "string" || !row.id)) throw new Error("Planning incohérent");
    return fromPublicSchedule(rows);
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
  const request = (withDuration: boolean) => {
    const table = supabase.from("formation_sessions");
    const selection = withDuration ? table.select(publicFields) : table.select(existingFields);
    let query = selection
      .eq("status", "upcoming")
      .eq("formations.is_active", true)
      .gte("start_date", parisTime(new Date()).slice(0, 10));
    if (category === "passerelle") query = query.in("formations.category", bridges);
    else if (category) query = query.eq("formations.category", category);
    if (id) query = query.eq("id", id);
    return query.order("start_date").order("start_time").order("id");
  };
  let result = await request(true);
  if (missingDuration(result.error)) result = await request(false);
  if (result.error) throw result.error;
  // Appliquer la limite après le filtre, y compris lors de la relecture par id.
  const sessions = fromPublicSchedule(result.data ?? []);
  // La recherche par id ne suffit pas à exclure un doublon apparu pendant la saisie.
  if (id && sessions.some(row => row.source_id === null && initial.test(row.formations.category))) {
    const dates = await fetchPublicSessions({ category: sessions[0].formations.category });
    return dates.filter(row => row.id === id);
  }
  return limit ? sessions.slice(0, limit) : sessions;
}
