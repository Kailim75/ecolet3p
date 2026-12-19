import { Bell, CalendarDays, CircleCheck, Phone } from "lucide-react";
import { useId, useEffect, useRef, useState, type FormEvent, type MutableRefObject } from "react";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { fetchPublicSessions, isSameOffer, publicHours, publicPrice } from "@/lib/publicSessions";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { canRequest, deadline, parisTime } from "./schedule";
import { jobs, type Inquiry, type Project, type Selection } from "./types";
import "./InquiryForm.css";

// Shared by the host dialog and its local simulation.
// eslint-disable-next-line react-refresh/only-export-components
export const inquiryTitles: Record<Inquiry["type"], string> = {
  place: "Demander une place",
  alert: "Dates de formation",
  retry: "Préparer mon deuxième passage",
  quote: "Devis pour la pratique",
  online: "Préparer mon inscription en ligne",
  rental: "Louer un véhicule",
  visit: "Visiter l’école",
  callback: "Être rappelé",
  advice: "Demander conseil",
  revision: "Réviser sur T3P Campus",
  whatsapp: "Écrire sur WhatsApp",
  call: "Appeler l’école",
};

const kindNames = {
  initial: "Première carte",
  bridge: "Passerelle",
  renew: "Renouvellement",
  mobility: "Mobilité",
  rental: "Location candidat libre",
};
const formatNames = { day: "En journée", night: "Le soir", online: "En ligne" };
const prices = {
  renew: { vtc: rates.continueVTC, taxi: rates.continueTaxi, vmdtr: rates.continueVMDTR },
  rental: { vtc: 189, taxi: 249, vmdtr: 299 },
};

function amount(p: Project) {
  switch (p.kind) {
    case "renew":
    case "rental":
      return prices[p.kind][p.job];
    case "mobility":
      return rates.mobiliteGeographique;
    case "bridge":
      return p.format === "online" ? campus.prixPasserelleEnLigne : rates.passerelle;
    case "initial":
      return p.format === "online" ? campus.prixFormationEnLigne : rates.initiale;
  }
}

function labelFor(p: Project) {
  const title = kindNames[p.kind] + " " + jobs[p.job];
  const hours =
    p.kind === "renew"
      ? rates.dureeContinueHeures
      : p.kind === "mobility" && p.sector
        ? p.sector === "75"
          ? rates.dureeMobilite75Heures
          : rates.dureeMobilite92Heures
        : 0;
  return [title, p.format && formatNames[p.format], hours ? hours + " h" : ""].filter(Boolean).join(" · ");
}

const parisNow = () => parisTime(new Date()).replace(" ", "T");

function readable(date: string, monthOnly = false) {
  return new Date(date + (monthOnly ? "-01" : "") + "T12:00Z").toLocaleDateString("fr-FR", {
    timeZone: "Europe/Paris",
    day: monthOnly ? undefined : "numeric",
    month: "long",
    year: "numeric",
  });
}

function nextDays() {
  const day = new Date(parisNow().slice(0, 10) + "T12:00Z");
  const dates: string[] = [];
  while (dates.length < 5) {
    day.setUTCDate(day.getUTCDate() + 1);
    const iso = day.toISOString().slice(0, 10);
    if (
      day.getUTCDay() % 6 &&
      !["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"].includes(iso.slice(5))
    ) {
      dates.push(iso);
    }
  }
  return dates;
}

function timing(selection: Selection | undefined, stamp: string) {
  if (!selection || !stamp) return "";
  const { row, registered } = selection;
  if (stamp >= row.start_date + "T" + row.start_time.slice(0, 5)) return "started";
  const cutoff = deadline(row);
  return cutoff && !registered && stamp >= cutoff + "T12:00" ? "closed" : "";
}

function contactValid(phone: string) {
  const clean = phone
    .replace(/[\s.-]/g, "")
    .replace(/^00/, "+")
    .replace(/^\+33\(0\)/, "+33");
  return clean.startsWith("+33")
    ? /^\+33[1-9]\d{8}$/.test(clean)
    : /^(0[1-9]\d{8}|\+[1-9]\d{6,14})$/.test(clean);
}

