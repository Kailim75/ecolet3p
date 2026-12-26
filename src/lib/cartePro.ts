// Demande de carte professionnelle après l'examen : pièces et liens relevés sur
// demarche.numerique.gouv.fr le 23/12/2026 (démarches 25896 VTC et 25893 taxi).
export type Metier = "vtc" | "taxi";

export interface Piece {
  id: string;
  title: string;
  detail: string;
  /** Recto et verso à photographier séparément */
  twoSides?: boolean;
  /** Uniquement pour une personne hébergée par un proche */
  hosted?: boolean;
  link?: { label: string; to: string };
}

export const demarches: Record<Metier, { label: string; url: string; minutes: number; best: string; exchanges: string }> = {
  vtc: {
    label: "VTC",
    url: "https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-vtc-examen",
    minutes: 39,
    best: "17 jours",
    exchanges: "2 mois",
  },
  taxi: {
    label: "Taxi",
    url: "https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-taxi-examen",
    minutes: 42,
    best: "4 jours",
    exchanges: "27 jours",
  },
};

export function piecesFor(metier: Metier, hosted: boolean): Piece[] {
  const { label } = demarches[metier];
  const pieces: (Piece | false)[] = [
    { id: "identite", title: "Pièce d'identité", detail: "En cours de validité.", twoSides: true },
    { id: "permis", title: "Permis de conduire", detail: "En cours de validité.", twoSides: true },
    {
      id: "domicile",
      title: "Justificatif de domicile",
      detail: metier === "vtc" ? "De moins de 3 mois, à votre adresse dans le département." : "De moins de 3 mois.",
    },
    hosted && { id: "hebergeant-identite", title: "Pièce d'identité de la personne qui vous héberge", detail: "En cours de validité.", twoSides: true, hosted: true },
    hosted && { id: "hebergeant-attestation", title: "Attestation d'hébergement", detail: "Écrite et signée par la personne qui vous héberge.", hosted: true },
    hosted && { id: "hebergeant-domicile", title: "Justificatif de domicile de cette personne", detail: "De moins de 3 mois.", hosted: true },
    { id: "photo", title: "Photo d'identité", detail: "Une photo récente et nette, en fichier image." },
    { id: "signature", title: "Votre signature", detail: "Signez sur une feuille blanche, puis prenez-la en photo." },
    {
      id: "medical",
      title: "Certificat médical",
      detail: `Cerfa n° 14880*02, de moins de 2 ans, fait par un médecin agréé par la préfecture. Vérifiez que la case ${label} et l'aptitude « groupe lourd » sont cochées.`,
    },
    metier === "taxi" && { id: "psc1", title: "Attestation de secourisme PSC1", detail: "Ou un diplôme équivalent, de moins de 2 ans." },
    {
      id: "attestation",
      title: `Attestation de réussite à l'examen ${label}`,
      detail: "Le PDF de la CMA, avec la théorie et la pratique.",
      link: { label: "La télécharger sur ma page de résultats", to: "/resultats" },
    },
  ];
  return pieces.filter((p): p is Piece => !!p);
}

/** Métier concerné par un intitulé d'examen (« VTC Complète ») ; null si aucun guide n'existe. */
export function metierOf(examType: string): Metier | null {
  const category = examType.trim().split(/\s+/)[0]?.toLowerCase();
  return category === "vtc" || category === "taxi" ? category : null;
}
