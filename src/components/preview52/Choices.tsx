import { withCampaign } from "@/components/formations/courseLinks";
import { useState } from "react";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { jobs, type Project, type Job, type Inquiry } from "./types";

export type Topic = "comparison" | "retry" | "quote" | "online" | "renew" | "rental" | "mobility" | "bridge";
type Props = {
  topic: Topic;
  /** Métier déjà choisi par le visiteur. Sans choix, aucun métier n’est présélectionné. */
  preferred?: Job;
  current?: Project;
  compare: (p: Project) => void;
  pick: (p: Project) => void;
  request: (r: Inquiry) => void;
  browse: (p: Project) => void;
  close: () => void;
};

export default function Choices({ topic, preferred, current, compare, pick, request, browse, close }: Props) {
  const [job, setJob] = useState<Job | undefined>(preferred);
  const [exam, setExam] = useState<"theory" | "practice">();
  const [kind, setKind] = useState<"initial" | "bridge">(
    current?.kind === "bridge" && current.job === job && topic !== "online" ? "bridge" : "initial",
  );
  const [format, setFormat] = useState<"day" | "online">("day");
  const mobility = topic === "mobility";
  const specific = topic === "renew" || topic === "rental" || topic === "bridge";
  const retry = topic === "retry";
  const change = () => {
    if (!job) return;
    const project: Project = { job, kind, format: retry ? format : "online" };
    switch (topic) {
      case "comparison":
        return compare(project);
      case "retry":
        if (exam) request({ type: "retry", project, exam });
        return;
      case "quote":
        return request({ type: "quote", project });
      case "online":
        return pick(project);
      case "bridge":
        return browse({ job, kind: "bridge" });
      case "renew":
        return pick({ job, kind: "renew" });
      case "rental":
        return pick({ job, kind: "rental" });
    }
  };
  return (
    <div className="v52-stack">
      {retry && (
        <>
          <p>
            Pour les élèves de l’école en première carte ou passerelle, en salle et en ligne.{" "}
            <strong>Les nouveaux frais CMA restent à votre charge.</strong>
          </p>
          <fieldset>
            <legend>Quelle épreuve devez-vous repasser ?</legend>
            <div className="v52-options">
              <button aria-pressed={exam === "theory"} onClick={() => setExam("theory")}>
                Théorie · Retour en cours
              </button>
              <button aria-pressed={exam === "practice"} onClick={() => setExam("practice")}>
                Pratique · Véhicule fourni au deuxième passage
              </button>
            </div>
          </fieldset>
        </>
      )}
      {mobility ? (
        <>
          <p>
            Vous avez déjà la carte Taxi. Choisissez votre zone d’exercice · {rates.mobiliteGeographique}{" "}
            €.
          </p>
          <div className="v52-options">
            {(["75", "92"] as const).map((sector) => (
              <button
                key={sector}
                aria-pressed={current?.kind === "mobility" && sector === current.sector}
                onClick={() => pick({ job: "taxi", kind: "mobility", sector })}
              >
                {sector === "75" ? "Paris · 75 · Taxis parisiens" : "Hauts-de-Seine · 92 · Taxis communaux"}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <fieldset>
            <legend>
              {topic === "bridge" ? "Quel métier souhaitez-vous ajouter ?" : topic === "renew" ? "Quelle carte souhaitez-vous renouveler ?" : job ? "Confirmez votre métier" : "Choisissez votre métier"}
            </legend>
            <div className="v52-options">
              {(Object.keys(jobs) as Job[]).map((j) => (
                <button key={j} onClick={() => setJob(j)} aria-pressed={j === job}>
                  {jobs[j]}
                </button>
              ))}
            </div>
          </fieldset>
          {!specific && topic !== "online" && (
            <fieldset>
              <legend>
                {retry ? "Votre formation avec examen" : "Quel projet souhaitez-vous comparer ?"}
              </legend>
              <div className="v52-options">
                <button aria-pressed={kind === "initial"} onClick={() => setKind("initial")}>
                  Première carte
                </button>
                <button aria-pressed={kind === "bridge"} onClick={() => setKind("bridge")}>
                  Passerelle
                </button>
              </div>
            </fieldset>
          )}
          {retry && (
            <fieldset>
              <legend>Où avez-vous suivi cette formation ?</legend>
              <div className="v52-options">
                <button aria-pressed={format === "day"} onClick={() => setFormat("day")}>
                  En salle
                </button>
                <button aria-pressed={format === "online"} onClick={() => setFormat("online")}>
                  En ligne
                </button>
              </div>
            </fieldset>
          )}
          {topic === "online" && (
            <p>
              Première carte en ligne à {campus.prixFormationEnLigne} €. Premier examen inclus, conduite et
              véhicule sur devis.
            </p>
          )}
          {topic === "renew" && job && (
            <p className="v52-note" aria-live="polite">
              Formation continue {jobs[job]} · {rates.dureeContinueHeures} h ·{" "}
              <strong>{job === "taxi" ? rates.continueTaxi : job === "vtc" ? rates.continueVTC : rates.continueVMDTR} €</strong>
            </p>
          )}
          {topic === "rental" && (
            <p>
              La location seule est réservée au candidat libre. Élève en formation avec examen ? Vérifiez
              votre prise en charge avec l’école.{" "}
              {job && <a className="v52-link" href={withCampaign("/services/location-vehicule-examen/" + job, window.location.search)}>
                Voir la location {jobs[job]} · {rates.locationExamen[job]} €
              </a>}
            </p>
          )}
          {(topic === "quote" || topic === "comparison") && (
            <p className="v52-note">
              En ligne · {kind === "bridge" ? campus.prixPasserelleEnLigne : campus.prixFormationEnLigne} € +
              conduite et véhicule sur devis pour le premier passage.
            </p>
          )}
          <button className="v52-primary" disabled={!job || (retry && !exam)} onClick={change}>
            {topic === "comparison"
              ? "Comparer les budgets"
              : retry
                ? "Préparer mon rappel"
                : topic === "renew"
                  ? "Voir les sessions"
                  : topic === "bridge"
                    ? "Comparer les passerelles"
                    : "Continuer"}
            {job && " · " + jobs[job]}
          </button>
          {(retry || topic === "rental") && (
            <button className="v52-link" onClick={() => request({ type: "advice" })}>
              Vérifier ma situation avec l’école
            </button>
          )}
        </>
      )}
      {current && (
        <button className="v52-link" onClick={close}>
          Retour sans changer mon projet
        </button>
      )}
    </div>
  );
}