const defaultContact = {
  name: "Camille",
  phone: "06 39 98 00 01",
  sector: "",
  examDate: "",
  examTime: "",
  centre: "",
};
export type InquiryDraft = { key: string; contact: typeof defaultContact };
type Props = {
  request: Inquiry;
  onDone: () => void;
  onChangeChoice: () => void;
  onRefresh: () => void;
  draftRef?: MutableRefObject<InquiryDraft | null>;
};
type Step = "edit" | "review" | "unavailable" | "done";
const needsSlot = new Set(["callback", "visit", "advice", "quote", "retry"]);

type DateRequest = Extract<Inquiry, { type: "alert" }>;

// This preview never creates a lead, reserves a session or reports a conversion.
function DateAlert({
  request,
  onChangeChoice,
  onDone,
}: Pick<Props, "onChangeChoice" | "onDone"> & { request: DateRequest }) {
  const { project } = request;
  const [month, setMonth] = useState(request.month);
  const [rhythm, setRhythm] = useState(project.format ?? "");
  const [sector, setSector] = useState(project.sector ?? "");
  const [expanded, setExpanded] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<"month" | "phone" | null>(null);
  const [done, setDone] = useState(false);
  const monthInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const firstCard = project.kind === "initial";
  const taxi =
    project.job === "taxi" && (firstCard || project.kind === "bridge" || project.kind === "mobility");
  const validMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
  const when = validMonth ? readable(month, true) : "Prochaine session";
  const title = [kindNames[project.kind], jobs[project.job], taxi && sector].filter(Boolean).join(" ");
  const period = [when, rhythm && formatNames[rhythm]].filter(Boolean).join(" · ");

  useEffect(() => {
    if (done) confirmation.current?.focus();
    else if (error === "month" && expanded) monthInput.current?.focus();
  }, [done, error, expanded]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (monthInput.current?.validity.badInput || (month && (!validMonth || month < parisNow().slice(0, 7)))) {
      setExpanded(true);
      setError("month");
      if (expanded) monthInput.current?.focus();
      return;
    }
    if (!contactValid(phone)) {
      setError("phone");
      phoneInput.current?.focus();
      return;
    }
    setPhone("");
    setDone(true);
  }

  if (done) {
    return (
      <div className="v52-inquiry v52-dates">
        <h3 ref={confirmation} tabIndex={-1} role="status">
          <CircleCheck aria-hidden size={24} />
          Demande simulée
        </h3>
        <p>
          <strong>{title}</strong>
          <br />
          {period}
        </p>
        <p>Aucun message envoyé. Aucune place réservée.</p>
        <button type="button" className="v52-submit" onClick={onDone}>
          Terminer
        </button>
      </div>
    );
  }

  return (
    <form className="v52-inquiry v52-dates" autoComplete="off" noValidate onSubmit={submit}>
      <div className="v52-dates-choice">
        <CalendarDays aria-hidden size={24} />
        <div>
          <strong>{title}</strong>
          <span>{period}</span>
        </div>
        <button
          type="button"
          className="v52-dates-link"
          aria-expanded={expanded}
          aria-controls={id + "-options"}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Réduire" : "Modifier"}
        </button>
      </div>
      <div id={id + "-options"} hidden={!expanded}>
        {expanded && (
          <div className="v52-dates-options">
            <label>
              Mois souhaité
              <input
                ref={monthInput}
                type="month"
                placeholder="AAAA-MM"
                value={month}
                min={parisNow().slice(0, 7)}
                aria-invalid={error === "month"}
                aria-describedby={error === "month" ? id + "-month" : undefined}
                onChange={(event) => {
                  setMonth(event.target.value);
                  if (error === "month") setError(null);
                }}
              />
            </label>
            {firstCard && project.format !== "online" && (
              <label>
                Rythme souhaité
                <select value={rhythm} onChange={(event) => setRhythm(event.target.value as typeof rhythm)}>
                  <option value="">Sans préférence</option>
                  <option value="day">En journée</option>
                  <option value="night">Le soir</option>
                </select>
              </label>
            )}
            {taxi && (
              <label>
                Secteur Taxi
                <select value={sector} onChange={(event) => setSector(event.target.value as typeof sector)}>
                  {project.kind !== "mobility" && <option value="">Sans préférence</option>}
                  <option value="75">Paris · 75</option>
                  <option value="92">Hauts-de-Seine · 92</option>
                </select>
              </label>
            )}
            <button type="button" className="v52-dates-link" onClick={onChangeChoice}>
              Changer de formation
            </button>
          </div>
        )}
      </div>
      {error === "month" && (
        <p role="alert" id={id + "-month"}>
          Choisissez le mois en cours ou un mois à venir.
        </p>
      )}
      <p>Un numéro suffit pour être prévenu dès que l’école confirme les dates.</p>
      <div>
        <label htmlFor={id + "-phone"}>
          Téléphone <span>(numéro fictif)</span>
        </label>
        <div className="v52-dates-phone">
          <Phone aria-hidden size={18} />
          <input
            id={id + "-phone"}
            ref={phoneInput}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={phone}
            placeholder="06 39 98 00 01"
            maxLength={30}
            required
            aria-invalid={error === "phone"}
            aria-describedby={error === "phone" ? id + "-error" : undefined}
            onChange={(event) => {
              setPhone(event.target.value);
              if (error === "phone") setError(null);
            }}
          />
        </div>
        {error === "phone" && (
          <p role="alert" id={id + "-error"}>
            Entrez 10 chiffres ou un numéro avec son indicatif international.
          </p>
        )}
      </div>
      <button type="submit">
        <Bell aria-hidden size={19} />
        Recevoir les dates
      </button>
      <p className="v52-dates-note">Cette demande ne réserve pas de place.</p>
    </form>
  );
}

