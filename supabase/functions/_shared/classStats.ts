// Statistiques de classe affichées sur /resultats : agrégats anonymes d'une
// session (tous candidats publiés), de la filière du candidat et de chaque
// épreuve. Logique pure, partagée par exam-results-v2 et les tests.

/** En dessous, un agrégat permettrait de deviner les notes d'autres candidats : il n'est pas publié. */
export const MIN_GROUP_SIZE = 5;

/** Tranches de note globale ; la limite 10 correspond au seuil d'admissibilité. */
export const SCORE_BINS: ReadonlyArray<readonly [number, number]> = [
  [0, 8], [8, 10], [10, 12], [12, 14], [14, 16], [16, 20],
];

export interface StatsRow {
  session_label: string;
  exam_type: string;
  global_score: number | null;
  result: string;
  subjects: { code: string; score: number }[] | null;
}

export interface GroupSummary {
  candidates: number;
  admitted: number;
  /** Pourcentage arrondi à l'unité */
  admissionRate: number;
  /** Moyenne des notes globales, 2 décimales */
  average: number;
}

export interface ClassStats extends GroupSummary {
  session_label: string;
  median: number;
  best: number;
  distribution: { from: number; to: number; count: number }[];
  /** Même filière (TAXI, VTC, VMDTR) ; null si groupe trop petit */
  track: (GroupSummary & { label: string }) | null;
  /** Moyenne de la classe par code d'épreuve (seulement les épreuves assez passées) */
  subjects: Record<string, { average: number; candidates: number }>;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export const examCategory = (examType: string) => examType.trim().split(/\s+/)[0]?.toUpperCase() ?? "";

const summarize = (rows: (StatsRow & { global_score: number })[]): GroupSummary => {
  const admitted = rows.filter((r) => r.result === "admis").length;
  return {
    candidates: rows.length,
    admitted,
    admissionRate: Math.round((admitted / rows.length) * 100),
    average: round2(mean(rows.map((r) => r.global_score))),
  };
};

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Statistiques de la session `target.session_label`, calculées sur `rows`
 * (résultats publiés, toutes sessions confondues possibles). Les candidats
 * sans note globale (admissibilités antérieures) sont ignorés.
 */
export const computeClassStats = (
  rows: StatsRow[],
  target: { session_label: string; exam_type: string },
): ClassStats | null => {
  const session = rows.filter(
    (r): r is StatsRow & { global_score: number } =>
      r.session_label === target.session_label && typeof r.global_score === "number" && Number.isFinite(r.global_score),
  );
  if (session.length < MIN_GROUP_SIZE) return null;

  const scores = session.map((r) => r.global_score);
  const category = examCategory(target.exam_type);
  const trackRows = session.filter((r) => examCategory(r.exam_type) === category);

  const bySubject = new Map<string, number[]>();
  for (const r of session) {
    for (const s of r.subjects ?? []) {
      if (typeof s?.score !== "number" || !Number.isFinite(s.score)) continue;
      bySubject.set(s.code, [...(bySubject.get(s.code) ?? []), s.score]);
    }
  }
  const subjects: ClassStats["subjects"] = {};
  for (const [code, values] of bySubject) {
    if (values.length >= MIN_GROUP_SIZE) subjects[code] = { average: round2(mean(values)), candidates: values.length };
  }

  return {
    session_label: target.session_label,
    ...summarize(session),
    median: round2(median(scores)),
    best: round2(Math.max(...scores)),
    distribution: SCORE_BINS.map(([from, to], i) => ({
      from,
      to,
      count: scores.filter((s) => s >= from && (s < to || (i === SCORE_BINS.length - 1 && s <= to))).length,
    })),
    track: trackRows.length >= MIN_GROUP_SIZE && trackRows.length < session.length
      ? { label: category, ...summarize(trackRows) }
      : null,
    subjects,
  };
};
