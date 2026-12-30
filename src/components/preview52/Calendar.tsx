import { useEffect, useState } from "react";
import { withCampaign } from "../formations/courseLinks";
import { ArrowRight, Bell, Check, ChevronDown, Clock, MapPin, Phone } from "lucide-react";
import { courseDuration, publicHours, publicLocation, publicPrice, type PublicSession } from "@/lib/publicSessions";
import rates from "@/data/tarifs.json";
import { jobs, type Job, type OverviewFilter, type Project } from "./types";
import {
  canRequest,
  chronological,
  confirmedTerms,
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
  overview?: boolean;
  compact?: boolean;
  overviewFilter: OverviewFilter;
  onOverviewFilter: (filter: OverviewFilter) => void;
  onOverview?: () => void;
  onCallback?: (project: Project, row: PublicSession, registered: boolean) => void;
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
const formats = { day: "Journée", night: "Soir", distance: "À distance", online: "En ligne" } as const;
const families = {
  initial: "Formation initiale",
  renew: "Formation continue",
  mobility: "Mobilité Taxi",
  bridge: "Passerelle",
} as const;
type Family = keyof typeof families;
const categories = Object.keys(families) as Family[];
const professions = Object.keys(jobs) as Job[];

// Réutiliser les mêmes formats à chaque rafraîchissement du calendrier.
const frenchDates = {
  shortMonth: new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "short" }),
  weekday: new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long" }),
  day: new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" }),
  month: new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "long", year: "numeric" }),
  full: new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }),
};
function french(iso: string, format: keyof typeof frenchDates = "day") {
  return frenchDates[format].format(new Date(iso + "T12:00:00Z"));
}
function monthName(month: string) {
  const name = french(month + "-01", "month");
  return name[0].toUpperCase() + name.slice(1);
}
function period(row: PublicSession) {
  const { start_date: start, end_date: end } = row;
  if (!end || start === end) return french(start);
  const from = start.slice(0, 7) === end.slice(0, 7) ? Number(start.slice(8, 10))
    : french(start, start.slice(0, 4) === end.slice(0, 4) ? "day" : "full");
  return from + " au " + french(end);
}
function group(row: PublicSession) {
  return (examFor(row)?.written ?? row.start_date).slice(0, 7);
}

