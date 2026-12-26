import {
  canRequest,
  chronological,
  compatible,
  sessionProject,
  upcoming,
} from "@/components/preview52/schedule";
import { type Job, type Project } from "@/components/preview52/types";
import { spotsLeft, type PublicSession } from "@/lib/publicSessions";

export type CatalogueOffer = {
  category?: string;
  project?: Project;
  choose?: "initial" | "bridge" | "renew";
};

const complementary: Record<string, string> = {
  "formation-anglais": "anglais",
  "formation-pmr": "tpmr",
  "formation-gestion": "gestion",
  "recup-points": "recuperation-points",
};

export function offerForJob(kind: "initial" | "bridge" | "renew", job: Job): CatalogueOffer {
  const prefix = kind === "renew" ? "continue-" : kind === "bridge" ? "passerelle-" : "";
  return { category: prefix + job, project: { kind, job } };
}

export function catalogueOffer({
  category,
  offerId,
  defaultFormation,
  formationTitle,
  continueMode,
}: {
  category?: string;
  offerId?: string;
  defaultFormation?: string;
  formationTitle?: string;
  continueMode?: boolean;
}): CatalogueOffer {
  if (offerId === "renouvellement-carte-pro") return offerForJob("renew", "taxi");
  if (offerId === "mobilite-75" || offerId === "mobilite-92")
    return {
      category: "mobilite-taxi",
      project: { kind: "mobility", job: "taxi", sector: offerId === "mobilite-75" ? "75" : "92" },
    };
  if (offerId && complementary[offerId]) return { category: complementary[offerId] };
  const id = category || offerId || "";
  const fixed = /^(?:(continue|passerelle|initiale)-)?(taxi|vtc|vmdtr)(?:-(journee|soiree))?$/.exec(id);
  if (fixed) {
    const offer = offerForJob(
      fixed[1] === "continue" || continueMode ? "renew" : fixed[1] === "passerelle" ? "bridge" : "initial",
      fixed[2] as Job,
    );
    if (fixed[3] && offer.project) offer.project.format = fixed[3] === "journee" ? "day" : "night";
    return offer;
  }
  if (category === "mobilite-taxi") return { category, project: { kind: "mobility", job: "taxi" } };
  if (category === "passerelle") return { choose: "bridge" };
  if (category) return { category };
  // Compatibilité des fiches de détail historiques qui ne transmettent qu'un intitulé.
  const label = defaultFormation || formationTitle || "";
  if (/^pack\b/i.test(label)) return {};
  if (/anglais/i.test(label)) return { category: "anglais" };
  if (/récupération de points/i.test(label)) return { category: "recuperation-points" };
  if (/\bpmr\b/i.test(label)) return { category: "tpmr" };
  if (/gestion/i.test(label)) return { category: "gestion" };
  const job = /\b(vmdtr|moto|taxi|vtc)\b/i.exec(label)?.[1].toLowerCase();
  const kind =
    continueMode || /continue|fco|renouvellement/i.test(label)
      ? "renew"
      : /passerelle/i.test(label)
        ? "bridge"
        : "initial";
  if (job) return offerForJob(kind, job === "moto" ? "vmdtr" : (job as Job));
  if (!label || kind !== "initial") return { choose: kind };
  return {};
}

export const requiresCma = (row: PublicSession, now = new Date()) =>
  canRequest(row, true, now) && !canRequest(row, false, now);

export function orderSessions(rows: PublicSession[], now: Date, offer?: CatalogueOffer) {
  return rows
    .filter(
      (row) =>
        upcoming(row, now) &&
        (!offer?.category || row.formations.category === offer.category) &&
        (!offer?.project || compatible(row, offer.project)),
    )
    .sort((a, b) => {
      const rank = (row: PublicSession) => (!spotsLeft(row) ? 2 : requiresCma(row, now) ? 1 : 0);
      return rank(a) - rank(b) || chronological(a, b);
    });
}

// Le créneau mis en avant peut exclure le distanciel. La disponibilité, elle,
// tient compte de toutes les sessions proposées pour le projet choisi.
export type CourseAvailability = "loading" | "error" | "open" | "registered" | "empty" | "full";

export function courseAvailability(rows: PublicSession[], project: Project, now: Date): CourseAvailability {
  const matching = rows.filter(row => compatible(row, project) && upcoming(row, now));
  if (!matching.length) return "empty";
  if (matching.some(row => canRequest(row, false, now))) return "open";
  return matching.some(row => canRequest(row, true, now)) ? "registered" : "full";
}

export const suggestDates = (state?: CourseAvailability) =>
  state === "registered" || state === "empty" || state === "full";

export function requestLabel(state?: CourseAvailability) {
  if (suggestDates(state)) return "Recevoir les prochaines dates";
  return state === "loading" || state === "error" ? "Consulter les dates" : "Demander une place";
}

export function available(row: PublicSession) {
  return sessionProject(row) ? canRequest(row, true) : upcoming(row, new Date()) && spotsLeft(row) > 0;
}
