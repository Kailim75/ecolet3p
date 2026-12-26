import { withCampaign } from "@/components/formations/courseLinks";
import { useEffect, useRef, useState } from "react";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import type { PublicSession } from "@/lib/publicSessions";
import { jobs, type Inquiry, type Job, type Project } from "./types";
import { compatible, confirmedTerms, examFor, needsExam, recommend, upcoming } from "./schedule";

interface Props {
  project?: Project;
  selectedId?: string;
  rows: PublicSession[];
  status: "loading" | "ready" | "error";
  onPick: (project: Project) => void;
  onRequest: (request: Inquiry) => void;
  onSelect: (project: Project, row: PublicSession, registered: boolean) => void;
  onRetry: () => void;
}

const goals = {
  initial: "Devenir chauffeur",
  renew: "Renouveler ma carte",
  bridge: "Ajouter un métier",
  mobility: "Ajouter un secteur Taxi",
  practice: "Préparer la pratique",
};
type Goal = keyof typeof goals;
const options = {
  initial: {
    night: "Après le travail",
    day: "En journée",
    online: "À mon rythme, en ligne",
    advice: "Aucun de ces horaires",
  },
  bridge: { day: "En salle à Montrouge", online: "Sur T3P Campus" },
  practice: {
    rental: "En candidat libre",
    campus: "Avec la formule Campus en ligne",
    initial: "Première carte en salle · " + rates.initiale + " €",
    bridge: "Passerelle en salle · " + rates.passerelle + " €",
  },
  renew: { soon: "Le prochain créneau", later: "Une date ultérieure" },
  mobility: { soon: "Le prochain créneau", later: "Une date ultérieure" },
};
const departments = { "75": "Paris · 75", "92": "Hauts-de-Seine · 92" };
const questions = {
  initial: "Quand pouvez-vous étudier ?",
  bridge: "Où souhaitez-vous préparer la théorie ?",
  renew: "Quelles sont vos disponibilités ?",
  mobility: "Quelles sont vos disponibilités ?",
  practice: "Comment préparez-vous l’examen ?",
};

function Dates({
  candidate,
  rows,
  selectedId,
  status,
  onSelect,
  onRetry,
  onPick,
  onRequest,
}: Props & { candidate: Project }) {
  if (status === "loading") return <p role="status">Recherche du meilleur créneau…</p>;
  const row = status === "ready" && recommend(rows, candidate, selectedId);
  const exam = row && examFor(row);
  const uncertain = !row && rows.some(r => compatible(r, candidate) && upcoming(r, new Date()) && !confirmedTerms(r));
  const price = row && (row.price_override ?? row.formations.price);
  return (
    <>
      {status === "error" ? (
        <>
          <p role="alert">Le calendrier est indisponible.</p>
          <button type="button" className="v52-primary" onClick={onRetry}>
            Réessayer
          </button>
        </>
      ) : row ? (
        <>
          <div className="v52-note">
            <strong>
              {row.id === selectedId ? "Votre choix" : "Prochain créneau"} ·{" "}
              {formatSessionPeriod(row.start_date, row.end_date)}
            </strong>
            <p>
              {row.web_schedule || row.start_time.slice(0, 5) + " – " + row.end_time.slice(0, 5)}
              {price != null && " · " + price + " €"}
            </p>
            {exam ? (
              <p>
                Pour cet écrit, dossier et paiement à valider auprès de la CMA avant le{" "}
                {formatSessionPeriod(exam.cutoff)} à midi.
              </p>
            ) : (
              needsExam(candidate) && <p>Date d’examen à confirmer avec l’école.</p>
            )}
          </div>
          <button type="button" className="v52-primary" onClick={() => onSelect(candidate, row, false)}>
            Choisir ce créneau
          </button>
          <button
            type="button"
            className="v52-link"
            onClick={() =>
              onRequest({
                type: "callback",
                selection: { project: candidate, row, registered: false },
              })
            }
          >
            Être rappelé pour ce créneau
          </button>
        </>
      ) : uncertain ? (
        <p>Les conditions de la session restent à vérifier.{" "}
          <a className="v52-link" href={withCampaign("/contact#joindre", window.location.search)}>Contacter l’école</a>
        </p>
      ) : (
        <p>
          Aucune session ouverte pour ce choix. Demandez les prochaines dates
          {needsExam(candidate)
            ? " ou consultez les dates réservées aux candidats déjà inscrits à l’écrit"
            : ""}
          .
        </p>
      )}
      {!row && (
        <button
          type="button"
          className="v52-primary"
          onClick={() =>
            onRequest({
              type: "alert",
              project: candidate,
              month: "",
            })
          }
        >
          Recevoir les dates
        </button>
      )}
      <button type="button" className="v52-link" onClick={() => onPick(candidate)}>
        Voir toutes les dates
      </button>
    </>
  );
}

