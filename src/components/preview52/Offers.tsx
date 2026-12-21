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
import { type PublicSession, publicPrice } from "@/lib/publicSessions";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { recommend } from "./schedule";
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

function practiceTerms(job: Job, online: boolean) {
  const vehicle = job === "vmdtr" ? "moto" : "véhicule";
  return online
    ? `Conduite et ${vehicle} d’examen en supplément, sur devis`
    : `2 h de conduite et ${vehicle} d’examen ${job === "vmdtr" ? "incluses" : "inclus"}`;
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
  rows?: PublicSession[];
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
  rows = [],
  onPick,
  onCompare,
}: Omit<OffersProps, "onBrowse" | "onGuarantee"> & { format: Format }) {
  const [expanded, setExpanded] = useState(false);
  const details = useId();
  const project = { job, kind, format };
  const online = format === "online";
  const { Icon, title, subtitle, time, detail, action } = rhythm(kind, job, format);
  const session = online ? undefined : recommend(rows, project);
  const cost = online ? rates(kind).online : rates(kind).room;
  const compare = online ? "Estimer mon budget" : "Comparer les prix";
  const label = paths[kind] + " " + jobs[job];
  const features = online
    ? ["Fiches et examens blancs", "Suivi pédagogique"]
    : ["Accès à T3P Campus", "Fiches et examens blancs"];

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
        <strong className="v52-offer-price">{euro(cost)}</strong>
      </div>
      <div className="v52-offer-time">
        <strong>
          <Clock aria-hidden="true" />
          {time}
        </strong>
        <small>
          {session ? formatSessionPeriod(session.start_date, session.end_date) : detail}
          {session && (session.price_override ?? session.formations.price) !== cost && " · " + publicPrice(session)}
        </small>
      </div>
      <ul className="v52-offer-terms">
        <li>
          <Check aria-hidden="true" />
          {kind === "bridge" ? "Formation théorique incluse pour les épreuves spécifiques" : "Formation théorique incluse"}
        </li>
        <li>
          <Check aria-hidden="true" />
          Frais du premier examen inclus
        </li>
        <li>
          {online ? <FileText aria-hidden="true" /> : <Check aria-hidden="true" />}
          {practiceTerms(job, online)}
        </li>
      </ul>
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
          {features.map((feature) => (
            <li key={feature}>
              <Check aria-hidden="true" />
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
        <b>Échec à l’examen ? Retour en cours ou véhicule au 2ᵉ passage, hors frais CMA.</b>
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
    title: "Dossier d’examen",
    text: "Nous vérifions avec vous les pièces à fournir à la CMA.",
  },
  {
    Icon: BookOpen,
    title: "Formation théorique",
    text: "Cours en salle et révisions sur T3P Campus avec fiches, quiz corrigés et examens blancs.",
  },
  {
    Icon: CarFront,
    title: "Épreuve pratique",
    text: "2 h de conduite et un véhicule fourni le jour de l’examen.",
  },
];

function GuaranteeText() {
  return (
    <>
      <div className="v531-second">
        <p><strong>Échec à l’écrit ?</strong>Reprenez les cours sans repayer la formation.</p>
        <p><strong>Échec à la conduite ?</strong>Nous fournissons le véhicule pour votre deuxième passage.</p>
      </div>
      <p className="v52-offer-fees">Les nouveaux frais CMA restent à votre charge.</p>
    </>
  );
}

export function Commitments({ onGuarantee, showInitial = true }: { onGuarantee: () => void; showInitial?: boolean }) {
  return (
    <div className="v52-includes">
      {showInitial && <section id="prestations" aria-labelledby="v52-includes-title">
        <div className="v52-includes-header">
          <p className="v52-offer-kicker">Première carte en salle · Jour ou soir</p>
          <h2 id="v52-includes-title">
            Ce qui est inclus <em>à {euro(prices.initiale)}</em>
          </h2>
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
      </section>}
      <section
        className="v52-offer-guarantee"
        id="engagements"
        tabIndex={-1}
        aria-labelledby="v52-guarantee-title"
      >
        <ShieldCheck aria-hidden="true" />
        <div>
          <p className="v52-offer-kicker">Toutes les formations avec examen, même en ligne</p>
          <h2 id="v52-guarantee-title">Un deuxième passage accompagné</h2>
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
  const delta = (room - online) * 100 - (quote ?? 0);
  return (
    <details className="v52-budget-estimate">
      <summary>
        J’ai déjà un devis <ChevronDown size={18} aria-hidden="true" />
      </summary>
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
          <p>Saisissez le montant pour calculer le coût total de la formation en ligne.</p>
        ) : (
          <>
            <p>
              <strong>
                Total en ligne · {euro(online)} + {euro(quote / 100)} = {euro((online * 100 + quote) / 100)}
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
    </details>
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
      <p>Les deux tarifs incluent la formation théorique et les frais du premier examen.</p>
      <div className="v52-budget-rates">
        <p>
          <strong>
            En salle <span>{euro(room)}</span>
          </strong>
          {practiceTerms(job, false)}.
        </p>
        <p>
          <strong>
            En ligne <span>{euro(online)}</span>
          </strong>
          {practiceTerms(job, true)} pour le premier passage. La location pour candidat libre est une offre distincte.
        </p>
      </div>
      {job === "taxi" && <p>En ligne pour Paris. Pour le 92, l’école doit vérifier votre secteur.</p>}
      <button
        className="v52-offer-cta"
        type="button"
        onClick={() => onQuote({ ...project, format: "online" })}
      >
        Demander un devis pour la pratique
      </button>
      <p>Ajoutez le devis de pratique aux {euro(online)} de cours en ligne.
        Au-delà de <strong>{euro(room - online)} de pratique</strong>, la salle revient moins cher.
        Ce seuil de comparaison ne constitue pas un devis.</p>
      <Estimate key={[kind, job, format, project.sector].join("-")} kind={kind} />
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
