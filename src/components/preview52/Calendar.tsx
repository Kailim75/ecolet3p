import { useEffect, useState } from "react";
import { ArrowRight, Bell, ChevronDown } from "lucide-react";
import { publicHours, publicPrice, type PublicSession } from "@/lib/publicSessions";
import rates from "@/data/tarifs.json";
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
const renewRates = { vtc: rates.continueVTC, taxi: rates.continueTaxi, vmdtr: rates.continueVMDTR };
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

function courseName(project: Project) {
  return [
    project.kind !== "rental" && kinds[project.kind],
    project.kind !== "mobility" && jobs[project.job],
    project.sector,
  ]
    .filter(Boolean)
    .join(" · ");
}

function Filters({ project: p, onFilter }: Pick<Props, "project" | "onFilter">) {
  return (
    <div className="calendar-filters">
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
      <details className="calendar-options">
        <summary>
          <span>
            {p.kind === "rental" ? "Location" : kinds[p.kind]}
            {p.format ? " · " + formats[p.format] : p.kind === "initial" && " · Tous les horaires"}
          </span>
          <span>Modifier</span>
          <ChevronDown size={17} aria-hidden />
        </summary>
        <div className="calendar-fields">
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
      </details>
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
  if (!dates.some((row) => !compatible(row, project))) return null;
  return (
    <details className="calendar-all">
      <summary>
        Toutes les sessions · {jobs[project.job]} ({dates.length})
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
              {period(row)} {(row.end_date || row.start_date).slice(0, 4)} · {publicHours(row)}
            </span>
            {registered && <strong>Déjà inscrit à l’écrit uniquement</strong>}
          </button>
        );
      })}
    </details>
  );
}

function unknown(row: PublicSession) {
  return !Number.isInteger(row.current_participants) || !Number.isInteger(row.max_participants);
}

function examIn(month: string, project: Project, rows: PublicSession[]) {
  if (needsExam(project) && rows.every((row) => examFor(row))) {
    return exams.find((e) => e.written.startsWith(month));
  }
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
  const course = courseName(project);
  const exam = examIn(month, project, rows);
  const closed = exam && parisTime(now) >= exam.cutoff + " 12:00";
  const places = rows.filter((row) => canRequest(row, true, now));
  const open = places.some((row) => canRequest(row, false, now));
  const hasUnknown = rows.some(unknown);
  const alertName = ["Recevoir les dates", title, course, project.format && formats[project.format]]
    .filter(Boolean)
    .join(" · ");
  const lesson = (row: PublicSession) => {
    const p = selection(row, project);
    const available = canRequest(row, true, now);
    const registered = available && !canRequest(row, false, now);
    const onlyChoice = !registered && available && places.length === 1;
    const rhythm = p.format ? formats[p.format] : p.sector ? "Mobilité " + p.sector : "Stage";
    const dates = period(row);
    const price = publicPrice(row);
    const hours = publicHours(row);
    const content = (
      <span className="calendar-slot-info">
        <span>
          <strong>
            {rhythm} · {dates}
          </strong>
          <small>{hours}</small>
        </span>
        <strong>{price}</strong>
      </span>
    );

    if (!available && !unknown(row)) {
      return (
        <div key={row.id} className="calendar-full">
          {content}
          <span>Complet</span>
        </div>
      );
    }
    const action = registered
      ? "Déjà inscrit à l’écrit"
      : available
        ? "Demander une place"
        : "Demander une confirmation";
    const label = registered ? [dates, rhythm, action] : [action, rhythm, dates];
    return (
      <button
        key={row.id}
        className={onlyChoice ? "calendar-slot single" : "calendar-slot"}
        aria-label={[...label, price, hours, title, course].join(" · ")}
        aria-pressed={selectedId === row.id}
        onClick={() => (available ? onSelect(p, row, registered) : onAlert(p, month))}
      >
        {content}
        {onlyChoice || !available ? (
          <span className="calendar-slot-action">
            {action} <ArrowRight size={17} aria-hidden />
          </span>
        ) : (
          <ArrowRight size={18} aria-hidden />
        )}
      </button>
    );
  };

  if (closed && !open) {
    return (
      <details className="calendar-closed">
        <summary>
          <strong>{title}</strong>
          <span>{places.length ? "Déjà inscrit à l’écrit" : "Dossiers clos"}</span>
          <ChevronDown size={17} aria-hidden />
        </summary>
        <p>
          {places.length
            ? "Seuls les candidats dont le dossier et le paiement sont déjà validés par la CMA peuvent choisir un cours."
            : "Les inscriptions à l’écrit sont closes et aucun créneau n’est disponible."}
        </p>
        {places.map(lesson)}
      </details>
    );
  }
  if (!rows.length) {
    return (
      <div className="calendar-wait">
        <div>
          <strong>{title}</strong>
          <small>
            {exam ? "Écrit dès le " + french(exam.written, { day: "numeric", month: "long" }) + " · " : ""}
            Cours à venir
          </small>
        </div>
        <button aria-label={alertName} onClick={() => onAlert(project, month)}>
          <Bell size={16} aria-hidden /> Recevoir les dates
        </button>
      </div>
    );
  }
  return (
    <article className={lead ? "lead" : undefined}>
      <div className="month-title">
        <h3>{title}</h3>
        <span>
          {lead ? "Prochaine session" : open ? "Disponible" : hasUnknown ? "Places à vérifier" : "Complet"}
        </span>
      </div>
      {exam ? (
        <div className="exam-dates">
          <span>
            Écrit dès le <strong>{french(exam.written, { day: "numeric", month: "long" })}</strong>
          </span>
          <span>
            Clôture CMA le{" "}
            <strong>{french(exam.cutoff, { day: "numeric", month: "long", year: "numeric" })} à 12 h</strong>
          </span>
        </div>
      ) : (
        needsExam(project) && <div className="exam-dates">Écrit CMA à confirmer</div>
      )}
      <div className="calendar-slots">
        {places.length > 1 && <p>Demander une place</p>}
        {rows.map(lesson)}
        {!places.length && !hasUnknown && (
          <button aria-label={alertName} onClick={() => onAlert(project, month)}>
            <Bell size={16} aria-hidden /> Recevoir les dates
          </button>
        )}
      </div>
    </article>
  );
}

