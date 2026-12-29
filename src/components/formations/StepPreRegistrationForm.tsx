import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import rates from "@/data/tarifs.json";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import {
  fetchPublicSessions,
  publicHours,
  publicLocation,
  publicPrice,
  publicTitle,
  spotsLeft,
  type PublicSession,
} from "@/lib/publicSessions";
import { compatible, confirmedTerms, sessionProject } from "@/components/preview52/schedule";
import { jobs, type Inquiry, type Job, type Project } from "@/components/preview52/types";
import InquiryForm, {
  inquiryTitles,
  leadMode,
  trackInquiryOpen,
  trackProjectChoice,
  type InquiryDraft,
} from "@/components/preview52/InquiryForm";
import { courseLabel, urlChoice, withCampaign } from "./courseLinks";
import "@/components/preview52/Storefront.css";
import { available, catalogueOffer, courseAvailability, offerForJob, orderSessions, requiresCma, suggestDates, type CatalogueOffer } from "./catalogueOffer";

type Objective = "initial" | "renew" | "bridge" | "mobility";
const objectives: Record<Objective, [string, string]> = {
  initial: ["Première carte", "Devenir chauffeur"],
  renew: ["Renouvellement", "Formation continue de " + rates.dureeContinueHeures + " h"],
  bridge: ["Passerelle", "Ajouter un métier"],
  mobility: ["Mobilité Taxi", "Ajouter un département"],
};
const mobilityOffer: CatalogueOffer = { category: "mobilite-taxi", project: { kind: "mobility", job: "taxi" } };

// Le métier ou l’objectif présent dans l’adresse complète celui de la page.
// Une session déjà choisie ou une prestation seule garde son propre contexte.
function initialOffer(props: Props): { offer: CatalogueOffer; changed: boolean } {
  const offer = catalogueOffer(props);
  const preference = props.courseProject;
  if (preference && offer.project?.kind === preference.kind && offer.project.job === preference.job) {
    return { offer: { ...offer, project: preference }, changed: false };
  }
  if (props.explicitOffer || (offer.project?.kind === "mobility" && offer.project.sector) || (props.initialAlert && props.category && /^(passerelle-)?(vtc|taxi|vmdtr)$/.test(props.category)) || props.service || props.initialSession || props.initialSessionId || typeof window === "undefined")
    return { offer, changed: false };
  const { kind, job } = urlChoice(window.location.search);
  if (offer.choose && job) return { offer: offerForJob(offer.choose, job), changed: false };
  const current = offer.project;
  if (current && kind && kind !== current.kind && current.kind !== "rental" && kind !== "rental") {
    if (kind === "mobility") return current.job === "taxi" ? { offer: mobilityOffer, changed: true } : { offer, changed: false };
    return { offer: offerForJob(kind, job ?? current.job), changed: true };
  }
  return { offer, changed: false };
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultFormation?: string;
  continueMode?: boolean;
  category?: string;
  formationTitle?: string;
  initialSessionId?: string;
  initialAlert?: boolean;
  initialSession?: PublicSession;
  courseProject?: Project;
  formationSummary?: string;
  /** Un choix fait dans le catalogue prime sur l’ancienne campagne de l’URL. */
  explicitOffer?: boolean;
  offerId?: string;
  premium?: boolean;
  service?: { type: "quote" | "rental"; job: Job; kind?: "initial" | "bridge" };
}

export default function StepPreRegistrationForm(props: Props) {
  // Démontage à la fermeture, y compris au clavier ou par clic hors de la fenêtre.
  return props.isOpen ? (
    <Registration
      key={[
        props.service?.type,
        props.service?.job,
        props.service?.kind,
        props.offerId,
        props.premium,
        props.category,
        props.formationTitle,
        props.defaultFormation,
        props.initialSessionId,
        props.courseProject?.format,
        props.courseProject?.sector,
        props.explicitOffer,
      ].join(":")}
      {...props}
    />
  ) : null;
}

function inquiryFor(row: PublicSession, registered: boolean, premium: boolean, choice?: Project): Inquiry {
  const base = sessionProject(row);
  const project = base && {
    ...base,
    ...(premium && base.kind === "initial" && { premium }),
    ...(base.job === "taxi" && base.kind === choice?.kind && base.kind !== "mobility" && choice.sector && { sector: choice.sector }),
  };
  return project
    ? { type: "place", selection: { project, row, registered } }
    : { type: "catalogue", row, title: publicTitle(row) };
}

