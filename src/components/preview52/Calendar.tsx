import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { PublicSession } from "@/lib/publicSessions";
import { jobs, type Job, type Project } from "./types";
import {
  canRequest,
  chronological,
  compatible,
  examFor,
  exams,
  needsExam,
  parisTime,
  recommend,
  sessionProject,
  upcoming,
} from "./schedule";
import "./Calendar.css";

interface Props {
  project: Project;
  rows: PublicSession[];
  status: "loading" | "ready" | "error";
  selectedId?: string;
  onRetry: () => void;
  onFilter: (project: Project) => void;
  onSelect: (project: Project, row: PublicSession, registered: boolean) => void;
  onAlert: (project: Project, month: string) => void;
}

const kinds = {
  initial: "Première carte",
  bridge: "Passerelle",
  renew: "Renouvellement",
  mobility: "Mobilité Taxi",
} as const;
const formats = { day: "Journée", night: "Soir", online: "En ligne" } as const;

function french(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { ...options, timeZone: "UTC" });
}
function monthName(month: string) {
  const name = french(month + "-01", { year: "numeric", month: "long" });
  return name[0].toUpperCase() + name.slice(1);
}
function period(row: PublicSession) {
  const { start_date: start, end_date: end } = row;
  const full = { month: "long", day: "numeric" } as const;
  if (!end || start === end) return french(start, full);
  const from = french(start, start.slice(0, 7) === end.slice(0, 7) ? { day: "numeric" } : full);
  return from + " au " + french(end, full);
}
function group(row: PublicSession) {
  return (examFor(row)?.written ?? row.start_date).slice(0, 7);
}

function selection(row: PublicSession, project: Project): Project {
  const p = sessionProject(row)!;
  // Une mobilité choisie dans la liste complète porte son propre département.
  if (p.kind !== "mobility" && p.kind === project.kind && p.job === project.job && project.sector) {
    return { ...p, sector: project.sector };
  }
  return p;
}

function hours(row: PublicSession) {
  return row.web_schedule?.trim() || row.start_time.slice(0, 5) + " – " + row.end_time.slice(0, 5);
}

function Filters({ project: p, onFilter }: Pick<Props, "project" | "onFilter">) {
  return (
    <div className="calendar-filters">
      <div role="group" aria-label="Objectif">
        {(Object.keys(kinds) as (keyof typeof kinds)[]).map((kind) => (
          <button
            key={kind}
            aria-pressed={kind === p.kind}
            onClick={() =>
              onFilter(kind === p.kind ? p : { kind, job: kind === "mobility" ? "taxi" : p.job })
            }
          >
            {kinds[kind]}
          </button>
        ))}
      </div>
      {p.kind === "mobility" ? (
        <div role="group" aria-label="Département de mobilité">
          {(["75", "92"] as const).map((sector) => (
            <button
              key={sector}
              aria-pressed={p.sector === sector}
              onClick={() => onFilter({ ...p, sector })}
            >
              {sector === "75" ? "Paris · 75" : "Hauts-de-Seine · 92"}
            </button>
          ))}
        </div>
      ) : (
        <div role="group" aria-label="Métier">
          {(Object.keys(jobs) as Job[]).map((job) => (
            <button
              key={job}
              aria-pressed={job === p.job}
              onClick={() => onFilter({ ...p, job, sector: job === p.job ? p.sector : undefined })}
            >
              {jobs[job]}
            </button>
          ))}
        </div>
      )}
      {p.kind === "initial" && p.format !== "online" && (
        <div role="group" aria-label="Horaires de cours">
          {([undefined, "day", "night"] as const).map((format) => (
            <button
              key={format ?? "all"}
              aria-pressed={format === p.format}
              onClick={() => onFilter({ ...p, format })}
            >
              {format ? formats[format] : "Tous les horaires"}
            </button>
          ))}
        </div>
      )}
      <button className="reset" onClick={() => onFilter({ job: "vtc", kind: "initial" })}>
        Réinitialiser
      </button>
    </div>
  );
}