export default function Calendar(props: Props) {
  const { project, selectedId, rows, status, onFilter, onAlert, onRetry } = props;
  const [now, setNow] = useState(() => new Date());
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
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
  const sorted = Array.from(months).sort();
  const byMonth = (month: string) => filtered.filter((row) => group(row) === month);
  const selected = filtered.find((row) => row.id === selectedId);
  const main: string[] = [];
  const other: string[] = [];
  for (const month of sorted) {
    const lessons = byMonth(month);
    const exam = examIn(month, project, lessons);
    if (!lessons.length || (exam && parisTime(now) >= exam.cutoff + " 12:00")) other.push(month);
    else main.push(month);
  }
  const priority = [next, selected].filter((row): row is PublicSession => !!row).map(group);
  const ordered = Array.from(new Set([...priority.filter((month) => main.includes(month)), ...main]));
  const later = other.filter((month) => !byMonth(month).length);
  const closed = other.filter((month) => byMonth(month).length);
  const shown = expanded ? ordered : ordered.slice(0, 3);
  const extras = [...(expanded ? later : later.slice(0, 1)), ...closed];
  const alertMonth = ordered[0] ?? later[0] ?? "";
  const card = (month: string) => (
    <MonthCard
      {...props}
      key={month}
      month={month}
      lead={!!next && group(next) === month}
      now={now}
      rows={byMonth(month)}
    />
  );

  return (
    <section id="planning" className="v52-calendar" aria-labelledby="calendar-title">
      <div className="calendar-wrap">
        <div className="calendar-heading">
          <h2 id="calendar-title">
            Prochaines <span>sessions</span>
          </h2>
          <p>L’école confirme votre place après vérification.</p>
        </div>
        <Filters
          project={project}
          onFilter={(p) => {
            setExpanded(false);
            onFilter(p);
          }}
        />
        {(project.kind === "renew" || project.kind === "mobility") && (
          <p className="calendar-project" aria-live="polite">
            <strong>{courseName(project)}</strong>
            <span>
              {project.kind === "renew"
                ? renewRates[project.job] + " € · " + rates.dureeContinueHeures + " h"
                : rates.mobiliteGeographique + " €" +
                  (project.sector === "75" ? " · " + rates.dureeMobilite75Heures + " h"
                    : project.sector === "92" ? " · " + rates.dureeMobilite92Heures + " h" : "")}
            </span>
          </p>
        )}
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
            <button onClick={() => onAlert(project, alertMonth)}>
              Recevoir les dates · {jobs[project.job]}
              {alertMonth && " · " + monthName(alertMonth)}
            </button>
          </div>
        ) : (
          <>
            {!sorted.length && (
              <div className="calendar-empty calendar-wait">
                <div>
                  <strong>{courseName(project)}</strong>
                  <small>Aucune date publiée pour le moment.</small>
                </div>
                <button
                  aria-label={"Recevoir les dates · " + courseName(project)}
                  onClick={() => onAlert(project, "")}
                >
                  <Bell size={16} aria-hidden /> Recevoir les dates
                </button>
              </div>
            )}
            <div className={shown.length === 1 && extras.length ? "calendar-pair" : undefined}>
              {shown.length > 0 && <div className="month-grid">{shown.map(card)}</div>}
              {extras.length > 0 && (
                <div className="calendar-extras">
                  <p>{shown.length ? "Autres dates" : "Aucun nouveau cours publié pour ces critères."}</p>
                  {extras.map(card)}
                </div>
              )}
            </div>
            {(ordered.length > 3 || later.length > 1) && (
              <button className="reset" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? "Réduire le calendrier" : "Voir tous les mois"}
              </button>
            )}
            <AllDates {...props} now={now} />
            {needsExam(project) && (
              <p className="calendar-note">
                L’inscription à l’écrit est distincte du cours. La CMA doit valider dossier et paiement avant
                la clôture à midi (heure de Paris). Seule la convocation fixe la date.{" "}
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