function Result({ goal, who, choice, ...props }: Props & { goal: Goal; who: string; choice: string }) {
  const { project, onRequest, onPick } = props;
  const job = goal === "mobility" ? "taxi" : (who as Job);
  const context = (kind: Project["kind"]): Project =>
    project?.job === job && project.kind === kind ? { job, kind, sector: project.sector } : { job, kind };
  if (goal === "practice") {
    if (choice === "campus")
      return (
        <>
          <p>
            Pour le premier passage en {jobs[job]}, la conduite et le véhicule sont sur devis. Quelle formule
            avez-vous choisie ?
          </p>
          <div className="v52-options">
            {(["initial", "bridge"] as const).map((kind) => (
              <button
                type="button"
                key={kind}
                onClick={() => onRequest({ type: "quote", project: { ...context(kind), format: "online" } })}
              >
                {kind === "initial" ? "Première carte" : "Passerelle"} · Être rappelé
              </button>
            ))}
          </div>
        </>
      );
    if (choice === "rental")
      return (
        <>
          <p>
            Préparez la date, l’heure et le centre indiqués sur votre convocation pour la location {jobs[job]}.{" "}
            <a className="v52-link" href={withCampaign("/services/location-vehicule-examen/" + job, window.location.search)}>
              Voir les prestations · {rates.locationExamen[job]} €
            </a>
          </p>
          <button type="button" className="v52-primary" onClick={() => onPick({ kind: "rental", job })}>
            Louer un véhicule
          </button>
        </>
      );
    const kind = choice === "bridge" ? "bridge" : "initial";
    const format =
      project?.kind === kind && project.job === job && project.format === "night" ? "night" : "day";
    return (
      <>
        <p>
          Votre {kind === "bridge" ? "passerelle" : "première carte"} {jobs[job]} en salle comprend le
          véhicule à l’examen. Vérifiez le rendez-vous avec l’école.
        </p>
        <button
          type="button"
          className="v52-primary"
          onClick={() => onRequest({ type: "callback", project: { ...context(kind), format } })}
        >
          Être rappelé
        </button>
      </>
    );
  }
  const candidate = context(goal);
  if (goal === "mobility") candidate.sector = who as "75" | "92";
  if (choice === "advice")
    return (
      <>
        <p>L’équipe vous aidera à trouver un rythme adapté pour votre première carte {jobs[job]}.</p>
        <button
          type="button"
          className="v52-primary"
          onClick={() => onRequest({ type: "advice", project: candidate })}
        >
          Demander conseil
        </button>
      </>
    );
  if (choice === "day" || choice === "night" || choice === "online") candidate.format = choice;
  return (
    <>
      <strong>
        {goals[goal]} · {goal === "mobility" ? departments[candidate.sector!] : jobs[job]}
      </strong>
      {goal === "bridge" && (
        <p>La passerelle dépend de votre admissibilité. L’école vérifiera votre dossier.</p>
      )}
      {choice === "online" ? (
        <>
          <p>
            Formation en ligne à{" "}
            {goal === "bridge" ? campus.prixPasserelleEnLigne : campus.prixFormationEnLigne} €. Premier examen
            inclus, conduite et véhicule sur devis.
          </p>
          <button type="button" className="v52-primary" onClick={() => onPick(candidate)}>
            Voir la formule en ligne
          </button>
          <button
            type="button"
            className="v52-link"
            onClick={() => onRequest({ type: "quote", project: candidate })}
          >
            Chiffrer la pratique
          </button>
        </>
      ) : choice === "later" ? (
        <button
          type="button"
          className="v52-primary"
          onClick={() => onRequest({ type: "alert", project: candidate, month: "" })}
        >
          Recevoir les dates
        </button>
      ) : (
        <Dates {...props} candidate={candidate} />
      )}
      {needsExam(candidate) && (
        <small>
          Après un échec, retour en cours pour la théorie ou véhicule au deuxième passage pratique. Les
          nouveaux frais CMA restent à votre charge.
        </small>
      )}
    </>
  );
}

export default function Guide(props: Props) {
  // Le guide ne change le projet retenu qu’après une action explicite sur le résultat.
  const [path, setPath] = useState<string[]>([]);
  const goal = path[0] as Goal | undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, [path]);
  const sectors = goal === "mobility";
  const question = !goal
    ? "Que souhaitez-vous faire ?"
    : path.length === 1
      ? sectors
        ? "Dans quel secteur ?"
        : goal === "renew"
          ? "Quelle carte renouvelez-vous ?"
          : "Quel métier visez-vous ?"
      : path.length === 2
        ? questions[goal]
        : "Votre recommandation";
  const choices = !goal ? goals : path.length === 1 ? (sectors ? departments : jobs) : options[goal];
  return (
    <div className="v52-stack">
      <h3 ref={heading} tabIndex={-1}>
        {path.length < 3 && <small>{path.length + 1} sur 3 · </small>}
        {question}
      </h3>
      {goal && path.length === 3 ? (
        <Result {...props} goal={goal} who={path[1]} choice={path[2]} />
      ) : (
        <div className="v52-options">
          {Object.entries(choices).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setPath([...path, id])}>
              {label}
            </button>
          ))}
        </div>
      )}
      {path.length ? (
        <button className="v52-link" type="button" onClick={() => setPath(path.slice(0, -1))}>
          Retour
        </button>
      ) : (
        <button className="v52-link" type="button" onClick={() => props.onRequest({ type: "advice" })}>
          Parler à un conseiller
        </button>
      )}
      {path.length > 1 && (
        <button className="v52-link" type="button" onClick={() => setPath([])}>
          Recommencer
        </button>
      )}
    </div>
  );
}