// Les sessions sont déjà triées, avec les créneaux ouverts en premier.
// En mobilité, chaque département représente une formation distincte.
function splitDates(rows: PublicSession[], compact = false) {
  if (!compact) return [rows.slice(0, 2), rows.slice(2)];
  const seen = new Set<string>();
  const first: PublicSession[] = [];
  const extra: PublicSession[] = [];
  for (const row of rows) {
    const project = sessionProject(row)!;
    const key = project.sector ?? project.job;
    if (seen.has(key)) extra.push(row);
    else {
      first.push(row);
      seen.add(key);
    }
  }
  return [first, extra];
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

function Filters({
  project, onFilter, onOverview, overview, filter, setFilter, months, startMonth, setStartMonth,
}: Pick<Props, "project" | "onFilter" | "onOverview" | "overview"> & {
  filter: OverviewFilter;
  setFilter: (filter: OverviewFilter) => void;
  months: string[];
  startMonth: string;
  setStartMonth: (value: string) => void;
}) {
  const p = overview ? filter : project;
  const reset = () => {
    setStartMonth("");
    if (onOverview) onOverview();
    else if (overview) setFilter({});
    else onFilter({ job: project.job, kind: "initial" });
  };
  return (
    <div className="calendar-filters">
      <details className="calendar-options">
        <summary>
          <span className="calendar-label">Votre projet</span>
          <span className="calendar-edit">Modifier</span>
          <span>
            {!p.kind ? "Toutes les formations" : p.kind === "rental" ? "Location" : overview ? families[p.kind] : kinds[p.kind]}
            {p.format ? " · " + formats[p.format] : ""}
          </span>
          <ChevronDown size={17} aria-hidden />
        </summary>
        <div className="calendar-fields">
          <div role="group" aria-label="Objectif">
            {categories.map((kind) => (
              <button
                key={kind}
                aria-pressed={kind === p.kind}
                onClick={() => overview
                  ? setFilter({ kind, job: kind === "mobility" ? "taxi" : filter.job })
                  : onFilter(kind === project.kind ? project : { kind, job: kind === "mobility" ? "taxi" : project.job })}
              >
                {overview ? families[kind] : kinds[kind]}
              </button>
            ))}
          </div>
          {(!p.kind || p.kind === "initial") && p.format !== "online" && (
            <div role="group" aria-label="Horaires de cours">
              {([undefined, "day", "night", "distance"] as const).map((format) => (
                <button
                  key={format ?? "all"}
                  aria-pressed={format === p.format}
                  onClick={() => overview
                    ? setFilter({ ...filter, kind: format ? "initial" : filter.kind, format })
                    : onFilter({ ...project, format })}
                >
                  {format ? formats[format] : "Tous les horaires"}
                </button>
              ))}
            </div>
          )}
          <button className="reset" onClick={reset}>Réinitialiser</button>
        </div>
      </details>
      <div className="calendar-profession">
      <span className="calendar-label">{p.kind === "mobility" ? "Département de mobilité" : "Votre métier"}</span>
      {p.kind === "mobility" ? (
        <div role="group" aria-label="Département de mobilité">
          {(["75", "92"] as const).map((sector) => (
            <button
              key={sector}
              aria-pressed={!overview && project.sector === sector}
              onClick={() => onFilter({ kind: "mobility", job: "taxi", sector })}
            >
              {sector === "75" ? "Paris · 75" : "Hauts-de-Seine · 92"}
            </button>
          ))}
        </div>
      ) : (
        <div role="group" aria-label="Métier">
          {overview && <button aria-pressed={!p.job} onClick={() => setFilter({ ...filter, job: undefined })}>Tous</button>}
          {professions.map((job) => (
            <button
              key={job}
              aria-pressed={job === p.job}
              onClick={() => overview
                ? setFilter({ ...filter, job })
                : onFilter({ ...project, job, sector: job === project.job ? project.sector : undefined })}
            >
              {jobs[job]}
            </button>
          ))}
        </div>
      )}
      </div>
      <label className="calendar-date">
        <span className="calendar-label">Mois de début</span>
        <select value={startMonth} disabled={!months.length} onChange={(event) => setStartMonth(event.target.value)}>
          <option value="">Toutes les dates</option>
          {months.map((month) => <option key={month} value={month}>{french(month + "-01", "month")}</option>)}
        </select>
        <ChevronDown size={17} aria-hidden />
      </label>
      {((!overview && onOverview) || (overview && (filter.kind || filter.job))) && (
        <button className="reset calendar-return" onClick={reset}>Toutes les formations</button>
      )}
    </div>
  );
}

function AllDates({
  rows,
  project,
  now,
  onSelect,
  selectedId,
  onCallback,
}: Pick<Props, "rows" | "project" | "onSelect" | "selectedId" | "onCallback"> & { now: Date }) {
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
          <div className="calendar-other" key={row.id}>
            <button aria-pressed={row.id === selectedId} onClick={() => onSelect(p, row, registered)}>
              <strong>
                {p.kind !== "rental" && kinds[p.kind]} {p.sector} {p.format && formats[p.format]}
              </strong>
              <span>
                {period(row)} {(row.end_date || row.start_date).slice(0, 4)} · {publicHours(row)} · {publicLocation(row)} · {publicPrice(row)}
              </span>
              {registered && <strong>Déjà inscrit à l’écrit uniquement</strong>}
              <strong>Demander une place</strong>
            </button>
            {onCallback && (
              <button className="reset"
                aria-label={["Être rappelé", courseName(p), period(row), publicHours(row)].join(" · ")}
                onClick={() => onCallback(p, row, registered)}>
                Être rappelé
              </button>
            )}
          </div>
        );
      })}
    </details>
  );
}

function unknown(row: PublicSession) {
  return !Number.isInteger(row.current_participants) || !Number.isInteger(row.max_participants)
    || row.current_participants < 0 || row.max_participants < 0;
}