function Registration(props: Props) {
  const { onClose, formationSummary, initialSession, initialSessionId } = props;
  const title = props.formationTitle || props.defaultFormation || "Votre formation";
  const [{ offer, changed }, setChoice] = useState(() => initialOffer(props));
  const { category, project, choose } = offer;
  // Choix de l’objectif à la demande du visiteur, jamais par défaut.
  const [objective, setObjective] = useState(false);
  const [lastJob, setLastJob] = useState<Job | undefined>(project?.job);
  const premium = !changed && props.premium === true && project?.kind === "initial";
  const summary = changed ? undefined : formationSummary;
  function setOffer(next: CatalogueOffer) {
    setChoice({ offer: next, changed: true });
    if (next.project) {
      setLastJob(next.project.job);
      trackProjectChoice(next.project);
    }
  }
  const [focusId, setFocusId] = useState(initialSession ? undefined : initialSessionId);
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [sessions, setSessions] = useState<PublicSession[]>([]);
  const [uncertain, setUncertain] = useState(false);
  const selected = initialSession && (!project || compatible(initialSession, project)) &&
    (!category || initialSession.formations.category === category) ? initialSession : undefined;
  const [gate, setGate] = useState<PublicSession | null>(() =>
    selected && requiresCma(selected) ? selected : null,
  );
  function datesInquiry(): Inquiry {
    return project
      ? { type: "alert", project: premium ? { ...project, premium } : project, month: "" }
      : { type: "catalogue", title, summary };
  }
  const [request, ask] = useState<Inquiry | null>(() => {
    // Les prestations seules ne nécessitent ni session de cours ni dossier CMA.
    if (props.service) {
      const { type, job } = props.service;
      return type === "rental"
        ? { type, project: { job, kind: "rental" } }
        : { type, project: { job, kind: props.service.kind ?? "initial", format: "online", sector: project?.sector } };
    }
    if (selected && !gate && available(selected)) return inquiryFor(selected, false, premium, project);
    if (props.initialAlert && project && !initialSession && !initialSessionId) return datesInquiry();
    if (!category && !choose) return { type: "catalogue", title, summary };
    return null;
  });
  const draft = useRef<InquiryDraft | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const onDates = !request && !gate && !choose && !objective;
  const mode = leadMode();

  useEffect(() => {
    if (request) trackInquiryOpen(request);
    heading.current?.focus();
  }, [request, gate, choose, objective]);

  useEffect(() => {
    if (!onDates || !category) return;
    let active = true;
    setStatus("loading");
    fetchPublicSessions({ category })
      .then((rows) => {
        if (!active) return;
        const intended = orderSessions(rows, new Date(), offer);
        const matching = intended.filter(confirmedTerms);
        setUncertain(matching.length !== intended.length);
        setSessions(matching);
        setStatus("ready");
        const row = focusId && matching.find((item) => item.id === focusId);
        if (row && available(row)) {
          if (requiresCma(row)) setGate(row);
          else ask(inquiryFor(row, false, premium, project));
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [onDates, category, revision, offer, focusId, premium, project]);

  function dates() {
    setStatus("loading");
    setFocusId(undefined);
    setGate(null);
    ask(null);
  }

  function changeCourse() {
    dates();
    setObjective(true);
  }

  function select(row: PublicSession) {
    if (!available(row)) {
      dates();
      setRevision((n) => n + 1);
      return;
    }
    if (requiresCma(row)) setGate(row);
    else ask(inquiryFor(row, false, premium, project));
  }

  const prioritizeDates = status === "ready" && project &&
    suggestDates(courseAvailability(sessions, project, new Date()));
  const datesButton = (
    <button className={prioritizeDates ? "v52-primary" : "v52-link"} onClick={() => ask(datesInquiry())}>
      {project ? "Recevoir les prochaines dates" : "Demander un rappel sans choisir de date"}
    </button>
  );
  const displayTitle = courseLabel(title);
  const categoryTitle = project ? jobs[project.job] : undefined;
  const canChange = !!project && project.kind !== "rental" && !props.service;
  const chosen = project && project.kind !== "rental"
    ? project.kind === "mobility" ? objectives.mobility[0] : objectives[project.kind][0] + " · " + jobs[project.job]
    : undefined;
  const prompt =
    choose === "bridge"
      ? "Quel métier souhaitez-vous exercer ?"
      : choose === "renew"
        ? "Quelle carte souhaitez-vous renouveler ?"
        : "Choisissez votre métier";
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="v52-overlay" />
        <Dialog.Content className="v52-dialog">
          <header>
            <Dialog.Description>
              {mode === "simulate"
                ? (project?.kind === "renew" || request?.type === "rental" ? "Essai privé · Aucun envoi" : "Aperçu privé · Sans envoi")
                : mode === "test"
                  ? "Essai · Coordonnées fictives uniquement"
                  : "École T3P · Montrouge"}
            </Dialog.Description>
            <Dialog.Close aria-label="Fermer la fenêtre">
              <X />
            </Dialog.Close>
          </header>
          <div className="v52-scroll" key={request ? "request" : gate ? "gate" : objective ? "objective" : choose ? "jobs" : "dates"}>
            <Dialog.Title ref={heading} tabIndex={-1}>
              {request
                ? inquiryTitles[request.type]
                : gate
                  ? "Votre dossier d’examen"
                  : objective
                    ? "Quel est votre objectif ?"
                    : choose
                      ? prompt
                      : "Choisir une session"}
            </Dialog.Title>
            {request ? (
              <InquiryForm
                request={request}
                onDone={onClose}
                onChangeChoice={request.type === "alert" && canChange ? changeCourse : dates}
                onRefresh={() => setRevision((n) => n + 1)}
                draftRef={draft}
              />
            ) : gate ? (
              <div className="v52-stack">
                <strong>
                  {courseLabel(publicTitle(gate))} · {formatSessionPeriod(gate.start_date, gate.end_date)}
                </strong>
                <p>
                  Pour cet écrit, les inscriptions sont closes. La CMA a-t-elle déjà validé votre dossier et
                  votre paiement ?
                </p>
                <button
                  className="v52-primary"
                  onClick={() => {
                    if (!available(gate)) {
                      dates();
                      return;
                    }
                    ask(inquiryFor(gate, true, premium, project));
                    setGate(null);
                  }}
                >
                  Oui, mon dossier est validé
                </button>
                <button className="v52-link" onClick={dates}>
                  Non, voir les autres dates
                </button>
              </div>
            ) : objective ? (
              <div className="v52-stack">
                <div className="v52-options" role="group" aria-label="Objectif"
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
                  {(Object.keys(objectives) as Objective[]).map((kind) => (
                    <button
                      key={kind}
                      aria-pressed={project?.kind === kind || choose === kind}
                      onClick={() => {
                        setObjective(false);
                        if (kind === "mobility") setOffer(mobilityOffer);
                        else setChoice({ offer: { choose: kind }, changed: true });
                      }}
                    >
                      <strong style={{ display: "block" }}>{objectives[kind][0]}</strong>
                      <small style={{ display: "block", fontWeight: 400 }}>{objectives[kind][1]}</small>
                    </button>
                  ))}
                </div>
                <p className="v52-form-note">Votre choix reste modifiable avant l’envoi.</p>
              </div>
            ) : choose ? (
              <div className="v52-stack">
                {changed && <p>Objectif · <strong>{objectives[choose][0]}</strong></p>}
                <div className="v52-options" role="group" aria-label="Métier">
                  {(Object.keys(jobs) as Job[]).map((job) => (
                    <button key={job} aria-pressed={changed ? job === lastJob : undefined}
                      onClick={() => setOffer(offerForJob(choose, job))}>
                      {jobs[job]}
                    </button>
                  ))}
                </div>
                <button className="v52-link" onClick={() => setObjective(true)}>Changer d’objectif</button>
              </div>
            ) : (
              <div className="v52-stack">
                {changed && chosen ? (
                  <p>Votre choix · <strong>{chosen}</strong></p>
                ) : (
                  <p>
                    <strong>{displayTitle}</strong>
                    {categoryTitle &&
                      !displayTitle.toLowerCase().includes(categoryTitle.toLowerCase()) &&
                      " · " + categoryTitle}
                    {summary && " · " + summary}
                  </p>
                )}
                {status === "loading" && <p role="status">Chargement des sessions…</p>}
                {status === "error" && (
                  <div role="alert">
                    Le calendrier est indisponible.{" "}
                    <button className="v52-link" onClick={() => setRevision((n) => n + 1)}>
                      Réessayer
                    </button>
                  </div>
                )}
                {status === "ready" && (
                  <>
                    {focusId && !sessions.some((row) => row.id === focusId && available(row)) && (
                      <p role="alert">La session choisie n’est plus disponible.</p>
                    )}
                    {uncertain && <p>Le tarif ou les modalités de certaines sessions restent à vérifier.{" "}
                      <a className="v52-link" href={withCampaign("/contact#joindre", window.location.search)}>Contacter l’école</a>
                    </p>}
                    {!sessions.length && <p>Aucune date publiée pour le moment.</p>}
                    {prioritizeDates && datesButton}
                    {sessions.map((row) => (
                      <button
                        key={row.id}
                        disabled={!spotsLeft(row)}
                        onClick={() => select(row)}
                        className="rounded-xl border border-primary/25 p-4 text-left hover:bg-primary/5"
                      >
                        <strong className="block">
                          {formatSessionPeriod(row.start_date, row.end_date)} · {premium ? "Premium " + rates.initialePremium + " €" : publicPrice(row)}
                        </strong>
                        <span className="block text-sm">
                          {publicHours(row)} · {publicLocation(row)}
                        </span>
                        <span className="block font-semibold text-sm mt-2">
                          {!spotsLeft(row)
                            ? "Complet"
                            : requiresCma(row)
                              ? "Déjà inscrit à l’écrit uniquement"
                              : "Demander une place"}
                        </span>
                      </button>
                    ))}
                  </>
                )}
                {status !== "loading" && !prioritizeDates && datesButton}
                {status !== "loading" && project && (
                  <p className="v52-form-note">Une demande de dates ne réserve pas de place.</p>
                )}
                {canChange && (
                  <button className="v52-link" onClick={changeCourse}>Changer de formation</button>
                )}
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
