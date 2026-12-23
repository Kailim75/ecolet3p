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
import { sessionProject } from "@/components/preview52/schedule";
import { jobs, type Inquiry, type Job } from "@/components/preview52/types";
import InquiryForm, {
  inquiryTitles,
  leadMode,
  trackInquiryOpen,
  type InquiryDraft,
} from "@/components/preview52/InquiryForm";
import "@/components/preview52/Storefront.css";
import { available, catalogueOffer, courseAvailability, offerForJob, orderSessions, requiresCma, suggestDates } from "./catalogueOffer";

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
  formationSummary?: string;
  offerId?: string;
  premium?: boolean;
  service?: { type: "quote" | "rental"; job: Job };
}

export default function StepPreRegistrationForm(props: Props) {
  // Démontage à la fermeture, y compris au clavier ou par clic hors de la fenêtre.
  return props.isOpen ? (
    <Registration
      key={[
        props.service?.type,
        props.service?.job,
        props.offerId,
        props.premium,
        props.category,
        props.formationTitle,
        props.defaultFormation,
        props.initialSessionId,
      ].join(":")}
      {...props}
    />
  ) : null;
}

function inquiryFor(row: PublicSession, registered: boolean, premium = false): Inquiry {
  const base = sessionProject(row);
  const project = premium && base?.kind === "initial" ? { ...base, premium } : base;
  return project
    ? { type: "place", selection: { project, row, registered } }
    : { type: "catalogue", row, title: publicTitle(row) };
}

function Registration(props: Props) {
  const { onClose, formationSummary, initialSession, initialSessionId } = props;
  const title = props.formationTitle || props.defaultFormation || "Votre formation";
  const [offer, setOffer] = useState(() => catalogueOffer(props));
  const { category, project, choose } = offer;
  const premium = props.premium === true && project?.kind === "initial";
  const [focusId, setFocusId] = useState(initialSession ? undefined : initialSessionId);
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [sessions, setSessions] = useState<PublicSession[]>([]);
  const [gate, setGate] = useState<PublicSession | null>(() =>
    initialSession && requiresCma(initialSession) ? initialSession : null,
  );
  function datesInquiry(): Inquiry {
    return project
      ? { type: "alert", project: premium ? { ...project, premium } : project, month: "" }
      : { type: "catalogue", title, summary: formationSummary };
  }
  const [request, ask] = useState<Inquiry | null>(() => {
    // Les prestations seules ne nécessitent ni session de cours ni dossier CMA.
    if (props.service) {
      const { type, job } = props.service;
      return type === "rental"
        ? { type, project: { job, kind: "rental" } }
        : { type, project: { job, kind: "initial", format: "online" } };
    }
    if (initialSession && !gate && available(initialSession)) return inquiryFor(initialSession, false, premium);
    if (props.initialAlert && project && !initialSession && !initialSessionId) return datesInquiry();
    if (!category && !choose) return { type: "catalogue", title, summary: formationSummary };
    return null;
  });
  const draft = useRef<InquiryDraft | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const onDates = !request && !gate && !choose;
  const mode = leadMode();

  useEffect(() => {
    if (request) trackInquiryOpen(request);
    heading.current?.focus();
  }, [request, gate, choose]);

  useEffect(() => {
    if (!onDates || !category) return;
    let active = true;
    setStatus("loading");
    fetchPublicSessions({ category })
      .then((rows) => {
        if (!active) return;
        const matching = orderSessions(rows, new Date(), offer);
        setSessions(matching);
        setStatus("ready");
        const row = focusId && matching.find((item) => item.id === focusId);
        if (row && available(row)) {
          if (requiresCma(row)) setGate(row);
          else ask(inquiryFor(row, false, premium));
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [onDates, category, revision, offer, focusId, premium]);

  function dates() {
    setStatus("loading");
    setFocusId(undefined);
    setGate(null);
    ask(null);
  }

  function select(row: PublicSession) {
    if (!available(row)) {
      dates();
      setRevision((n) => n + 1);
      return;
    }
    if (requiresCma(row)) setGate(row);
    else ask(inquiryFor(row, false, premium));
  }

  const prioritizeDates = status === "ready" && project &&
    suggestDates(courseAvailability(sessions, project, new Date()));
  const datesButton = (
    <button className={prioritizeDates ? "v52-primary" : "v52-link"} onClick={() => ask(datesInquiry())}>
      {project ? "Recevoir les prochaines dates" : "Demander un rappel sans choisir de date"}
    </button>
  );
  const categoryTitle = project ? jobs[project.job] : undefined;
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
                ? "Aperçu V6 · Sans envoi"
                : mode === "test"
                  ? "Essai · Coordonnées fictives uniquement"
                  : "École T3P · Montrouge"}
            </Dialog.Description>
            <Dialog.Close aria-label="Fermer la fenêtre">
              <X />
            </Dialog.Close>
          </header>
          <div className="v52-scroll" key={request ? "request" : gate ? "gate" : choose ? "jobs" : "dates"}>
            <Dialog.Title ref={heading} tabIndex={-1}>
              {request
                ? inquiryTitles[request.type]
                : gate
                  ? "Votre dossier d’examen"
                  : choose
                    ? prompt
                    : "Choisir une session"}
            </Dialog.Title>
            {request ? (
              <InquiryForm
                request={request}
                onDone={onClose}
                onChangeChoice={dates}
                onRefresh={() => setRevision((n) => n + 1)}
                draftRef={draft}
              />
            ) : gate ? (
              <div className="v52-stack">
                <strong>
                  {publicTitle(gate)} · {formatSessionPeriod(gate.start_date, gate.end_date)}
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
                    ask(inquiryFor(gate, true, premium));
                    setGate(null);
                  }}
                >
                  Oui, mon dossier est validé
                </button>
                <button className="v52-link" onClick={dates}>
                  Non, voir les autres dates
                </button>
              </div>
            ) : choose ? (
              <div className="v52-options">
                {(Object.keys(jobs) as Job[]).map((job) => (
                  <button key={job} onClick={() => setOffer(offerForJob(choose, job))}>
                    {jobs[job]}
                  </button>
                ))}
              </div>
            ) : (
              <div className="v52-stack">
                <p>
                  <strong>{title}</strong>
                  {categoryTitle &&
                    !title.toLowerCase().includes(categoryTitle.toLowerCase()) &&
                    " · " + categoryTitle}
                  {formationSummary && " · " + formationSummary}
                </p>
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
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
