import { useId, useRef, useState } from "react";
import {
  BookOpen,
  CarFront,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import prices from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { jobs, type Format, type Job, type Project } from "./types";
import "./Offers.css";

const paths = { initial: "Première carte", bridge: "Passerelle" } as const;
type Path = keyof typeof paths;
type Action = (project: Project) => void;

function rates(kind: Path) {
  return kind === "bridge"
    ? { room: prices.passerelle, online: campus.prixPasserelleEnLigne }
    : { room: prices.initiale, online: campus.prixFormationEnLigne };
}

function euro(value: number) {
  return value.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  });
}

function formats(kind: Path): Format[] {
  return kind === "bridge" ? ["day", "online"] : ["day", "night", "online"];
}

function rhythm(kind: Path, job: Job, format: Format) {
  if (format === "online")
    return {
      Icon: Monitor,
      title: "En ligne",
      subtitle: "T3P Campus",
      time: "À votre rythme",
      detail: "Accès jusqu’à l’examen",
      action: "Voir la formule en ligne",
    };
  if (kind === "bridge")
    return {
      Icon: Sun,
      title: "En salle",
      subtitle: "À Montrouge",
      time: (job === "taxi" ? prices.dureePasserelleTaxiHeures : prices.dureePasserelleHeures) + " h",
      detail: "Épreuves spécifiques",
      action: "Voir les dates en salle",
    };
  return format === "night"
    ? {
        Icon: Moon,
        title: "Le soir",
        subtitle: "10 soirées en salle",
        time: "18 h – 21 h 30",
        detail: "Sur deux semaines",
        action: "Voir les dates du soir",
      }
    : {
        Icon: Sun,
        title: "En journée",
        subtitle: "5 jours en salle",
        time: "9 h 30 – 16 h 30",
        detail: "Du lundi au vendredi",
        action: "Voir les dates de jour",
      };
}

interface OffersProps {
  job: Job;
  kind: Path;
  active?: Format;
  onBrowse: (job: Job, kind: Path) => void;
  onPick: Action;
  onCompare: Action;
  onGuarantee: () => void;
}

function OfferCard({
  job,
  kind,
  active,
  format,
  onPick,
  onCompare,
}: Omit<OffersProps, "onBrowse" | "onGuarantee"> & { format: Format }) {
  const [expanded, setExpanded] = useState(false);
  const details = useId();
  const project = { job, kind, format };
  const online = format === "online";
  const { Icon, title, subtitle, time, detail, action } = rhythm(kind, job, format);
  const cost = online ? rates(kind).online : rates(kind).room;
  const compare = online ? "Estimer mon budget" : "Comparer les prix";
  const label = paths[kind] + " " + jobs[job];
  const features = online
    ? ["Fiches et examens blancs", "Suivi pédagogique", "Conduite et véhicule sur devis"]
    : [
        "Accès à T3P Campus",
        "2 h de conduite incluses",
        job === "vmdtr" ? "Moto fournie à l’examen" : "Véhicule fourni à l’examen",
      ];

  return (
    <article className="v52-offer" data-format={format} data-active={active === format}>
      <div className="v52-offer-title">
        <span>
          <Icon aria-hidden="true" />
        </span>
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
      </div>
      <div className="v52-offer-time">
        <strong>
          <Clock aria-hidden="true" />
          {time}
        </strong>
        <small>{detail}</small>
      </div>
      <div className="v52-offer-price">
        <strong>{euro(cost)}</strong>
        <div>
          <b>Premier examen inclus</b>
          <small>{online ? "Pratique en supplément" : "Conduite et véhicule inclus"}</small>
        </div>
      </div>
      <button
        type="button"
        className="v52-offer-more"
        aria-expanded={expanded}
        aria-controls={details}
        aria-label={`Prestations et conditions · ${label} · ${title}`}
        onClick={() => setExpanded(!expanded)}
      >
        Prestations et conditions <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div className="v52-offer-details" id={details}>
        <ul>
          {features.map((feature, i) => (
            <li key={feature}>
              {online && i === 2 ? <FileText aria-hidden="true" /> : <Check aria-hidden="true" />}
              {feature}
            </li>
          ))}
        </ul>
        <p>4 × {euro(cost / 4)} avec Alma, sous réserve d’éligibilité.</p>
      </div>
      <div className="v52-offer-actions">
        <button
          type="button"
          className="v52-offer-cta"
          aria-label={`${action} · ${label}`}
          onClick={() => onPick(project)}
        >
          {action}
        </button>
        <button
          type="button"
          className="v52-offer-link"
          aria-label={`${compare} · ${label} · ${title}`}
          onClick={() => onCompare(project)}
        >
          {compare}
        </button>
      </div>
    </article>
  );
}