function AllDates({
  rows,
  project,
  now,
  onSelect,
  selectedId,
}: Pick<Props, "rows" | "project" | "onSelect" | "selectedId"> & { now: Date }) {
  // Consultation volontaire de tous les objectifs, sans écraser les filtres.
  const dates = rows
    .filter((row) => {
      const p = sessionProject(row);
      return p?.job === project.job && p.format !== "online" && canRequest(row, true, now);
    })
    .sort(chronological);
  if (!dates.length) return null;
  return (
    <details className="calendar-all">
      <summary>
        Toutes les sessions · {jobs[project.job]} · Tous les objectifs ({dates.length})
        <ChevronDown size={18} aria-hidden />
      </summary>
      {dates.map((row) => {
        const p = selection(row, project);
        const registered = !canRequest(row, false, now);
        return (
          <button
            key={row.id}
            aria-pressed={row.id === selectedId}
            onClick={() => onSelect(p, row, registered)}
          >
            <strong>
              {p.kind !== "rental" && kinds[p.kind]} {p.sector} {p.format && formats[p.format]}
            </strong>
            <span>
              {period(row)} {(row.end_date || row.start_date).slice(0, 4)} · {hours(row)}
            </span>
            {registered && <strong>Déjà inscrit à l’écrit uniquement</strong>}
          </button>
        );
      })}
    </details>
  );
}

function MonthCard({
  month,
  lead,
  now,
  rows,
  selectedId,
  project,
  onSelect,
  onAlert,
}: Pick<Props, "rows" | "selectedId" | "project" | "onSelect" | "onAlert"> & {
  month: string;
  lead: boolean;
  now: Date;
}) {
  const title = monthName(month);
  const course =
    (project.kind !== "rental" ? kinds[project.kind] : "") +
    " · " +
    jobs[project.job] +
    (project.sector ? " · " + project.sector : "");
  const exam =
    needsExam(project) && rows.every((row) => examFor(row))
      ? exams.find((e) => e.written.startsWith(month))
      : undefined;
  const closed = exam && parisTime(now) >= exam.cutoff + " 12:00";
  const places = rows.filter((row) => canRequest(row, true, now));
  const open = places.some((row) => canRequest(row, false, now));
  const hasUnknown = rows.some(
    (row) => !Number.isInteger(row.current_participants) || !Number.isInteger(row.max_participants),
  );
  const label = lead
    ? "Prochaine session"
    : closed && !open
      ? "Dossiers clos"
      : open
        ? "Disponible"
        : rows.length && !hasUnknown
          ? "Complet"
          : "À confirmer";
  const alertName = ["Recevoir les dates", title, course, project.format && formats[project.format]]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className={lead ? "lead" : closed ? "closed" : undefined}>
      <div className="month-title">
        <h3>{title}</h3>
        <span>{label}</span>
      </div>
      <p>{course}</p>
      <dl>
        {rows.map((row) => {
          const p = sessionProject(row)!;
          return (
            <div key={row.id}>
              <dt>{p.format ? formats[p.format] : p.sector ? "Mobilité " + p.sector : "Stage"}</dt>
              <dd>
                {period(row)}
                {!canRequest(row, true, now) && (hasUnknown ? " · À confirmer" : " · Complet")}
              </dd>
            </div>
          );
        })}
        {!rows.length && (
          <div>
            <dt>{project.format ? formats[project.format] : "Cours"}</dt>
            <dd>À confirmer</dd>
          </div>
        )}
        {exam && (
          <>
            <div>
              <dt>Écrit dès le</dt>
              <dd>{french(exam.written, { day: "numeric", month: "long" })}</dd>
            </div>
            <div>
              <dt>Clôture à 12 h</dt>
              <dd className="cutoff">{french(exam.cutoff, { dateStyle: "long" })}</dd>
            </div>
          </>
        )}
        {!exam && needsExam(project) && (
          <div>
            <dt>Écrit CMA</dt>
            <dd>À confirmer</dd>
          </div>
        )}
      </dl>
      {places.length > 0 ? (
        <details>
          <summary
            aria-label={
              (open ? "Choisir mes horaires" : "Déjà inscrit à l’écrit") + " · " + title + " · " + course
            }
          >
            {open ? "Choisir mes horaires" : "Déjà inscrit à l’écrit"} <ChevronDown size={18} aria-hidden />
          </summary>
          {!open && (
            <small>Uniquement si la CMA a déjà validé votre dossier et votre paiement pour cet écrit.</small>
          )}
          {places.map((row) => {
            const p = selection(row, project);
            const registered = !canRequest(row, false, now);
            const price = row.price_override ?? row.formations.price;
            return (
              <button
                key={row.id}
                aria-pressed={selectedId === row.id}
                onClick={() => onSelect(p, row, registered)}
              >
                <strong>
                  {selectedId === row.id ? "Votre choix · " : ""}
                  {period(row)}
                  {price != null && " · " + price + " €"}
                </strong>
                <span>{hours(row)}</span>
                {registered && <span>Dossier CMA déjà validé</span>}
              </button>
            );
          })}
        </details>
      ) : closed ? (
        <small>Consultez les prochains mois pour un nouveau dossier.</small>
      ) : (
        <button aria-label={alertName} onClick={() => onAlert(project, month)}>
          Recevoir les dates
        </button>
      )}
    </article>
  );
}

