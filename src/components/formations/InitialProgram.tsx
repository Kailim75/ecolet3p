import { useSyncExternalStore } from "react";
import type { Job } from "@/components/preview52/types";
import programmes from "@/data/programmesInitiaux.json";
import { eveningHours, eveningProgramme } from "@/data/eveningProgramme";
import ExamProgramSection, { ProgramDetail } from "./ExamProgramSection";
import "./InitialProgram.css";

function subscribe(onChange: () => void) {
  const screen = window.matchMedia("(max-width: 767px)");
  screen.addEventListener("change", onChange);
  return () => screen.removeEventListener("change", onChange);
}

function Modules({ title, items, codes, compact }: {
  title: string;
  items: typeof programmes.common;
  codes: string;
  compact: boolean;
}) {
  return (
    <div>
      <p className="ip-group-label">{title}</p>
      <div role="group" aria-label={title}>
        {items.map(({ title, topics }, i) => (
          <ProgramDetail key={title} compact={compact} title={title} code={codes[i]}>
            <ul className="ip-list">
              {topics.map(topic => <li key={topic}>{topic}</li>)}
            </ul>
          </ProgramDetail>
        ))}
      </div>
    </div>
  );
}

export default function InitialProgram({ job, detailsOnly = false }: { job: Job; detailsOnly?: boolean }) {
  // Le HTML autonome reste utilisable au clavier et sans JavaScript.
  const compact = useSyncExternalStore(subscribe, () => window.innerWidth < 768, () => true);
  const course = programmes[job];
  return (
    <section id={detailsOnly ? "epreuves" : "programme"} tabIndex={-1} className="vr-band ip-program" aria-labelledby={detailsOnly ? "titre-epreuves" : "titre-programme"}>
      <div className="vr-wrap">
        <div className="ip-columns">
          <div>
            <p className="vr-eyebrow">Formule du soir · {eveningHours} h au total</p>
            <h2 id={detailsOnly ? "titre-epreuves" : "titre-programme"}>Programme de la formation</h2>
            <p>Vous préparez les épreuves écrites et la mise en situation professionnelle de l’examen {course.label}.</p>
            <p>La formule du soir comprend {eveningProgramme}. Les cours se déroulent en 10 soirées de 18 h à 21 h 30.</p>
            {job === "vtc" && <p>En journée, vérifiez les horaires et les pauses de la session choisie. Cinq jours de 9 h 30 à 12 h 30 et de 13 h 30 à 16 h 30 représentent 30 h de cours.</p>}
            <h3>Objectifs pédagogiques</h3>
            <p>{course.objectif}</p>
            <p>Vous travaillez sur des cas pratiques et vérifiez vos acquis avec des quiz.</p>
          </div>
          <div>
            <h2>Conditions d'accès</h2>
            <p>Avant de vous inscrire, vérifiez les conditions pour exercer en France.</p>
            <ul className="ip-list">
              <li>{job === "vmdtr" ? "Permis A depuis au moins 3 ans pour exercer à moto."
                : "Permis B depuis au moins 3 ans, ou 2 ans après la conduite accompagnée."}</li>
              <li>Avis médical favorable d’un médecin agréé.</li>
              <li>Aucune <a href={programmes.casier}>condamnation incompatible avec la profession</a> au bulletin n° 2 du casier judiciaire.</li>
              {job === "taxi" && <li>Pour votre première carte Taxi, prévoyez une <a href={programmes.taxi.secours}>attestation de premiers secours</a> de moins de 2 ans.</li>}
            </ul>
            <a className="ip-source" href={course.conditions}>{job === "vmdtr" ? "Vérifier les conditions pour exercer à moto" : "Consulter les conditions sur Service Public"}</a>
          </div>
        </div>
        {!detailsOnly && <div className="ip-columns ip-modules">
          <Modules compact={compact} title="5 modules communs" items={programmes.common} codes="ABCDE" />
          <Modules compact={compact} title={"2 modules spécifiques " + course.label} items={course.modules} codes="FG" />
        </div>}
        <ExamProgramSection profession={job} compact={compact} />
      </div>
    </section>
  );
}
