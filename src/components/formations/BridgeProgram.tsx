import { useSyncExternalStore } from "react";
import type { Job } from "@/components/preview52/types";
import programmes from "@/data/programmesInitiaux.json";
import tarifs from "@/data/tarifs.json";
import { ProgramDetail } from "./ExamProgramSection";
import "./InitialProgram.css";

function subscribe(onChange: () => void) {
  const screen = window.matchMedia("(max-width: 767px)");
  screen.addEventListener("change", onChange);
  return () => screen.removeEventListener("change", onChange);
}

const short = "6 questions à choix multiples et 2 réponses courtes · 20 min";
const long = "12 questions à choix multiples et 4 réponses courtes · 30 min";

// Les intitulés de la CMA distinguent les épreuves des thèmes travaillés à l’école.
const exams = {
  vtc: {
    written: [
      { code: "F(V)", subject: "Développement commercial et gestion de l’activité VTC", format: long },
      { code: "G(V)", subject: "Réglementation nationale de l’activité VTC", format: short },
    ],
    practical: "Vous accueillez un client sur réservation, réalisez le trajet en VTC et établissez la facture.",
  },
  taxi: {
    written: [
      { code: "F(T)", subject: "Connaissance du territoire et réglementation locale", format: short },
      { code: "G(T)", subject: "Réglementation nationale et gestion propre au taxi", format: long },
    ],
    practical: "Vous choisissez l’itinéraire, effectuez la course en taxi et utilisez le taximètre pour facturer le trajet.",
  },
  vmdtr: {
    written: [
      { code: "F(M)", subject: "Sécurité routière à moto et réglementation de l’activité VMDTR", format: long },
      { code: "G(M)", subject: "Prise en charge du passager et développement commercial", format: short },
    ],
    practical: "Vous simulez le transport d’un passager et de ses bagages. Un membre du jury prend place derrière vous et joue le rôle du client.",
  },
};

export default function BridgeProgram({ job, detailsOnly = false }: { job: Job; detailsOnly?: boolean }) {
  const compact = useSyncExternalStore(subscribe, () => window.innerWidth < 768, () => true);
  const course = programmes[job];
  const exam = exams[job];
  const hours = job === "taxi" ? tarifs.dureePasserelleTaxiHeures : tarifs.dureePasserelleHeures;

  return (
    <section id={detailsOnly ? "epreuves" : "programme"} tabIndex={-1} className="vr-band ip-program" aria-labelledby={detailsOnly ? "titre-epreuves" : "titre-programme"}>
      <div className="vr-wrap">
        <div className="ip-columns">
          <div>
            <p className="vr-eyebrow">{hours} h de formation en salle</p>
            <h2 id={detailsOnly ? "titre-epreuves" : "titre-programme"}>Programme de la passerelle</h2>
            <p>Vous préparez les deux écrits spécifiques {course.label} et l’épreuve pratique. Vous conservez le bénéfice du tronc commun déjà validé.</p>
            <h3>Objectifs pédagogiques</h3>
            <p>{course.objectif}</p>
            <h3>Méthodes et évaluation</h3>
            <p>En salle, vous préparez les deux modules et vous vous entraînez à la conduite. Vous révisez sur T3P Campus avec des fiches et des examens blancs. L’école évalue vos acquis par des quiz pendant la formation.</p>
          </div>
          <div>
            <h2>Conditions pour exercer</h2>
            <p>Avant de changer de métier, vérifiez les conditions de délivrance de votre nouvelle carte professionnelle en France.</p>
            <ul className="ip-list">
              <li>{job === "vmdtr" ? "Permis A depuis au moins 3 ans pour exercer à moto."
                : "Permis B depuis au moins 3 ans, ou 2 ans après la conduite accompagnée."}</li>
              <li>Avis médical favorable d’un médecin agréé.</li>
              <li>Aucune <a href={programmes.casier}>condamnation incompatible avec la profession</a> au bulletin n° 2 du casier judiciaire.</li>
              {job === "taxi" && <li>Pour débuter en taxi, prévoyez une <a href={programmes.taxi.secours}>attestation de premiers secours</a> de moins de 2 ans.</li>}
            </ul>
            <a className="ip-source" href={course.conditions}>{job === "vmdtr" ? "Vérifier les conditions pour exercer à moto sur Légifrance" : "Consulter les conditions sur Service Public"}</a>
          </div>
        </div>
        {!detailsOnly && <div className="ip-modules" role="group" aria-labelledby="modules-specifiques">
          <p className="ip-group-label" id="modules-specifiques">2 modules spécifiques {course.label}</p>
          <div className="ip-columns">
            {course.modules.map(({ title, topics }, i) => (
              <ProgramDetail key={title} title={title} code={"FG"[i]} compact={compact}>
                <ul className="ip-list">
                  {topics.map(topic => <li key={topic}>{topic}</li>)}
                </ul>
              </ProgramDetail>
            ))}
          </div>
        </div>}
        <section className="ip-exam" aria-labelledby="titre-examen">
          <p className="vr-eyebrow">Examen de la CMA</p>
          <h2 id="titre-examen">Comment réussir la passerelle ?</h2>
          <div className="ip-columns">
            <div>
              <h3>Les deux épreuves écrites</h3>
              <p>Il vous faut au moins <strong>10/20 de moyenne</strong> sur les deux épreuves et au moins <strong>6/20 à chacune</strong>. Elles ont le même coefficient.</p>
              <ProgramDetail title="Détail des écrits" compact={compact}>
                <dl className="ip-written">
                  {exam.written.map(({ code, subject, format }) => (
                    <div key={code}>
                      <dt><strong>{code}</strong> {subject}</dt>
                      <dd>{format}</dd>
                    </div>
                  ))}
                </dl>
              </ProgramDetail>
              <a className="ip-source" href={course.source}>Épreuves écrites {course.label} sur Légifrance</a>
            </div>
            <div>
              <h3>L’épreuve pratique</h3>
              <p>Vous devez obtenir au moins <strong>12/20</strong>. Vous pouvez vous présenter trois fois au maximum dans l’année qui suit la publication des résultats des écrits de la passerelle.</p>
              <ProgramDetail title="Mise en situation" compact={compact}>
                <p>{exam.practical} Vous conduisez en circulation pendant <strong>au moins 20 minutes</strong>.</p>
              </ProgramDetail>
              <a className="ip-source" href={course.pratique}>Épreuve pratique {course.label} sur Légifrance</a>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