export default function Calendar(props: Props) {
  const { project, selectedId, rows, status, onFilter, onAlert, onRetry } = props;
  const [now, setNow] = useState(() => new Date());
  const [expanded, setExpanded] = useState(false);
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 940px)").matches);
  useEffect(() => {
    const size = window.matchMedia("(max-width: 940px)");
    const resize = () => setCompact(size.matches);
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    size.addEventListener("change", resize);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      size.removeEventListener("change", resize);
    };
  }, []);

  const today = parisTime(now).slice(0, 10);
  const filtered = rows.filter((row) => compatible(row, project) && upcoming(row, now)).sort(chronological);
  const next = recommend(filtered, project, undefined, now);
  const months = new Set(filtered.map(group));
  if (needsExam(project)) {
    exams
      .filter(
        (e) =>
          e.written > today && (e.cutoff + " 12:00" > parisTime(now) || months.has(e.written.slice(0, 7))),
      )
      .slice(0, 3)
      .forEach((e) => months.add(e.written.slice(0, 7)));
  }
  if (!months.size) months.add(today.slice(0, 7));
  const sorted = Array.from(months).sort();
  const nextMonth = next
    ? group(next)
    : sorted.find((month) => {
        const exam = needsExam(project) && exams.find((e) => e.written.startsWith(month));
        return exam && parisTime(now) < exam.cutoff + " 12:00";
      });
  const selected = filtered.find((row) => row.id === selectedId);
  const priority = [nextMonth, selected && group(selected)].filter(Boolean);
  const first = Array.from(new Set([...priority, ...sorted])).slice(0, 3);
  const visible = expanded ? sorted : first.sort();
  // Même ordre visuel et au clavier, y compris au changement de largeur.
  if (compact && nextMonth) visible.sort((a, b) => Number(b === nextMonth) - Number(a === nextMonth));

  return (
    <section id="planning" className="v52-calendar" aria-labelledby="calendar-title">
      <div className="calendar-wrap">
        <div className="calendar-heading">
          <h2 id="calendar-title">
            Prochaines <span>sessions</span>
          </h2>
          <p>
            Choisissez votre objectif, puis votre métier. L’école confirme votre place après vérification.
          </p>
        </div>
        <Filters project={project} onFilter={onFilter} />
        {project.kind === "rental" || project.format === "online" ? (
          <p>
            {project.kind === "rental"
              ? "La location dépend de votre convocation."
              : "En ligne, vous révisez à votre rythme."}{" "}
            <button
              className="reset"
              onClick={() =>
                onFilter({
                  job: project.job,
                  kind: project.kind === "bridge" ? "bridge" : "initial",
                })
              }
            >
              Voir les cours en salle
            </button>
          </p>
        ) : status === "loading" ? (
          <p role="status">Chargement des sessions…</p>
        ) : status === "error" ? (
          <div role="alert">
            Le calendrier est indisponible. <button onClick={onRetry}>Réessayer</button>{" "}
            <button onClick={() => onAlert(project, nextMonth ?? sorted[0])}>
              Recevoir les dates · {jobs[project.job]} · {monthName(nextMonth ?? sorted[0])}
            </button>
          </div>
        ) : (
          <>
            <div className="month-grid">
              {visible.map((month) => (
                <MonthCard
                  {...props}
                  key={month}
                  month={month}
                  lead={!!next && group(next) === month}
                  now={now}
                  rows={filtered.filter((row) => group(row) === month)}
                />
              ))}
            </div>
            {sorted.length > 3 && (
              <button className="reset" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? "Réduire le calendrier" : "Voir tous les mois"}
              </button>
            )}
            <AllDates {...props} now={now} />
            {needsExam(project) && (
              <p className="calendar-note">
                Le cours ne réserve pas de place à l’écrit. Pour le mois visé, la CMA doit valider vos pièces
                et votre paiement avant la clôture à midi, heure de Paris. Seule votre convocation fixe votre
                date.{" "}
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href="https://www.cma-idf.fr/outils/examen-t3p-taxi-vtc-vmdtr"
                >
                  Calendrier CMA
                </a>
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
