import type { Job } from "../components/preview52/types";
import rates from "./tarifs.json";
import agreements from "./agrements.json";

export const communalProof = "https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20taxis%20communaux%2007%2012%202026.pdf#page=1";

const taxiVtc = {
  law: "https://www.legifrance.gouv.fr/loda/id/JORFTEXT000035484647/2026-07-13",
  decree: "11 août 2017", articles: "1 et 3", approval: agreements.taxiVtc,
};

// Seuls les éléments propres à chaque métier sont définis ici.
// Le planning public reste la source des dates, horaires et places.
export const renewals = {
  vtc: {
    ...taxiVtc,
    label: "VTC", card: "VTC", price: rates.continueVTC,
    proof: "https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20VTC%2007%2012%202026.pdf#page=2",
    procedure: "https://entreprendre.service-public.gouv.fr/vosdroits/F31027",
    regulation: ["Réglementation VTC", "Examinez une réservation et les justificatifs associés.", "Identifiez les points à vérifier avant de prendre un client en charge."],
  },
  taxi: {
    ...taxiVtc,
    label: "Taxi", card: "Taxi", price: rates.continueTaxi,
    proof: "https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20taxis%20parisiens%2007%2012%202026.pdf#page=1",
    procedure: "https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-taxi-renouvellement",
    regulation: ["Réglementation Taxi", "Distinguez la prise en charge en station, dans la rue et sur réservation.", "Repérez les informations à vérifier sur le taximètre et la note de course."],
  },
  vmdtr: {
    label: "moto-taxi", card: "VMDTR", price: rates.continueVMDTR,
    law: "https://www.legifrance.gouv.fr/loda/id/LEGITEXT000037474277",
    decree: "3 octobre 2018", articles: "1 et 2", approval: agreements.vmdtr,
    proof: "https://www.hauts-de-seine.gouv.fr/sites/default/files/contenu/telechargement/28610/197607/file/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20VMDTR%2015%2004%202025.pdf",
    procedure: "https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-vmdtr-renouvellement",
    regulation: ["Réglementation moto-taxi", "Examinez les justificatifs d’une réservation et les documents du conducteur.", "Vérifiez les équipements du véhicule et du passager avant le départ."],
  },
} as const;

export function renewalJob(path: string): Job | undefined {
  const match = /^\/formations\/continue-(vtc|taxi|vmdtr)\/?$/.exec(path);
  return match?.[1] as Job | undefined;
}

export function renewalInfo(job: Job) {
  const category = `continue-${job}` as const;
  const path = `/formations/${category}` as const;
  return { ...renewals[job], category, path };
}
