import { BarChart3 } from "lucide-react";
import { formatScore } from "@/lib/examResults";

/** Statistiques anonymes renvoyées par exam-results-v2 (voir supabase/functions/_shared/classStats.ts) */
export interface ClassStats {
  session_label: string;
  candidates: number;
  admitted: number;
  admissionRate: number;
  average: number;
  median: number;
  best: number;
  distribution: { from: number; to: number; count: number }[];
  track: { label: string; candidates: number; admitted: number; admissionRate: number; average: number } | null;
  subjects: Record<string, { average: number; candidates: number }>;
}

const binOf = (stats: ClassStats, score: number) =>
  stats.distribution.findIndex((b, i) => score >= b.from && (score < b.to || (i === stats.distribution.length - 1 && score <= b.to)));

const Tile = ({ label, value, unit }: { label: string; value: string; unit?: string }) => (
  <div className="rounded-lg bg-muted/50 px-3 py-2.5">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-xl font-bold text-foreground">
      {value}{unit && <span className="text-sm font-normal text-muted-foreground">{unit}</span>}
    </p>
  </div>
);

const ClassStatsPanel = ({ stats, score }: { stats: ClassStats; score: number | null }) => {
  const gap = score === null ? null : Math.round((score - stats.average) * 100) / 100;
  const myBin = score === null ? -1 : binOf(stats, score);
  const maxCount = Math.max(1, ...stats.distribution.map((b) => b.count));

  return (
    <section aria-labelledby="stats-classe" className="rounded-xl border p-4 sm:p-5 space-y-4">
      <div>
        <h3 id="stats-classe" className="font-semibold text-foreground flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" aria-hidden /> Statistiques de votre session
        </h3>
        <p className="text-sm text-muted-foreground">
          Session {stats.session_label} · candidats de l'ECOLE T3P, toutes filières
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Tile label="Candidats" value={String(stats.candidates)} />
        <Tile label="Admissibles" value={`${stats.admissionRate} %`} />
        <Tile label="Moyenne de la classe" value={formatScore(stats.average)} unit="/20" />
        <Tile label="Meilleure note" value={formatScore(stats.best)} unit="/20" />
      </div>

      {gap !== null && (
        <p className="text-foreground">
          Votre note : <strong>{formatScore(score)}/20</strong>
          {gap === 0
            ? " — exactement la moyenne de la classe."
            : <> — <strong>{formatScore(Math.abs(gap))} point{Math.abs(gap) >= 2 ? "s" : ""}</strong> {gap > 0 ? "au-dessus" : "en dessous"} de la moyenne de la classe.</>}
        </p>
      )}

      {stats.track && (
        <p className="text-sm text-muted-foreground">
          Filière {stats.track.label} : {stats.track.candidates} candidats, {stats.track.admissionRate} % d'admissibles,
          moyenne {formatScore(stats.track.average)}/20.
        </p>
      )}

      <figure className="space-y-2">
        <figcaption className="text-sm font-medium text-foreground">Répartition des notes globales</figcaption>
        <div className="flex items-end gap-1.5 sm:gap-2 h-32" aria-hidden>
          {stats.distribution.map((b, i) => {
            const mine = i === myBin;
            const label = `${b.from} à ${b.to} : ${b.count} candidat${b.count > 1 ? "s" : ""}${mine ? " (votre note)" : ""}`;
            return (
              <div key={b.from} className={`flex-1 h-full flex flex-col justify-end items-center gap-1 ${b.from === 10 ? "border-l-2 border-dashed border-muted-foreground/50" : ""}`} title={label}>
                <span className={`text-xs ${mine ? "font-bold text-foreground" : "text-muted-foreground"}`}>{b.count}</span>
                <div
                  className={`w-full max-w-12 rounded-t ${mine ? "bg-primary" : "bg-muted-foreground/25"}`}
                  style={{ height: `${(b.count / maxCount) * 100}%`, minHeight: b.count ? 4 : 1 }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex gap-1.5 sm:gap-2 border-t pt-1" aria-hidden>
          {stats.distribution.map((b, i) => (
            <span key={b.from} className={`flex-1 text-center text-[11px] sm:text-xs ${i === myBin ? "font-bold text-primary" : "text-muted-foreground"} ${b.from === 10 ? "border-l-2 border-dashed border-muted-foreground/50" : ""}`}>
              {b.from}–{b.to}
              {i === myBin && <span className="block">Vous</span>}
            </span>
          ))}
        </div>
        <table className="sr-only">
          <caption>Nombre de candidats par tranche de note globale</caption>
          <thead><tr><th>Tranche</th><th>Candidats</th></tr></thead>
          <tbody>
            {stats.distribution.map((b, i) => (
              <tr key={b.from}><td>{b.from} à {b.to}{i === myBin ? " (votre note)" : ""}</td><td>{b.count}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted-foreground">
          Le trait pointillé marque le seuil d'admissibilité (10/20). Note médiane : {formatScore(stats.median)}/20.
        </p>
      </figure>

      <p className="text-xs text-muted-foreground">
        Statistiques anonymes : aucune note individuelle n'est affichée, et elles ne sont publiées qu'à partir de 5 candidats.
      </p>
    </section>
  );
};

export default ClassStatsPanel;