export function Offers(props: OffersProps) {
  const { job, kind, onBrowse } = props;
  return (
    <section className="v52-offers" id="formules" aria-labelledby="v52-offers-title">
      <div className="v52-offers-header">
        <div>
          <p className="v52-offer-kicker">Nos formules</p>
          <h2 id="v52-offers-title" aria-live="polite">
            {kind === "initial" ? "Votre première carte" : "Votre passerelle vers"} <em>{jobs[job]}</em>
          </h2>
        </div>
        <div className="v52-offer-filters">
          <div role="group" aria-label="Objectif de formation">
            {(Object.keys(paths) as Path[]).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => onBrowse(job, k)}>
                {paths[k]}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Métier à comparer">
            {(Object.keys(jobs) as Job[]).map((j) => (
              <button key={j} type="button" aria-pressed={job === j} onClick={() => onBrowse(j, kind)}>
                {jobs[j]}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="v52-offer-grid">
        {formats(kind).map((format) => (
          <OfferCard key={job + kind + format} {...props} format={format} />
        ))}
      </div>
      {job === "taxi" && (
        <p className="v52-offer-sector">
          Taxi en ligne pour Paris. Pour les Hauts-de-Seine, l’école vérifie votre secteur avant
          l’inscription.
        </p>
      )}
      <div className="v52-offer-note">
        <ShieldCheck aria-hidden="true" />
        <p>
          <b>En cas d’échec</b> · Retour en cours après un échec en théorie ou véhicule fourni au deuxième
          passage après un échec en pratique. Nouveaux frais CMA à votre charge.
        </p>
        <a className="v52-offer-link" href="#engagements">
          Voir les conditions
        </a>
      </div>
    </section>
  );
}

const inclusions = [
  {
    Icon: FileText,
    title: "Votre dossier et l’examen",
    text: "Nous vérifions vos pièces avec vous. Les frais du premier passage à l’examen sont compris.",
  },
  {
    Icon: BookOpen,
    title: "Vos révisions sur Campus",
    text: "Entre deux cours, reprenez vos erreurs avec les fiches, les quiz corrigés et les examens blancs.",
  },
  {
    Icon: CarFront,
    title: "La conduite et le véhicule",
    text: "Vous préparez la pratique avec 2 h de conduite. L’école fournit le véhicule le jour de l’épreuve.",
  },
];

function GuaranteeText() {
  return (
    <>
      <p>
        Pour toute première carte ou passerelle, <strong>retour en cours inclus</strong> si vous échouez à la
        théorie, ou <strong>véhicule fourni au deuxième passage</strong> si vous échouez à la pratique.
      </p>
      <p className="v52-offer-fees">Les nouveaux frais d’examen de la CMA restent à votre charge.</p>
    </>
  );
}

export function Commitments({ onGuarantee }: { onGuarantee: () => void }) {
  return (
    <div className="v52-includes">
      <section id="prestations" aria-labelledby="v52-includes-title">
        <div className="v52-includes-header">
          <div>
            <p className="v52-offer-kicker">Formation initiale en salle</p>
            <h2 id="v52-includes-title">
              Ce qui est inclus <em>à {euro(prices.initiale)}</em>
            </h2>
          </div>
          <p>En journée ou le soir, vous bénéficiez du même accompagnement à Montrouge.</p>
        </div>
        <div className="v52-offer-grid">
          {inclusions.map(({ title, text, Icon }, index) => (
            <article key={title}>
              <div aria-hidden="true">
                <b>0{index + 1}</b>
                <Icon />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section
        className="v52-offer-guarantee"
        id="engagements"
        tabIndex={-1}
        aria-labelledby="v52-guarantee-title"
      >
        <ShieldCheck aria-hidden="true" />
        <div>
          <p className="v52-offer-kicker">Notre engagement en cas d’échec</p>
          <h2 id="v52-guarantee-title">Une deuxième chance, en salle comme en ligne</h2>
          <GuaranteeText />
        </div>
        <button
          type="button"
          className="v52-offer-cta"
          onClick={onGuarantee}
          aria-label="Être rappelé après un échec à l’examen"
        >
          Être rappelé
        </button>
      </section>
    </div>
  );
}

interface BudgetProps {
  project: Project;
  onPick: Action;
  onQuote: Action;
}

// An empty field is distinct from an invalid quote. Keep arithmetic in cents.
function quoteCents(value: string) {
  if (!value.trim()) return null;
  const match = /^(\d{1,5})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) return NaN;
  const cents = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return cents > 0 ? cents : NaN;
}

function Estimate({ kind }: { kind: Path }) {
  const [input, setInput] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const id = useId();
  const { room, online } = rates(kind);
  const quote = quoteCents(input);
  const invalid = Number.isNaN(quote);
  const gap = room - online;
  const delta = gap * 100 - (quote ?? 0);
  return (
    <div className="v52-budget-estimate">
      <label htmlFor={id}>Votre devis de conduite et de véhicule en €</label>
      <div>
        <input
          ref={ref}
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="Montant du devis"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={id + "-result"}
        />
        <button
          type="button"
          className="v52-offer-link"
          onClick={() => {
            setInput("");
            ref.current?.focus();
          }}
        >
          Effacer
        </button>
      </div>
      <div id={id + "-result"} role="status" aria-atomic="true">
        {invalid ? (
          <p>Indiquez un montant positif avec deux décimales au maximum, sans le signe €.</p>
        ) : quote === null ? (
          <p>
            <strong>{euro(online)} + pratique sur devis</strong>
          </p>
        ) : (
          <>
            <p>
              <strong>
                {euro(online)} + {euro(quote / 100)} = {euro((online * 100 + quote) / 100)}
              </strong>
            </p>
            <p>
              {delta === 0
                ? "Même prix pour les deux formules."
                : `La formule ${delta > 0 ? "en ligne" : "en salle"} coûte ${euro(Math.abs(delta) / 100)} de moins, à prestations comparables.`}
            </p>
          </>
        )}
      </div>
      {quote === null && (
        <p>
          Avec un devis de {euro(gap)}, les deux formules reviennent à {euro(room)}, à prestations
          comparables.
        </p>
      )}
    </div>
  );
}

export function Budget({ project, onPick, onQuote }: BudgetProps) {
  const { job, kind, format } = project;
  if (kind !== "bridge" && kind !== "initial") return null;
  const { online, room } = rates(kind);
  return (
    <div className="v52-budget">
      <p className="v52-offer-kicker">
        {paths[kind]} · {jobs[job]}
      </p>
      <p>
        <strong>En salle · {euro(room)}</strong>
        <br />
        Premier examen, 2 h de conduite et véhicule inclus.
      </p>
      <p>
        <strong>En ligne · {euro(online)}</strong>
        <br />
        Premier examen inclus. Conduite et véhicule en supplément, sur devis pour le premier passage.
      </p>
      {job === "taxi" && <p>En ligne pour Paris. Pour le 92, l’école doit vérifier votre secteur.</p>}
      <Estimate key={[kind, job, format, project.sector].join("-")} kind={kind} />
      <button
        className="v52-offer-cta"
        type="button"
        onClick={() => onQuote({ ...project, format: "online" })}
      >
        Demander un devis pour la pratique
      </button>
      <div className="v52-budget-choices">
        {formats(kind).map((f) => (
          <button type="button" key={f} onClick={() => onPick({ ...project, format: f })}>
            {f === format ? "Garder" : "Choisir"} · {rhythm(kind, job, f).title} ·{" "}
            {euro(f === "online" ? online : room)}
          </button>
        ))}
      </div>
      <div className="v52-budget-note">
        <p>
          <b>En cas d’échec, en salle comme en ligne</b>
        </p>
        <GuaranteeText />
      </div>
    </div>
  );
}