function SessionInfo({ row, project, title, overview }: {
  row: PublicSession;
  project: Project;
  title: string;
  overview?: boolean;
}) {
  const { start_date: start, end_date: end } = row;
  const renewal = project.kind === "renew";
  const consecutive = !!end && Date.parse(end) - Date.parse(start) === 86400000;
  const sameMonth = consecutive && start.slice(0, 7) === end.slice(0, 7);
  const duration = renewal ? rates.dureeContinueHeures + " h en salle" : courseDuration(row, project.sector);
  const weekdays = consecutive ? french(start, "weekday") + " et " + french(end, "weekday")
    : !end || start === end ? french(start, "weekday") : "";
  const summary = [weekdays, duration].filter(Boolean).join(" · ");
  return (
    <div className="calendar-slot-info">
      <div className="calendar-stamp" aria-hidden>
        <span>{french(start, "shortMonth")}</span>
        <strong>{Number(start.slice(8))}{sameMonth ? " + " + Number(end.slice(8)) : ""}</strong>
        <span>{start.slice(0, 4)}</span>
      </div>
      <div className="calendar-when">
        {renewal && !overview ? (
          <>
            <span className="calendar-course">Formation continue {jobs[project.job]}</span>
            <strong>{sameMonth ? Number(start.slice(8)) + " et " + french(end, "full")
              : period(row) + " " + (end || start).slice(0, 4)}</strong>
          </>
        ) : (
          <strong>{title} · {period(row)}<span> {(end || start).slice(0, 4)}</span></strong>
        )}
        {summary && <span className="calendar-duration">{summary}</span>}
        <span className="calendar-detail"><Clock size={16} aria-hidden />{publicHours(row)}</span>
        <span className="calendar-detail"><MapPin size={16} aria-hidden />{publicLocation(row)}</span>
      </div>
      <div className="calendar-tariff">
        <strong>{publicPrice(row)}</strong>
        {renewal && consecutive && <span>pour les 2 jours</span>}
        {renewal && <span><Check size={15} aria-hidden /> Attestation incluse</span>}
      </div>
    </div>
  );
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
  onCallback,
  overview,
  part,
}: Pick<Props, "rows" | "selectedId" | "project" | "onSelect" | "onAlert" | "onCallback" | "overview"> & {
  month: string;
  lead: boolean;
  part?: "first" | "following";
  now: Date;
}) {
  const title = monthName(month);
  const course = courseName(project);
  const exam = examIn(month, project, rows);
  const closed = exam && parisTime(now) >= exam.cutoff + " 12:00";
  const places = new Set<PublicSession>();
  const openRows = new Set<PublicSession>();
  for (const row of rows) {
    if (!canRequest(row, true, now)) continue;
    places.add(row);
    if (canRequest(row, false, now)) openRows.add(row);
  }
  const open = openRows.size > 0;
  const hasUnknown = rows.some(unknown);
  const alertName = ["Recevoir les dates", title, course, project.format && formats[project.format]]
    .filter(Boolean)
    .join(" · ");
  const lesson = (row: PublicSession) => {
    const p = overview ? sessionProject(row)! : selection(row, project);
    const available = places.has(row);
    const registered = available && !openRows.has(row);
    const rhythm = p.format ? formats[p.format] : p.sector ? "Mobilité " + p.sector : "Stage";
    const dates = period(row);
    const price = publicPrice(row);
    const hours = publicHours(row);
    const location = publicLocation(row);
    const courseTitle = p.kind === "mobility"
      ? p.sector === "75" ? "Paris · 75" : p.sector === "92" ? "Hauts-de-Seine · 92" : "Département à confirmer"
      : [jobs[p.job], p.format && formats[p.format]].filter(Boolean).join(" · ");
    const content = <SessionInfo row={row} project={p} title={courseTitle} overview={overview} />;

    if (!available && !unknown(row)) {
      return (
        <div key={row.id} className="calendar-full">
          {content}
          <strong>Complet</strong>
        </div>
      );
    }
    const action = available ? "Demander une place" : "Demander une confirmation";
    const label = registered ? [dates, rhythm, "Déjà inscrit à l’écrit", action] : [action, rhythm, dates];
    const details = [price, hours, title, courseName(p), location];
    return (
      <div key={row.id} className="calendar-choice">
        {content}
        <div className="calendar-actions">
          {registered && <strong>Dossier CMA validé requis</strong>}
          {!available && <strong>Places à vérifier avec l’école</strong>}
          <button
            className="calendar-apply"
            aria-label={[...label, ...details].join(" · ")}
            aria-haspopup="dialog"
            aria-pressed={selectedId === row.id}
            onClick={() => (available ? onSelect(p, row, registered) : onAlert(p, month))}
          >
            <span>{action}</span> <ArrowRight size={17} aria-hidden />
          </button>
          {available && <small>Sans paiement à cette étape.</small>}
          {available && onCallback && (
            <button type="button" className="reset calendar-callback"
              aria-haspopup="dialog"
              onClick={() => onCallback(p, row, registered)}>
              <Phone size={15} aria-hidden /> Être rappelé
              <span className="sr-only"> · {[dates, ...details, rhythm].join(" · ")}</span>
            </button>
          )}
        </div>
        {registered && overview && (
          <div className="calendar-next">
            Pas encore inscrit à l’écrit ?
            <button type="button" className="reset" onClick={() => onAlert(p, "")}>
              Recevoir les prochaines dates <ArrowRight size={15} aria-hidden />
              <span className="sr-only"> · {courseName(p)} · {rhythm}</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  if (closed && !open) {
    return (
      <details className="calendar-closed">
        <summary>
          <strong>{title}</strong>
          <span>{places.size ? "Déjà inscrit à l’écrit" : "Dossiers clos"}</span>
          <ChevronDown size={17} aria-hidden />
        </summary>
        <p>
          {places.size
            ? "La CMA doit déjà avoir validé votre dossier et votre paiement pour cet écrit."
            : "Les inscriptions à l’écrit sont closes et aucun créneau n’est disponible."}
        </p>
        {rows.map(lesson)}
      </details>
    );
  }
  if (!rows.length) {
    return (
      <div className="calendar-wait">
        <div>
          <strong>{title}</strong>
          <small>
            {exam ? "Écrit dès le " + french(exam.written) + " · " : ""}
            Cours à venir
          </small>
        </div>
        <button aria-label={alertName} onClick={() => onAlert(project, month)}>
          <Bell size={16} aria-hidden /> Recevoir les dates
        </button>
      </div>
    );
  }
  // Le mois entier détermine la disponibilité et les échéances, même si
  // la première séance occupe la rangée de comparaison à elle seule.
  if (part === "following") {
    return <div className="calendar-slots">{rows.slice(1).map(lesson)}</div>;
  }
  return (
    <article className={lead ? "lead" : undefined}>
      <div className="calendar-month-heading">
        <div className="month-title">
          <h3>{title}</h3>
          <span className={open ? "open" : undefined}>
            {lead ? "Prochaine session" : open ? "Disponible" : places.size ? "Dossier CMA validé requis"
              : hasUnknown ? "Places à vérifier" : "Complet"}
          </span>
        </div>
        {exam ? (
          <div className="exam-dates">
            <span>
              Écrit dès le <strong>{french(exam.written)}</strong>
            </span>
            <span>
              Clôture CMA le{" "}
              <strong>{french(exam.cutoff, "full")} à 12 h</strong>
            </span>
          </div>
        ) : (
          needsExam(project) && <div className="exam-dates">Écrit CMA à confirmer</div>
        )}
      </div>
      <div className="calendar-slots">
        {part === "first" ? lesson(rows[0]) : rows.map(lesson)}
        {!overview && !places.size && !hasUnknown && (
          <button aria-label={alertName} onClick={() => onAlert(project, month)}>
            <Bell size={16} aria-hidden /> Recevoir les dates
          </button>
        )}
      </div>
    </article>
  );
}

function ExamNote() {
  return (
    <p className="calendar-note">
      L’inscription à l’écrit est distincte du cours. La CMA doit valider dossier et paiement avant
      la clôture à midi (heure de Paris). Seule la convocation fixe la date.{" "}
      <a target="_blank" rel="noopener noreferrer" href="https://www.cma-idf.fr/outils/examen-t3p-taxi-vtc-vmdtr">
        Calendrier CMA
      </a>
    </p>
  );
}

function DateAlerts({
  kind, filter, onAlert,
}: Pick<Props, "onAlert"> & { kind: Family; filter: OverviewFilter }) {
  const options = kind === "mobility"
    ? (["75", "92"] as const).map((sector) => ({ job: "taxi" as const, sector, kind }))
    : (filter.job ? [filter.job] : professions).map((job) => ({ job, kind, format: filter.format }));
  if (options.length === 1) {
    const project = options[0];
    return (
      <div className="calendar-notify">
        <button aria-label={"Recevoir les dates · " + courseName(project)} onClick={() => onAlert(project, "")}>
          <Bell size={16} aria-hidden /> Recevoir les dates
        </button>
      </div>
    );
  }
  return (
    <div className="calendar-notify">
      <p>Recevoir les prochaines dates</p>
      {options.map((project) => {
        const name = courseName(project);
        return (
          <button key={name} onClick={() => onAlert(project, "")} aria-label={"Recevoir les dates · " + name}>
            {"sector" in project ? (project.sector === "75" ? "Paris · 75" : "Hauts-de-Seine · 92") : jobs[project.job]}
          </button>
        );
      })}
    </div>
  );
}

// Après un choix d’horaire, proposer une alerte pour le premier mois
// d’examen sans cours publié, sans inventer de séance ni de tarif.
function MonthAlerts({ sessions, format, now, onAlert }: Pick<Props, "onAlert"> & {
  sessions: PublicSession[];
  format: OverviewFilter["format"];
  now: Date;
}) {
  const opening = exams.filter((exam) => exam.cutoff + " 12:00" > parisTime(now));
  const jobsHere = new Set(sessions.map((row) => sessionProject(row)!.job));
  return (
    <div className="calendar-month-alerts">
      {[...jobsHere].map((job) => {
        const dates = sessions.filter((row) => sessionProject(row)?.job === job);
        const firstMissing = opening.find((exam) => !dates.some((row) => group(row) === exam.written.slice(0, 7)));
        if (!firstMissing) return null;
        const month = firstMissing.written.slice(0, 7);
        const project = { kind: "initial", job, format } as const;
        return (
          <button key={job} className="reset"
            onClick={() => onAlert(project, month)}
            aria-label={["Recevoir les dates", monthName(month), courseName(project), formats[format]].join(" · ")}>
            <Bell size={16} aria-hidden /> Recevoir les dates · {monthName(month)} · {jobs[job]}
          </button>
        );
      })}
    </div>
  );
}

function CheckWithSchool() {
  const search = typeof window === "undefined" ? "" : window.location.search;
  return <p className="calendar-note">
    Certaines sessions nécessitent une vérification du tarif ou des modalités.{" "}
    <a href={withCampaign("/contact#joindre", search)}>Contacter l’école</a>
  </p>;
}

function matchesOverview(project: Project, filter: OverviewFilter) {
  return (!filter.job || filter.job === project.job)
    && (!filter.kind || filter.kind === project.kind)
    && (!filter.format || filter.format === project.format);
}

function Overview(props: Props & { filter: OverviewFilter; now: Date; startMonth: string }) {
  const { rows, filter, now, startMonth, status, onRetry, onAlert } = props;
  if (status === "loading") return <p role="status">Chargement des sessions…</p>;
  if (status === "error") return (
    <div role="alert">
      Le calendrier est indisponible. <button onClick={onRetry}>Réessayer</button>
    </div>
  );

  // Les dates de la CMA ne créent jamais de séance dans cette vue.
  const groups = new Map<Family, PublicSession[]>();
  const uncertain = new Set<Family>();
  const seen = new Set<string>();
  for (const row of rows) {
    const p = sessionProject(row);
    if (!p || p.kind === "rental" || p.format === "online" || !upcoming(row, now) || seen.has(row.id)) continue;
    if (!matchesOverview(p, filter)) continue;
    if (!confirmedTerms(row)) { uncertain.add(p.kind); continue; }
    seen.add(row.id);
    const sessions = groups.get(p.kind) ?? [];
    sessions.push(row);
    groups.set(p.kind, sessions);
  }

  const visible = categories.filter((kind) =>
    filter.kind ? kind === filter.kind
      : kind === "bridge" ? groups.has(kind)
        : kind !== "mobility" || !filter.job || filter.job === "taxi",
  );
  const overviewClass = ["calendar-overview", props.compact && "calendar-compact",
    visible.length > 1 && "calendar-compare"].filter(Boolean).join(" ");
  return (
    <>
      <div className={overviewClass}>
        {visible.map((kind) => {
          const sessions = (groups.get(kind) ?? []).sort(chronological);
          const restricted: PublicSession[] = [];
          const available: PublicSession[] = [];
          const other: PublicSession[] = [];
          for (const row of sessions) {
            const exam = examFor(row);
            if (exam && parisTime(now) >= exam.cutoff + " 12:00") restricted.push(row);
            else if (canRequest(row, false, now)) available.push(row);
            else other.push(row);
          }
          function cards(dates: PublicSession[], highlightFirst = false) {
            // Le tarif, la disponibilité et le secteur restent ceux de chaque séance.
            // Deux cours du même mois peuvent avoir des repères CMA différents.
            const months = new Map<string, PublicSession[]>();
            for (const row of dates) {
              const key = group(row) + (examFor(row) ? "-cma" : "");
              const list = months.get(key) ?? [];
              list.push(row);
              months.set(key, list);
            }
            return Array.from(months).flatMap(([key, list], index) => {
              const propsForMonth = { ...props, month: group(list[0]), lead: false,
                project: sessionProject(list[0])!, rows: list };
              if (!highlightFirst || index > 0) return [<MonthCard {...propsForMonth} key={key} />];
              return [
                <MonthCard {...propsForMonth} key={key} part="first" />,
                ...(list.length > 1 ? [<MonthCard {...propsForMonth} key={key + "-more"} part="following" />] : []),
              ];
            });
          }
          const [first, extra] = splitDates([...available, ...other], props.compact);
          const [featured, ...following] = cards(first, true);
          return (
            <div className="calendar-family" role="group" aria-label={families[kind]} key={kind}>
              <div className="calendar-family-heading">
                <p className="calendar-family-title">{families[kind]}</p>
                {kind === "mobility" && !sessions.length && (
                  <p className="calendar-none">
                    Taxis parisiens (75) ou taxis communaux des Hauts-de-Seine (92) · {rates.mobiliteGeographique} €
                  </p>
                )}
                {uncertain.has(kind) ? <CheckWithSchool /> :
                  !sessions.length && <p className="calendar-none">{startMonth
                    ? "Aucune session ne débute ce mois-ci." : "Aucune date publiée pour le moment."}</p>}
              </div>
              <div className="month-grid">
                {featured}
                <div className="calendar-following">
                  {following}
                  {!!extra.length && (
                    <details className="calendar-more">
                      <summary>
                        {extra.length === 1 ? "Voir une autre session" : "Voir les " + extra.length + " autres sessions"}
                        <ChevronDown size={16} aria-hidden />
                      </summary>
                      {cards(extra)}
                    </details>
                  )}
                  {cards(restricted)}
                  {kind === "initial" && filter.format && !startMonth && !!available.length && (
                    <MonthAlerts sessions={sessions} format={filter.format} now={now} onAlert={onAlert} />
                  )}
                  {!available.length && <DateAlerts kind={kind} filter={filter} onAlert={onAlert} />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {(groups.has("initial") || groups.has("bridge")) && <ExamNote />}
    </>
  );
}

export default function Calendar(props: Props) {
  const { project, onFilter } = props;
  const [now, setNow] = useState(() => new Date());
  const [expanded, setExpanded] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("");
  const filter = props.overviewFilter;
  // Le mois du premier cours peut différer du mois de l'écrit CMA.
  const months = new Set<string>();
  if (props.status === "ready") {
    for (const row of props.rows) {
      const p = sessionProject(row);
      if (!p || !upcoming(row, now) || !confirmedTerms(row)) continue;
      if (props.overview ? matchesOverview(p, filter) : compatible(row, project)) {
        months.add(row.start_date.slice(0, 7));
      }
    }
  }
  const startMonth = months.has(selectedMonth) ? selectedMonth : "";
  const rows = startMonth ? props.rows.filter((row) => row.start_date.startsWith(startMonth)) : props.rows;
  useEffect(() => {
    if (props.status === "ready" && selectedMonth && !startMonth) setSelectedMonth("");
  }, [props.status, selectedMonth, startMonth]);
  useEffect(() => {
    setExpanded(false);
  }, [props.overview, project.job, project.kind, project.format, project.sector, startMonth]);
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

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
          overview={props.overview}
          filter={filter}
          months={Array.from(months).sort()}
          startMonth={startMonth}
          setStartMonth={setSelectedMonth}
          setFilter={props.onOverviewFilter}
          onOverview={props.onOverview}
          onFilter={(p) => {
            setExpanded(false);
            onFilter(p);
          }}
        />
        {startMonth && (
          <div className="calendar-next">
            <span>Début des cours en {french(startMonth + "-01", "month")}</span>
            <button type="button" className="reset" onClick={() => setSelectedMonth("")}>
              Voir les autres mois <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        )}
        {props.overview ? (
          <Overview {...props} rows={rows} filter={filter} now={now} startMonth={startMonth} />
        ) : (
          <ProjectDates {...props} rows={rows} now={now} startMonth={startMonth} expanded={expanded} setExpanded={setExpanded} />
        )}
      </div>
    </section>
  );
}

// Les calculs par mois ne concernent que le planning d'un projet sélectionné.
function ProjectDates(props: Props & { now: Date; startMonth: string; expanded: boolean; setExpanded: (open: boolean) => void }) {
  const { project, selectedId, rows, status, onFilter, onAlert, onRetry, now, expanded, setExpanded } = props;
  const today = parisTime(now).slice(0, 10);
  const matching = rows.filter((row) => compatible(row, project) && upcoming(row, now));
  const filtered = matching.filter(confirmedTerms).sort(chronological);
  const uncertain = filtered.length !== matching.length;
  const next = recommend(filtered, project, undefined, now);
  const months = new Set(filtered.map(group));
  if (!props.startMonth && needsExam(project)) {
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
  const tariffs = new Set(filtered.map(publicPrice));
  const price = tariffs.size > 1 ? "Tarif selon la session" : filtered.length ? publicPrice(filtered[0])
    : (project.kind === "renew" ? renewRates[project.job] : rates.mobiliteGeographique) + " €";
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
    <>
      {(project.kind === "mobility" || (project.kind === "renew" && !filtered.length)) && (
        <p className="calendar-project" aria-live="polite">
          <strong>{courseName(project)}</strong>
          <span>
            {project.kind === "renew" ? price + " · " + rates.dureeContinueHeures + " h" : <>
              {price} · <a className="underline underline-offset-4" href={withCampaign(
                project.sector ? "/formations/mobilite/" + project.sector + "#programme" : "/formations/mobilite",
                typeof window === "undefined" ? "" : window.location.search,
              )}>{project.sector ? "Voir le programme" : "Comparer les zones"}</a>
            </>}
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
          {uncertain && <CheckWithSchool />}
          {!sorted.length && (
            <div className="calendar-empty calendar-wait">
              <div>
                <strong>{courseName(project)}</strong>
                <small>{uncertain ? "Les dates restent à confirmer." : "Aucune date publiée pour le moment."}</small>
              </div>
              <button
                aria-label={"Recevoir les dates · " + courseName(project)}
                onClick={() => onAlert(project, "")}
              >
                <Bell size={16} aria-hidden /> Recevoir les dates
              </button>
            </div>
          )}
          <div>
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
          {(next || (closed.length > 0 && !later.length)) && (
            <div className="calendar-next">
              {next ? "Ces dates ne vous conviennent pas ?" : "Pas encore inscrit à l’écrit ?"}
              <button type="button" className="reset" onClick={() => onAlert(project, "")}>
                Recevoir les prochaines dates <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          )}
          <AllDates {...props} now={now} />
          {needsExam(project) && <ExamNote />}
        </>
      )}
    </>
  );
}