export default function InquiryForm(props: Props) {
  const { request, onDone } = props;
  if (request.type === "call" || request.type === "whatsapp") {
    return (
      <div className="v52-inquiry">
        <strong>{request.type === "call" ? "01 88 75 05 55" : "07 83 78 76 63"}</strong>
        <p>École T3P · 3 rue Corneille, 92120 Montrouge</p>
        <p>Aucun appel ni message ne sera lancé dans cet aperçu.</p>
        <button type="button" onClick={onDone}>
          Fermer
        </button>
      </div>
    );
  }
  if (request.type === "alert") {
    const { job, kind, format, sector } = request.project;
    return (
      <DateAlert key={[job, kind, format, sector, request.month].join("/")} {...props} request={request} />
    );
  }
  const selection = "selection" in request ? request.selection : undefined;
  const project = selection?.project ?? ("project" in request ? request.project : undefined);
  const key = [
    request.type,
    project?.kind,
    project?.job,
    project?.format,
    project?.sector,
    selection?.row.id,
    request.type === "retry" && request.exam,
  ].join("/");
  return <Steps key={key} {...props} project={project} selection={selection} draftKey={key} />;
}

function Steps({
  request,
  project,
  selection,
  onDone,
  onChangeChoice,
  onRefresh,
  draftRef,
  draftKey,
}: Props & { project?: Project; selection?: Selection; draftKey: string }) {
  const [step, setStep] = useState<Step>("edit");
  const [contact, setContact] = useState(() =>
    draftRef?.current?.key === draftKey
      ? draftRef.current.contact
      : { ...defaultContact, sector: project?.sector || "" },
  );
  const [eligible, setEligible] = useState("");
  const [days] = useState(nextDays);
  const [day, setDay] = useState(days[0]);
  const [hour, setHour] = useState("10:00");
  const [registered, setRegistered] = useState(false);
  const [adviceOnly, setAdviceOnly] = useState(false);
  const [problem, setProblem] = useState("");
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const screen = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    if (draftRef) draftRef.current = null;
    return () => {
      mounted.current = false;
    };
  }, [draftRef]);
  useEffect(() => {
    screen.current?.focus();
  }, [step, adviceOnly]);
  useEffect(() => {
    if (problem) screen.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();
  }, [problem]);

  const { type } = request;
  const exam = project?.kind === "initial" || project?.kind === "bridge";
  const bridgeCheck = project?.kind === "bridge" && ["place", "online", "quote", "callback"].includes(type);
  const verification = bridgeCheck && !!eligible && eligible !== "yes";
  const advice = adviceOnly || verification || type === "advice";
  const appointment = needsSlot.has(type) || advice;
  const target = advice ? undefined : selection;
  const slot = day + "T" + hour;
  const cutoff = target && deadline(target.row);
  const reason = timing(target, appointment ? slot : parisNow());
  const area = project?.job === "taxi" && (exam || project.kind === "mobility");
  const online = project?.format === "online" || type === "online" || type === "quote";
  const sector =
    contact.sector === "75" ? "Paris · 75" : contact.sector === "92" ? "Hauts-de-Seine · 92" : "";
  const price = project && (target ? publicPrice(target.row) : amount(project) + " €");
  const rental = type === "rental";
  const stamp = contact.examDate + "T" + contact.examTime;
  const change = () => {
    if (draftRef && !advice) draftRef.current = { key: draftKey, contact };
    onChangeChoice();
  };

  function validation() {
    if (bridgeCheck && !eligible) return "Indiquez si vous êtes déjà admissible à l’écrit.";
    if (appointment && slot <= parisNow()) return "Choisissez un créneau à venir.";
    if (reason === "started")
      return "La formation aura déjà commencé. Changez de créneau ou demandez un conseil.";
    if (reason === "closed" && !registered)
      return "Confirmez votre dossier ou choisissez un conseil sans réservation.";
    if (rental && (!contact.centre.trim() || !contact.examDate || !contact.examTime || stamp <= parisNow())) {
      return "Précisez le centre et la date et l’heure à venir de votre examen.";
    }
    if (!contact.name.trim()) return "Saisissez un prénom fictif.";
    if (!contactValid(contact.phone))
      return "Saisissez un numéro fictif de dix chiffres ou avec un indicatif international.";
    return "";
  }

  function review(event: FormEvent) {
    event.preventDefault();
    const error = validation();
    setProblem(error);
    if (!error) {
      setStep("review");
    }
  }

  async function finish() {
    if (locked.current || step !== "review") return;
    const error = validation();
    if (error) {
      setStep("edit");
      setProblem(error);
      return;
    }
    locked.current = true;
    setProblem("");
    if (target) {
      setPending(true);
      try {
        const [fresh] = await fetchPublicSessions({ id: target.row.id });
        if (!mounted.current) return;
        if (
          !fresh ||
          !isSameOffer(target.row, fresh) ||
          !canRequest(fresh, target.registered || registered) ||
          validation()
        ) {
          locked.current = false;
          setStep("unavailable");
          onRefresh();
          return;
        }
      } catch {
        if (mounted.current)
          setProblem("La vérification du planning a échoué. Réessayez ou revenez aux dates.");
        locked.current = false;
        return;
      } finally {
        if (mounted.current) setPending(false);
      }
    }
    // Local simulation only. There is no persistence, lead sync or conversion here.
    if (draftRef) draftRef.current = null;
    setContact({ ...defaultContact, name: "", phone: "", sector: contact.sector });
    setStep("done");
  }

  const field = (key: keyof typeof defaultContact, label: string, input = "text") => (
    <label>
      {label}
      <input
        type={input}
        autoComplete="off"
        maxLength={input === "tel" ? 30 : 72}
        min={input === "date" ? parisNow().slice(0, 10) : undefined}
        value={contact[key]}
        onChange={(event) => setContact({ ...contact, [key]: event.target.value })}
        required
      />
    </label>
  );

  const general = () => {
    setAdviceOnly(true);
    setRegistered(false);
    setProblem("");
    setStep("edit");
  };
  const hints =
    type === "retry"
      ? request.exam === "theory"
        ? "Repasser la théorie"
        : "Repasser la pratique"
      : advice
        ? "Conseil sans inscription"
        : "";
  return (
    <div className="v52-inquiry" ref={screen} tabIndex={-1}>
      {step === "unavailable" ? (
        <>
          <h3 role="alert">La session choisie n’est plus disponible aux mêmes conditions.</h3>
          <p>Le planning a changé. Votre choix n’a pas été remplacé.</p>
          <button type="button" onClick={onChangeChoice}>
            Revoir les dates
          </button>
          <button type="button" onClick={general}>
            Demander un rappel général
          </button>
        </>
      ) : (
        <>
          {step === "done" && <h3 role="status">Simulation terminée</h3>}
          {step === "review" && <h3>Vérifiez votre demande</h3>}
          <div className="v52-summary">
            {hints && <strong>{hints}</strong>}
            {project && type !== "revision" && type !== "visit" && (
              <strong>
                {labelFor(project)}
                {!advice && type !== "retry" && price && " · " + price}
              </strong>
            )}
            {sector && area && (
              <p>
                {sector}
                {online && contact.sector === "92" && " · disponibilité à confirmer par l’école"}
              </p>
            )}
            {type === "visit" && <strong>3 rue Corneille, 92120 Montrouge</strong>}
            {type === "revision" && (
              <p>Révisions seules · sans inscription à l’examen ni accompagnement administratif.</p>
            )}
            {target && (
              <>
                <p>
                  {formatSessionPeriod(target.row.start_date, target.row.end_date)} ·{" "}
                  {publicHours(target.row)}
                </p>
                {cutoff && (
                  <p>
                    Clôture CMA le {readable(cutoff)} à midi.{" "}
                    {target.registered || registered
                      ? "Dossier déclaré validé."
                      : "Pièces et paiement à valider avant cette date."}
                  </p>
                )}
              </>
            )}
            {appointment && (
              <p>
                {type === "visit" ? "Visite" : "Rappel"} souhaité · {readable(day)} à{" "}
                {hour.replace(":", " h ")}
              </p>
            )}
            {verification && (
              <p>L’école vérifiera votre admissibilité et pourra proposer une première carte.</p>
            )}
            {!advice && exam && type !== "retry" && (
              <p>
                {online
                  ? "Frais du premier examen inclus. Conduite et véhicule sur devis pour le premier passage."
                  : project.kind === "bridge"
                    ? "Premier examen et véhicule inclus. L’école vérifiera votre admissibilité."
                    : "Premier examen, 2 h de conduite et véhicule inclus en salle."}
              </p>
            )}
            {!advice && exam && (
              <p className="v52-retry">
                {request.type === "retry"
                  ? request.exam === "theory"
                    ? "Retour en cours inclus après l’échec à la théorie."
                    : "Véhicule fourni au deuxième passage après l’échec à la pratique."
                  : "En cas d’échec, retour en cours pour la théorie ou véhicule fourni au deuxième passage pratique."}{" "}
                Les nouveaux frais CMA restent à votre charge.
              </p>
            )}
            {rental && step === "review" && (
              <p>
                {readable(contact.examDate)} · {contact.examTime} · {contact.centre}
              </p>
            )}
          </div>
          {step === "edit" && (
            <form onSubmit={review} autoComplete="off" onChange={() => setProblem("")}>
              {bridgeCheck && (
                <label>
                  Avez-vous réussi l’écrit d’un autre métier T3P ?
                  <select required value={eligible} onChange={(event) => setEligible(event.target.value)}>
                    <option value="">Choisir une réponse</option>
                    <option value="yes">Oui, à vérifier avec l’école</option>
                    <option value="no">Non</option>
                    <option value="unknown">Je ne sais pas</option>
                  </select>
                </label>
              )}
              {appointment && (
                <>
                  <p>Créneaux fictifs à l’heure de Paris</p>
                  <div className="v52-inquiry-slots">
                    <label>
                      Jour souhaité
                      <select
                        value={day}
                        onChange={(event) => {
                          setDay(event.target.value);
                          setRegistered(false);
                        }}
                      >
                        {days.map((date) => (
                          <option key={date} value={date}>
                            {readable(date)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Heure
                      <select
                        value={hour}
                        onChange={(event) => {
                          setHour(event.target.value);
                          setRegistered(false);
                        }}
                      >
                        {["10:00", "11:30", "14:00", "15:30", "17:00"].map((time) => (
                          <option key={time} value={time}>
                            {time.replace(":", " h ")}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </>
              )}
              {reason && (
                <div className="v52-retry" aria-live="polite">
                  {reason === "closed" ? (
                    <>
                      <p>
                        {appointment
                          ? "Le rappel intervient après la clôture CMA."
                          : "La clôture CMA est passée."}
                      </p>
                      <label>
                        <input
                          type="checkbox"
                          checked={registered}
                          onChange={(event) => setRegistered(event.target.checked)}
                        />
                        Oui, la CMA a déjà validé mes pièces et mon paiement.
                      </label>
                    </>
                  ) : (
                    <p>Le cours aura déjà commencé. Choisissez un autre créneau.</p>
                  )}
                  <button type="button" onClick={general}>
                    Demander seulement un conseil
                  </button>
                </div>
              )}
              {rental && (
                <>
                  {field("examDate", "Date de l’examen", "date")}
                  {field("examTime", "Heure de convocation", "time")}
                  {field("centre", "Centre d’examen")}
                </>
              )}
              {area && project.kind !== "mobility" && (
                <label>
                  Secteur Taxi
                  <select
                    value={contact.sector}
                    onChange={(event) => setContact({ ...contact, sector: event.target.value })}
                  >
                    <option value="">À préciser avec l’école</option>
                    <option value="75">Paris · 75</option>
                    <option value="92">Hauts-de-Seine · 92{online && " · à confirmer"}</option>
                  </select>
                </label>
              )}
              {!advice && (type === "place" || type === "online" || target) && (
                <button type="button" onClick={change}>
                  Modifier mon choix
                </button>
              )}
              {exam && !advice && type !== "retry" && (
                <details>
                  <summary>Pièces à préparer pour l’inscription</summary>
                  <p>
                    Pièce d’identité, permis, justificatif de domicile, photo d’identité et signature. L’école
                    confirmera la liste. Aucun document à transmettre ici.
                  </p>
                </details>
              )}
              <p>Pour cet essai, utilisez uniquement des coordonnées fictives.</p>
              {field("name", "Prénom fictif")}
              {field("phone", "Téléphone fictif", "tel")}
              <button type="submit">Vérifier ma demande</button>
            </form>
          )}
          {step === "review" && (
            <>
              <p>
                {contact.name} · {contact.phone}
              </p>
              <p>
                {advice
                  ? "Un conseil ne vaut pas inscription."
                  : "Cette simulation ne réserve aucune place en cours ou à l’examen."}
              </p>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setProblem("");
                  setStep("edit");
                }}
              >
                Corriger
              </button>
              <button type="button" className="v52-submit" disabled={pending} onClick={finish}>
                {pending ? "Vérification en cours…" : "Simuler ma demande"}
              </button>
              {problem && target && (
                <button type="button" onClick={onChangeChoice}>
                  Revoir les dates
                </button>
              )}
            </>
          )}
          {step === "done" && (
            <>
              <p>
                Aucune information n’a été envoyée. Aucun rappel, rendez-vous, paiement ni réservation n’a été
                déclenché.
              </p>
              <button type="button" onClick={onDone}>
                Terminer
              </button>
            </>
          )}
          {problem && (
            <p role="alert" tabIndex={-1}>
              {problem}
            </p>
          )}
        </>
      )}
    </div>
  );
}
