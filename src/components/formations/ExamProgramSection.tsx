import type { ReactNode } from "react";
import type { Job } from "@/components/preview52/types";
import programmes from "@/data/programmesInitiaux.json";
import "./InitialProgram.css";

interface ExamProgramSectionProps {
  profession: Job;
  compact: boolean;
}

export function ProgramDetail({ title, code, compact, children }: {
  title: string;
  code?: string;
  compact: boolean;
  children: ReactNode;
}) {
  const heading = <h3>{code && <span className="vr-count" aria-hidden>{code}</span>}{title}</h3>;
  if (!compact) return <div className="ip-item">{heading}{children}</div>;
  return <details className="ip-item ip-details">
    <summary>{heading}</summary>
    {children}
  </details>;
}

const common = [
  { code: "A", subject: "Réglementation T3P, prévention des discriminations et des violences sexuelles et sexistes", format: "10 QCM + 5 QRC", minutes: 45, weight: 3 },
  { code: "B", subject: "Gestion", format: "16 QCM + 2 QRC", minutes: 45, weight: 2 },
  { code: "C", subject: "Sécurité routière", format: "20 QCM", minutes: 30, weight: 3 },
  { code: "D", subject: "Français", format: "7 QCM + 3 QRC", minutes: 30, weight: 2 },
  { code: "E", subject: "Anglais de niveau A2", format: "20 QCM", minutes: 30, weight: 1 },
];

// Les intitulés de l’examen restent distincts des exemples proposés par l’école.
const short = { format: "6 QCM + 2 QRC", minutes: 20, weight: 3 };
const long = { format: "12 QCM + 4 QRC", minutes: 30, weight: 3 };
const specific = {
  taxi: [
    { ...short, code: "F(T)", subject: "Connaissance du territoire et réglementation locale" },
    { ...long, code: "G(T)", subject: "Réglementation nationale du taxi et gestion propre à cette activité" },
  ],
  vtc: [
    { ...long, code: "F(V)", subject: "Développement commercial et gestion propre à l’activité VTC" },
    { ...short, code: "G(V)", subject: "Réglementation nationale de l’activité VTC" },
  ],
  vmdtr: [
    { ...long, code: "F(M)", subject: "Sécurité routière à moto et réglementation de l’activité VMDTR" },
    { ...short, code: "G(M)", subject: "Prise en charge du passager et développement commercial" },
  ],
};

function WrittenExams({ items }: { items: typeof common }) {
  return (
    <dl className="ip-written">
      {items.map(item => (
        <div key={item.code}>
          <dt><strong>{item.code}</strong> {item.subject}</dt>
          <dd>{item.format} · {item.minutes} min · Coef. {item.weight}</dd>
        </div>
      ))}
    </dl>
  );
}

const situations = {
  taxi: "Vous réalisez une course en taxi, de la préparation du trajet à la facturation.",
  vtc: "Vous prenez en charge un client pour une course en VTC et établissez la facture.",
  vmdtr: "Vous simulez le transport d’un passager et de ses bagages. Un membre du jury s’installe derrière vous et joue le rôle du client.",
};

export default function ExamProgramSection({ profession, compact }: ExamProgramSectionProps) {
  const course = programmes[profession];
  const label = profession === "taxi" ? "Taxi" : profession.toUpperCase();
  const taxi = profession === "taxi";
  return (
    <section className="ip-exam" aria-labelledby="titre-examen">
      <p className="vr-eyebrow">Examen de la CMA</p>
      <h2 id="titre-examen">Composition de l'examen T3P</h2>
      <p>Les 7 épreuves écrites associent questions à choix multiples (QCM) et questions à réponses courtes (QRC). Une fois admissible, vous passez l’épreuve pratique.</p>
      <div className="ip-columns">
        <div>
          <h3>Conditions d'admissibilité aux épreuves écrites</h3>
          <p>Il vous faut au moins <strong>10/20 de moyenne</strong> après application des coefficients, avec au moins 4/20 en anglais et 6/20 dans chacune des six autres matières.</p>
          <ProgramDetail title="Tronc commun — 5 épreuves" compact={compact}>
            <WrittenExams items={common} />
          </ProgramDetail>
          <ProgramDetail title={"Épreuves spécifiques " + label} compact={compact}>
            <WrittenExams items={specific[profession]} />
          </ProgramDetail>
          <a className="ip-source" href={course.source}>Consulter les épreuves écrites {label} sur Légifrance</a>
        </div>
        <div>
          <h3>Conditions d'admission à l'épreuve pratique</h3>
          <p>Vous devez obtenir au moins <strong>12/20</strong>. Vous pouvez vous présenter trois fois au maximum dans l’année qui suit la publication des résultats de l’écrit.</p>
          <ProgramDetail title={"Épreuve pratique d’admission — " + label} compact={compact}>
            <p>{situations[profession]} Vous conduisez en circulation pendant <strong>au moins 20 minutes</strong>.</p>
            <dl className="ip-points">
              <div><dt>Préparation et réalisation du parcours</dt><dd>{taxi ? 2 : 3} points</dd></div>
              <div><dt>Sécurité, souplesse de conduite et respect du code de la route</dt><dd>10 points</dd></div>
              <div><dt>Prise en charge, relation client et informations touristiques</dt><dd>5 points</dd></div>
              <div><dt>Facturation{taxi && " et utilisation des équipements spéciaux"}</dt><dd>{taxi ? 3 : 2} points</dd></div>
            </dl>
            {profession !== "vmdtr" && <p>Si l’examinateur intervient sur le volant ou les doubles commandes, l’épreuve s’arrête et vous devez la repasser.</p>}
          </ProgramDetail>
          <a className="ip-source" href={course.pratique}>Épreuve pratique {label} sur Légifrance</a>
        </div>
      </div>
    </section>
  );
}
