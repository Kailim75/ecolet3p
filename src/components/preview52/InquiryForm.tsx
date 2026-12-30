import { registrationDetails } from "@/lib/registrationDetails";
import { siteLeadMode } from "@/lib/sitePreview";
import {
  Bell,
  CalendarDays,
  CircleCheck,
  Mail,
  Phone,
  PhoneCall,
  Clock3,
  MapPin,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  GraduationCap,
} from "lucide-react";
import {
  useId,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
  type MutableRefObject,
} from "react";
import { analytics, trackEvent } from "@/lib/analytics";
import { trackLeadConversion } from "@/lib/trackConversion";
import { useLeadAttempt } from "@/hooks/useLeadAttempt";
import { useIsMobile } from "@/hooks/use-mobile";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { courseDuration, fetchPublicSessions, isSameOffer, publicHours, publicPrice } from "@/lib/publicSessions";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { canRequest, compatible, deadline, parisTime, sessionProject, upcoming } from "./schedule";
import { jobs, type Inquiry, type Project, type Selection } from "./types";
import "./InquiryForm.css";

// Shared by the host dialog and the CRM request summary.
// eslint-disable-next-line react-refresh/only-export-components
export const inquiryTitles: Record<Inquiry["type"], string> = {
  place: "Demander une place",
  catalogue: "Votre demande",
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
const formatNames = { day: "En journée", night: "Le soir", distance: "À distance", online: "En ligne" };
const prices = {
  renew: { vtc: rates.continueVTC, taxi: rates.continueTaxi, vmdtr: rates.continueVMDTR },
  rental: rates.locationExamen,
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
  return [title, p.premium && "Premium", p.format && formatNames[p.format], hours ? hours + " h" : ""].filter(Boolean).join(" · ");
}

const parisNow = () => parisTime(new Date()).replace(" ", "T");

type RentalError = { field: "examDate" | "examTime" | "centre"; message: string };

function rentalError(date: string, time: string, centre: string): RentalError | undefined {
  // Relire l'heure à l'envoi, même si le formulaire est resté ouvert depuis la veille.
  const now = parisNow();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < now.slice(0, 10))
    return { field: "examDate", message: "Indiquez une date d’examen à venir." };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || date + "T" + time <= now)
    return { field: "examTime", message: "Indiquez une heure de convocation à venir (heure de Paris)." };
  if (!centre.trim())
    return { field: "centre", message: "Indiquez le centre d’examen inscrit sur votre convocation." };
}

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
    : /^(0[1-9]\d{8}|\+[1-9]\d{8,14})$/.test(clean);
}

const emptyRegistration = { street: "", postalCode: "", city: "", cardNumber: "" };
const defaultContact = {
  ...emptyRegistration,
  lastName: "",
  firstName: "",
  email: "",
  phone: "",
  sector: "",
  examDate: "",
  examTime: "",
  centre: "",
};
export type InquiryDraft = {
  key: string;
  contact: typeof defaultContact;
  started?: boolean;
  reachedStep2?: boolean;
};
type Props = {
  request: Inquiry;
  onDone: () => void;
  onChangeChoice: () => void;
  onRefresh: () => void;
  draftRef?: MutableRefObject<InquiryDraft | null>;
};
type Step = "edit" | "unavailable" | "done";
const offersCall = new Set(["callback", "advice", "quote", "retry"]);
const actions = {
  place: "Demander une place",
  catalogue: "Envoyer ma demande",
  callback: "Être rappelé",
  advice: "Demander conseil",
  visit: "Demander une visite",
  quote: "Demander un devis",
  retry: "Être rappelé",
  online: "Préparer mon inscription",
  rental: "Demander la location",
  revision: "Demander un accès",
};
const nameFields = [
  { key: "lastName", label: "Nom", type: "text", example: "Martin", max: 72 },
  { key: "firstName", label: "Prénom", type: "text", example: "Camille", max: 72 },
] as const;
const emailField = { key: "email", label: "Adresse e-mail", type: "email", example: "camille@example.com", max: 254 } as const;
const phoneField = { key: "phone", label: "Téléphone", type: "tel", example: "06 39 98 00 01", max: 30 } as const;
const contactFields = [...nameFields, emailField, phoneField] as const;
const mobileContactFields = [...nameFields, phoneField, emailField] as const;
const addressFields = [
  { key: "street", label: "Adresse postale", type: "text", example: "N° et nom de rue, bâtiment…", max: 180 },
  { key: "postalCode", label: "Code postal", type: "text", example: "92120", max: 5 },
  { key: "city", label: "Ville", type: "text", example: "Montrouge", max: 100 },
] as const;
const initialFields = [...contactFields, ...addressFields] as const;
const professionalFields = [
  ...initialFields,
  {
    key: "cardNumber",
    label: "Numéro de carte professionnelle",
    type: "text",
    example: "N° indiqué sur votre carte",
    max: 40,
  },
] as const;
type FieldList = readonly (typeof professionalFields)[number][];
type ContactKey = FieldList[number]["key"];
type RegistrationPage = "contact" | "address";

function registrationFields(type: Inquiry["type"], project: Project | undefined, advice: boolean): FieldList {
  if (advice || (type !== "place" && type !== "online")) return contactFields;
  if (project?.kind === "initial") return initialFields;
  if (project?.kind === "mobility" || project?.kind === "renew") return professionalFields;
  return contactFields;
}

// Le navigateur écrit uniquement sur le site. Le déclencheur SQL se charge de la file CRM.
// eslint-disable-next-line react-refresh/only-export-components
export function leadMode() {
  return siteLeadMode();
}

// Libellés de catalogue uniquement, sans texte saisi, créneau, identifiant ni résultat d’examen.
const storefront = "V6";
function inquiryLabel(type: Inquiry["type"], project?: Project) {
  if (type === "retry") return "Service élèves";
  const title = inquiryTitles[type];
  return project ? [title, kindNames[project.kind], jobs[project.job]].join(" · ") : title;
}

function inquiryContext(request: Inquiry) {
  const selection = "selection" in request ? request.selection : undefined;
  const project = selection?.project ?? ("project" in request ? request.project : undefined);
  return { selection, project };
}

// Mesure d’audience au clic, distincte de la conversion Ads après enregistrement.
// eslint-disable-next-line react-refresh/only-export-components
export function trackInquiryOpen(request: Inquiry) {
  if (leadMode() !== "live" || request.type === "call" || request.type === "whatsapp") return;
  try {
    const { project } = inquiryContext(request);
    analytics.trackCTAClick(inquiryLabel(request.type, project), storefront);
  } catch {
    /* Une indisponibilité de la mesure ne doit pas bloquer l’ouverture du formulaire. */
  }
}

// Choix d’un métier et d’un objectif : libellés de catalogue uniquement.
// eslint-disable-next-line react-refresh/only-export-components
export function trackProjectChoice(project: Project) {
  if (leadMode() !== "live") return;
  try {
    analytics.trackCourseChoice(kindNames[project.kind] + " · " + jobs[project.job]);
  } catch {
    /* La mesure ne doit jamais bloquer un choix. */
  }
}

// T3P Campus uses exact course labels. Keep the full offer and request in the notes.
function crmTitle(p: Project | undefined, fallback: string) {
  if (!p || p.kind === "rental") return fallback;
  if (p.kind === "mobility") return "Mobilité Taxi";
  if (p.kind === "renew") return "Formation continue " + (p.job === "taxi" ? "Taxi" : p.job.toUpperCase());
  return p.job.toUpperCase();
}

type LeadDetails = {
  type: Inquiry["type"];
  project?: Project;
  title: string;
  reason: string;
  sessionId?: string;
  details?: (string | false | undefined)[];
};

const sessionUnavailable = "La session choisie n’est plus disponible aux mêmes conditions.";

function useSaveLead() {
  const attempt = useLeadAttempt();
  return async (
    values: typeof defaultContact,
    { type, project, title, reason, sessionId, details = [] }: LeadDetails,
  ) => {
    const test = leadMode() === "test";
    const phone = values.phone
      .trim()
      .replace(/[\s.-]/g, "")
      .replace(/^00/, "+")
      .replace(/^\+33\(0\)/, "+33");
    const email = values.email.trim();
    if (test && !/^06399800\d{2}$/.test(phone)) {
      return "Utilisez un numéro fictif de 06 39 98 00 00 à 06 39 98 00 99.";
    }
    if (test && !/^[\w.+-]+@example\.com$/i.test(email)) {
      return "Utilisez une adresse en @example.com et un numéro fictif de 06 39 98 00 00 à 06 39 98 00 99.";
    }
    const data = {
      first_name: values.firstName.trim(),
      last_name: values.lastName.trim(),
      phone,
      email,
      session_id: sessionId ?? null,
      formation_title: crmTitle(project, title),
      formation_duration: reason,
      // Campus compare la première ligne au motif de la demande et lit le
      // dossier en fin de message. Le marqueur d'essai doit rester entre les deux.
      message: [reason, test && "ESSAI V5.2 · Données fictives · Aucune relance", title, ...details]
        .filter(Boolean)
        .join("\n"),
    };
    let id: string;
    try {
      id = attempt.idFor(data);
      const { supabase } = await import("@/integrations/supabase/client");
      const { error } = await supabase.from("pre_registrations").insert({ id, ...data });
      // Le planning peut changer entre la relecture et le verrou en base.
      if (sessionId && error?.code === "23514") return sessionUnavailable;
      if (error?.code === "23505")
        return "Cette demande semble déjà enregistrée. Contactez l’école pour vérifier sa réception.";
      if (error) throw error;
      attempt.complete();
    } catch {
      return "Enregistrement non confirmé. Vérifiez votre connexion et réessayez.";
    }
    // Chacun des deux services relit son propre consentement après la réponse du serveur.
    if (!test && leadMode() === "live") {
      try {
        // Un élève déjà accompagné ne constitue pas un nouveau prospect.
        if (type !== "retry") trackLeadConversion(id, {
          firstName: data.first_name, lastName: data.last_name, email, phone,
        });
      } catch {
        /* La demande est déjà enregistrée. */
      }
      try {
        if (type === "retry") trackEvent("student_service_request", "Support", storefront);
        else analytics.trackFormSubmission(inquiryLabel(type, project) + " - " + storefront);
      } catch {
        /* La confirmation reste valable même si la mesure d’audience échoue. */
      }
    }
    return "";
  };
}

function PrivacyNote() {
  if (leadMode() === "test")
    return <p className="v52-form-note">Exemple pour cet essai · camille@example.com · 06 39 98 00 01</p>;
  if (leadMode() !== "live") return null;
  return (
    <p className="v52-form-note">
      L’école utilise ces informations pour traiter votre demande.{" "}
      <a href="/politique-de-confidentialite" target="_blank" rel="noopener noreferrer" className="underline">
        Confidentialité
      </a>
    </p>
  );
}

function useContact(
  initial: typeof defaultContact,
  fields: FieldList = contactFields,
  page?: RegistrationPage,
) {
  const [values, setValues] = useState(initial);
  const [invalid, setInvalid] = useState<ContactKey | null>(null);
  const refs = useRef<Partial<Record<ContactKey, HTMLInputElement | null>>>({});
  const visibleFields: FieldList = page === "contact"
    ? mobileContactFields
    : page === "address"
      ? fields.filter(({ key }) => key in emptyRegistration)
      : fields;
  const errors = {
    lastName: !values.lastName.trim() && "Saisissez votre nom.",
    firstName: !values.firstName.trim() && "Saisissez votre prénom.",
    email: !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(values.email.trim()) && "Vérifiez votre adresse e-mail.",
    phone: !contactValid(values.phone) && "Entrez 10 chiffres ou un numéro avec son indicatif international.",
    street: !/\p{L}/u.test(values.street) && "Indiquez le numéro et le nom de votre rue ou votre lieu-dit.",
    postalCode: !/^\d{5}$/.test(values.postalCode.trim()) && "Saisissez les 5 chiffres du code postal.",
    city: !/\p{L}/u.test(values.city) && "Indiquez votre ville.",
    cardNumber:
      (!/\d/.test(values.cardNumber) || !/^[\p{L}\d ._/-]+$/u.test(values.cardNumber)) &&
      "Vérifiez le numéro indiqué sur votre carte professionnelle.",
  };
  function validate(required = visibleFields) {
    const field = required.find(({ key }) => errors[key] || refs.current[key]?.validity.typeMismatch);
    setInvalid(field?.key ?? null);
    if (field) refs.current[field.key]?.focus();
    return !field;
  }
  function update(key: keyof typeof defaultContact, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    if (invalid === key) setInvalid(null);
  }
  // Only serialize the registration inputs currently requested by this form.
  function registrationNotes() {
    if (!fields.some((f) => f.key === "street")) return [];
    return registrationDetails(values, fields.some((f) => f.key === "cardNumber"));
  }
  return {
    fields,
    visibleFields,
    page,
    registrationNotes,
    clearRegistration: () => {
      setInvalid(null);
      setValues((current) => ({ ...current, ...emptyRegistration }));
    },
    values,
    update,
    validate,
    refs,
    invalid,
    errors,
    clear: () =>
      setValues(({ sector, examDate, examTime, centre }) => ({
        ...defaultContact,
        sector,
        examDate,
        examTime,
        centre,
      })),
  };
}

function ContactFields({ contact, onEdit }: { contact: ReturnType<typeof useContact>; onEdit?: () => void }) {
  const prefix = useId();
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const { visibleFields, invalid, page, refs } = contact;
  const previousPage = useRef(page);
  useEffect(() => {
    if (previousPage.current && page && previousPage.current !== page) {
      const input = (invalid && refs.current[invalid]) || refs.current[visibleFields[0].key];
      input?.focus();
    }
    previousPage.current = page;
  }, [page, visibleFields, invalid, refs]);
  useEffect(() => {
    const fields = fieldset.current;
    const panel = fields?.closest<HTMLElement>(".v52-scroll");
    const dialog = panel?.closest<HTMLElement>(".v52-dialog");
    if (!fields || !panel || !dialog) return;

    // Sous le clavier, déplacer uniquement le contenu de la fenêtre, sans perdre la saisie.
    const viewport = window.visualViewport;
    const reveal = () => {
      const input = document.activeElement;
      if (!(input instanceof HTMLInputElement) || !fields.contains(input)) return;
      const box = input.getBoundingClientRect();
      const bounds = panel.getBoundingClientRect();
      if (box.top < bounds.top || box.bottom > bounds.bottom) {
        panel.scrollTop += (box.top + box.bottom - bounds.top - bounds.bottom) / 2;
      }
    };
    const fit = () => {
      const reduced = viewport && viewport.scale === 1 && viewport.height < window.innerHeight - 1;
      dialog.style.maxHeight = reduced ? `${viewport.height * 0.96}px` : "";
      dialog.style.top = reduced ? `${viewport.offsetTop + viewport.height / 2}px` : "";
      reveal();
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(reveal) : null;
    observer?.observe(panel);
    fields.addEventListener("focusin", reveal);
    fields.addEventListener("input", reveal);
    window.addEventListener("resize", fit);
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      observer?.disconnect();
      fields.removeEventListener("focusin", reveal);
      fields.removeEventListener("input", reveal);
      window.removeEventListener("resize", fit);
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      dialog.style.maxHeight = "";
      dialog.style.top = "";
    };
  }, []);
  const hasCard = contact.fields.some(({ key }) => key === "cardNumber");
  const preparation = hasCard
    ? "Préparez votre carte professionnelle et votre adresse postale."
    : contact.fields.some(({ key }) => key === "street")
      ? "Préparez votre adresse postale."
      : null;
  const heading = page === "contact"
    ? "Étape 1 sur 2 · Vos coordonnées"
    : page === "address"
      ? hasCard ? "Étape 2 sur 2 · Adresse et carte professionnelle" : "Étape 2 sur 2 · Votre adresse"
      : preparation;
  return (
    <fieldset ref={fieldset} className="v52-contact" data-step={page} onChange={onEdit}>
      <legend>
        {heading && <strong className="v52-prepare" aria-live={page ? "polite" : undefined}>{heading}</strong>}
        {leadMode() !== "live"
          ? "Utilisez des données fictives · Tous les champs sont requis"
          : heading
            ? `${visibleFields.length} champs obligatoires`
            : "Tous les champs ci-dessous sont obligatoires"}
        {page === "contact" && <> · {preparation}</>}
      </legend>
      <div className="v52-contact-grid">
        {visibleFields.map(({ key, label, type, example, max }) => {
          const id = prefix + key;
          const bad = contact.invalid === key;
          const Icon = type === "tel" ? Phone : type === "email" ? Mail : null;
          return (
            <div
              key={key}
              className={Icon || key === "street" || key === "cardNumber" ? "v52-full" : undefined}
            >
              <label htmlFor={id}>{label}</label>
              <div className={Icon ? "v52-icon-input" : undefined}>
                {Icon && <Icon aria-hidden size={18} />}
                <input
                  id={id}
                  name={key}
                  type={type}
                  required
                  maxLength={max}
                  autoComplete={
                    leadMode() === "live"
                      ? (
                          {
                            firstName: "given-name",
                            lastName: "family-name",
                            email: "email",
                            phone: "tel",
                            street: "address-line1",
                            postalCode: "postal-code",
                            city: "address-level2",
                            cardNumber: "off",
                          } as const
                        )[key]
                      : "off"
                  }
                  inputMode={key === "postalCode" ? "numeric" : type}
                  placeholder={example}
                  autoCapitalize={key === "cardNumber" ? "characters" : type === "text" ? "words" : "none"}
                  spellCheck={false}
                  value={contact.values[key]}
                  ref={(node) => {
                    contact.refs.current[key] = node;
                  }}
                  onChange={(event) => contact.update(key, event.target.value)}
                  aria-invalid={bad}
                  aria-describedby={bad ? id + "-error" : undefined}
                />
              </div>
              {bad && (
                <p role="alert" id={id + "-error"}>
                  {contact.errors[key] || "Vérifiez votre adresse e-mail."}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

function Confirmation({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div className="v52-inquiry">
      <h3 ref={heading} tabIndex={-1} role="status">
        <CircleCheck aria-hidden size={24} />
        {leadMode() === "simulate" ? "Demande simulée" : "Demande enregistrée"}
      </h3>
      {children}
      <p>
        {leadMode() === "simulate"
          ? "Aucune donnée envoyée. Aucun rappel, rendez-vous ou paiement déclenché. Aucune place réservée."
          : leadMode() === "test"
            ? "Essai enregistré sur le site. Aucune place ni visite réservée."
            : "L’école vérifiera votre demande. Aucune réservation ni paiement à cette étape."}
      </p>
      <button type="button" className="v52-submit" onClick={onDone}>
        Terminer
      </button>
    </div>
  );
}

// Distinction visible entre une simple question et une demande de place.
function Nature({ booking }: { booking: boolean }) {
  return (
    <p className="v52-nature" data-booking={booking || undefined}>
      <strong>{booking ? "Demande d’inscription" : "Demande de renseignements"}</strong>
      <span>{booking ? "Place à confirmer par l’école" : "Ne réserve pas de place"}</span>
    </p>
  );
}

type DateRequest = Extract<Inquiry, { type: "alert" }>;

function DateAlert({
  request,
  onChangeChoice,
  onDone,
}: Pick<Props, "onChangeChoice" | "onDone"> & { request: DateRequest }) {
  const { project } = request;
  const [month, setMonth] = useState(request.month);
  const [rhythm, setRhythm] = useState(project.format ?? "");
  const [sector, setSector] = useState(project.sector ?? "");
  const mobility = project.kind === "mobility";
  const [expanded, setExpanded] = useState(mobility && !project.sector);
  const contact = useContact(defaultContact);
  const [error, setError] = useState<"month" | "sector" | null>(null);
  const sectorInput = useRef<HTMLSelectElement>(null);
  const [done, setDone] = useState(false);
  const monthInput = useRef<HTMLInputElement>(null);
  const id = useId();
  const firstCard = project.kind === "initial";
  const taxi =
    project.job === "taxi" && (firstCard || project.kind === "bridge" || project.kind === "mobility");
  const validMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
  const when = validMonth ? readable(month, true) : "Prochaine session";
  const title = [kindNames[project.kind], jobs[project.job], project.premium && "Premium", taxi && sector].filter(Boolean).join(" ");
  const period = [when, rhythm && formatNames[rhythm]].filter(Boolean).join(" · ");

  useEffect(() => {
    if (error === "month" && expanded) monthInput.current?.focus();
    if (error === "sector" && expanded) sectorInput.current?.focus();
  }, [error, expanded]);

  const save = useSaveLead();
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current || done) return;
    setProblem("");
    if (monthInput.current?.validity.badInput || (month && (!validMonth || month < parisNow().slice(0, 7)))) {
      setExpanded(true);
      setError("month");
      if (expanded) monthInput.current?.focus();
      return;
    }
    if (mobility && !sector) {
      setExpanded(true);
      setError("sector");
      if (expanded) sectorInput.current?.focus();
      return;
    }
    if (!contact.validate()) return;
    locked.current = true;
    if (leadMode() !== "simulate") {
      setPending(true);
      const failure = await save(contact.values, {
        type: "alert",
        project,
        title,
        reason: "Recevoir les dates · " + period,
        details: [taxi && sector && "Secteur Taxi " + sector],
      });
      setPending(false);
      if (failure) {
        setProblem(failure);
        locked.current = false;
        return;
      }
    }
    contact.clear();
    setDone(true);
  }

  if (done)
    return (
      <Confirmation onDone={onDone}>
        <p>
          <strong>{title}</strong>
          <br />
          {period}
        </p>
      </Confirmation>
    );

  return (
    <form
      className="v52-inquiry"
      autoComplete="off"
      noValidate
      onSubmit={submit}
      aria-busy={pending}
      onChange={() => setProblem("")}
    >
      <fieldset className="v52-flow" disabled={pending}>
        <Nature booking={false} />
        <div className="v52-request-summary">
          <CalendarDays aria-hidden size={24} />
          <div>
            <strong>{title}</strong>
            <span>{period}</span>
          </div>
          <button
            type="button"
            className="v52-form-link"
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
                    <option value="distance">À distance</option>
                  </select>
                </label>
              )}
              {taxi && (
                <label>
                  {mobility ? "Secteur Taxi" : "Secteur Taxi à préparer"}
                  <select
                    value={sector}
                    ref={sectorInput}
                    required={mobility}
                    aria-invalid={error === "sector"}
                    aria-describedby={error === "sector" ? id + "-sector" : !mobility ? id + "-area" : undefined}
                    onChange={(event) => {
                      setSector(event.target.value as typeof sector);
                      if (error === "sector") setError(null);
                    }}
                  >
                    <option value="">{mobility ? "Choisir un département" : "Sans préférence"}</option>
                    <option value="75">Paris · 75</option>
                    <option value="92">Hauts-de-Seine · 92</option>
                  </select>
                  {!mobility && <small id={id + "-area"}>Le secteur de l’examen peut être différent de votre domicile.</small>}
                </label>
              )}
              <button type="button" className="v52-form-link" onClick={onChangeChoice}>
                Changer de formation
              </button>
            </div>
          )}
        </div>
        {error === "sector" && (
          <p role="alert" id={id + "-sector"}>
            Choisissez le département de mobilité souhaité.
          </p>
        )}
        {error === "month" && (
          <p role="alert" id={id + "-month"}>
            Choisissez le mois en cours ou un mois à venir.
          </p>
        )}
        <ContactFields contact={contact} />
        {problem && (
          <p role="alert" className="v52-form-error">
            {problem}
          </p>
        )}
        <button type="submit" disabled={pending}>
          <Bell aria-hidden size={19} />
          {pending ? "Enregistrement…" : "Recevoir les dates"}
        </button>
        <p className="v52-form-note">Cette demande ne réserve pas de place.</p>
        <PrivacyNote />
      </fieldset>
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
        {leadMode() !== "live" ? (
          <p>Aucun appel ni message ne sera lancé dans cet aperçu.</p>
        ) : request.type === "call" ? (
          <a className="v52-primary" href="tel:+33188750555">
            Appeler l’école
          </a>
        ) : (
          <a
            className="v52-primary"
            href="https://wa.me/33783787663"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ouvrir WhatsApp
          </a>
        )}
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
  const { selection, project } = inquiryContext(request);
  const key = [
    request.type,
    project?.kind,
    project?.premium,
    project?.job,
    project?.format,
    project?.sector,
    selection?.row.id,
    request.type === "retry" && request.exam,
    request.type === "catalogue" && request.title,
    request.type === "catalogue" && request.row?.id,
  ].join("/");
  // Une modification de créneau remonte le formulaire (nouvelle session, nouveau
  // contrôle CMA) et reprend seulement les coordonnées du même projet.
  const draftKey = selection && project
    ? [request.type, project.kind, project.job, project.sector, project.format === "online"].join("/")
    : key;
  return <ContactRequest key={key} {...props} project={project} selection={selection} draftKey={draftKey} />;
}

function ContactRequest({
  request,
  project,
  selection,
  onDone,
  onChangeChoice,
  onRefresh,
  draftRef,
  draftKey,
}: Props & { project?: Project; selection?: Selection; draftKey: string }) {
  const { type } = request;
  const [step, setStep] = useState<Step>("edit");
  const save = useSaveLead();
  const [eligible, setEligible] = useState("");
  const [days] = useState(nextDays);
  const [day, setDay] = useState(days[0]);
  const [hour, setHour] = useState("10:00");
  const [hasSlot, setHasSlot] = useState(type === "visit");
  const [registered, setRegistered] = useState(false);
  const [adviceOnly, setAdviceOnly] = useState(false);
  const [problem, setProblem] = useState("");
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const screen = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const slotId = useId();

  useEffect(() => {
    mounted.current = true;
    if (draftRef) draftRef.current = null;
    return () => {
      mounted.current = false;
    };
  }, [draftRef]);
  useEffect(() => {
    if (step === "unavailable" || adviceOnly) screen.current?.focus();
  }, [step, adviceOnly]);
  useEffect(() => {
    if (problem) screen.current?.querySelector<HTMLElement>(".v52-form-error")?.focus();
  }, [problem]);

  const exam = project?.kind === "initial" || project?.kind === "bridge";
  const bridgeCheck =
    !adviceOnly && project?.kind === "bridge" && ["place", "online", "quote", "callback"].includes(type);
  const verification = bridgeCheck && !!eligible && eligible !== "yes";
  const advice = adviceOnly || verification || type === "advice";
  const draft = draftRef?.current?.key === draftKey ? draftRef.current : null;
  const started = useRef(draft?.started ?? false);
  const reachedStep2 = useRef(draft?.reachedStep2 ?? false);
  const fields = registrationFields(type, project, advice);
  const [registrationPage, setRegistrationPage] = useState<RegistrationPage>("contact");
  const mobile = useIsMobile(fields.some(({ key }) => key === "street"));
  const page = mobile ? registrationPage : undefined;
  const contact = useContact(
    draft?.contact ?? { ...defaultContact, sector: project?.sector || "" },
    fields,
    page,
  );
  const { sector, examDate, examTime, centre } = contact.values;
  const visit = type === "visit";
  const rental = type === "rental";
  const [examError, setExamError] = useState<RentalError>();
  const examErrorId = useId();
  function examField(field: RentalError["field"]) {
    const invalid = examError?.field === field;
    return { name: field, "aria-invalid": invalid, "aria-describedby": invalid ? examErrorId : undefined };
  }
  const withCall = offersCall.has(type) || advice;
  const slot = hasSlot && (withCall || visit) ? day + "T" + hour : "";
  const target = advice ? undefined : selection;
  const extra = !advice && request.type === "catalogue" ? request : undefined;
  const row = target?.row ?? extra?.row;
  const duration = row && (project?.kind === "initial" || project?.kind === "bridge" ||
    project?.kind === "mobility" || row.formations.category === "tpmr")
    ? courseDuration(row, project?.sector) : undefined;
  const cutoff = target && deadline(target.row);
  const reason = timing(target, slot || parisNow());
  const area = project?.job === "taxi" && exam && !advice && ["online", "place"].includes(type);
  const online = project?.format === "online" || type === "online";
  const showPrice = !advice && ["online", "place", "rental"].includes(type);
  const price = target?.project.premium && showPrice
    ? rates.initialePremium + " €"
    : row && (showPrice || extra) ? publicPrice(row) : project && showPrice ? amount(project) + " €" : "";
  const action = advice ? actions.advice : actions[type as keyof typeof actions];
  // Première saisie des coordonnées, même si le candidat corrige ensuite la date.
  const startRegistration = () => {
    if (started.current || advice || (type !== "place" && type !== "online")) return;
    started.current = true;
    try {
      analytics.trackPreRegistrationStart(inquiryLabel(type, project) + " - " + storefront);
    } catch {
      /* La saisie doit rester possible même si la mesure d’audience est bloquée. */
    }
  };
  const change = () => {
    if (draftRef && !advice) {
      draftRef.current = {
        key: draftKey, contact: contact.values, started: started.current, reachedStep2: reachedStep2.current,
      };
    }
    onChangeChoice();
  };
  const general = () => {
    contact.clearRegistration();
    setAdviceOnly(true);
    setRegistered(false);
    setHasSlot(false);
    setProblem("");
    setStep("edit");
  };

  function validation() {
    const now = parisNow();
    if (bridgeCheck && !eligible) return "Indiquez si vous avez réussi l’écrit.";
    if (slot && slot <= now) return "Choisissez un créneau à venir.";
    const limit = timing(target, slot || now);
    if (limit === "started")
      return "La formation aura déjà commencé. Changez de créneau ou demandez un conseil.";
    if (limit === "closed" && !registered)
      return "Confirmez votre dossier ou choisissez un conseil sans réservation.";
    return "";
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current || step !== "edit") return;
    if (rental) {
      const issue = rentalError(examDate, examTime, centre);
      setExamError(issue);
      if (issue) {
        setProblem("");
        screen.current?.querySelector<HTMLInputElement>(`input[name="${issue.field}"]`)?.focus();
        return;
      }
    }
    const error = validation();
    setProblem(error);
    if (error) return;
    // Les coordonnées ont pu être modifiées en passant par la vue ordinateur.
    if (page === "address" && !contact.validate(mobileContactFields)) {
      setRegistrationPage("contact");
      return;
    }
    if (!contact.validate()) return;
    // Continuer ouvre la deuxième étape sans enregistrer la demande ni déclencher de conversion.
    if (page === "contact") {
      setRegistrationPage("address");
      if (!reachedStep2.current) {
        reachedStep2.current = true;
        try {
          analytics.trackPreRegistrationStep2(inquiryLabel(type, project) + " - " + storefront);
        } catch {
          /* Une mesure bloquée ne doit pas interrompre la saisie. */
        }
      }
      return;
    }
    locked.current = true;
    if (row) {
      setPending(true);
      try {
        const [fresh] = await fetchPublicSessions({ id: row.id });
        if (!mounted.current) return;
        const changed = validation();
        if (changed) {
          locked.current = false;
          setProblem(changed);
          return;
        }
        if (
          !fresh ||
          !isSameOffer(row, fresh) ||
          (target && !compatible(fresh, target.project)) ||
          // Les formations complémentaires n'ont pas d'examen T3P.
          // Une session T3P ne doit jamais passer par cette voie.
          (target ? !canRequest(fresh, target.registered || registered) : !!sessionProject(fresh) || !upcoming(fresh, new Date()))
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
    if (leadMode() !== "simulate") {
      setPending(true);
      const department = area ? sector : project?.sector;
      const failure = await save(contact.values, {
        type: advice ? "advice" : type,
        project,
        title: project ? labelFor(project) : type === "callback" ? "Rappel général" : subject,
        reason: [
          advice ? "Demander conseil" : inquiryTitles[type],
          slot &&
            (visit ? "Visite souhaitée" : "Rappel souhaité") +
              " le " +
              readable(day) +
              " à " +
              hour +
              " (Paris)",
          request.type === "retry" && (request.exam === "theory" ? "Théorie" : "Pratique"),
        ]
          .filter(Boolean)
          .join(" · "),
        sessionId: row?.id,
        details: [
          row && formatSessionPeriod(row.start_date, row.end_date) + " · " + publicHours(row),
          duration && "Durée de formation " + duration,
          extra?.summary,
          target && (target.registered || registered) && "Dossier CMA déclaré validé par le candidat",
          department && "Secteur Taxi " + department,
          bridgeCheck &&
            "Écrit d’un autre métier déclaré " +
              (eligible === "yes" ? "réussi" : eligible === "no" ? "non obtenu" : "à vérifier"),
          advice && "Conseil uniquement, sans inscription",
          rental && "Convocation le " + readable(examDate) + " à " + examTime + " · " + centre.trim(),
          price && "Prix affiché " + price,
          type === "quote" && !advice && "Conduite et véhicule pour le premier passage pratique",
          ...contact.registrationNotes(),
        ],
      });
      if (!mounted.current) return;
      setPending(false);
      if (failure === sessionUnavailable) {
        locked.current = false;
        setStep("unavailable");
        onRefresh();
        return;
      }
      if (failure) {
        setProblem(failure);
        locked.current = false;
        return;
      }
    }
    if (draftRef) draftRef.current = null;
    contact.clear();
    setStep("done");
  }

  const subject = visit
    ? "École T3P · Montrouge"
    : advice
      ? "Conseil sans inscription"
      : type === "revision"
        ? "Révisions sur T3P Campus"
        : project
          ? project.kind === "mobility" ? "Mobilité Taxi" : labelFor(project)
          : extra?.title ?? "Parlons de votre projet";
  const SummaryIcon = visit
    ? MapPin
    : rental
      ? KeyRound
      : target
        ? CalendarDays
        : withCall
          ? PhoneCall
          : GraduationCap;
  const summary = (
    <div className="v52-request-summary">
      <SummaryIcon aria-hidden size={22} />
      <div>
        <strong>
          {subject}
          {price && " · " + price}
        </strong>
        {project?.kind === "mobility" && project.sector && (
          <span>{project.sector === "75" ? "Paris · 75" : "Hauts-de-Seine · 92"}</span>
        )}
        {extra?.summary && <span>{extra.summary}</span>}
        {row && (
          <span>
            {formatSessionPeriod(row.start_date, row.end_date)} ·{" "}
            <span className="v53-hours">{publicHours(row)}</span>
            {duration && <> · {duration}</>}
          </span>
        )}
        {step === "done" && area && sector && (
          <span>{sector === "75" ? "Paris · 75" : "Hauts-de-Seine · 92"}</span>
        )}
        {step === "done" && rental && examDate && (
          <span>
            {readable(examDate)} à {examTime} · {centre}
          </span>
        )}
        {visit && <span>3 rue Corneille, 92120 Montrouge</span>}
        {visit && project && <span>{project.kind === "mobility" ? "Mobilité Taxi" : labelFor(project)}</span>}
        {type === "revision" && <span>{campus.prixAcces} € pour {campus.dureeAccesMois} mois, sans inscription à l’examen.</span>}
        {type === "quote" && !advice && <span>Conduite et véhicule pour le premier passage pratique</span>}
        {request.type === "retry" && (
          <span>{request.exam === "theory" ? "Repasser la théorie" : "Repasser la pratique"}</span>
        )}
        {verification && <span>L’école vérifiera votre admissibilité avec vous.</span>}
        {type === "callback" && !project && (
          <span>Un conseiller vous rappelle pour répondre à vos questions.</span>
        )}
        {step === "done" && slot && (
          <span>
            {visit ? "Visite souhaitée" : "Rappel souhaité"} · {readable(day)} à {hour}
          </span>
        )}
      </div>
      {step === "edit" && !advice && (row || type === "online") && (
        <button type="button" className="v52-form-link" onClick={change}>
          Modifier
        </button>
      )}
    </div>
  );

  if (step === "unavailable")
    return (
      <div className="v52-inquiry" ref={screen} tabIndex={-1}>
        <h3 role="alert">{sessionUnavailable}</h3>
        <p>Le planning a changé. Votre choix n’a pas été remplacé.</p>
        <button type="button" className="v52-submit" onClick={change}>
          Revoir les dates
        </button>
        <button type="button" onClick={general}>
          Demander un rappel général
        </button>
      </div>
    );
  if (step === "done") return <Confirmation onDone={onDone}>{summary}</Confirmation>;

  const note = advice
    ? "Cette demande ne vaut pas inscription."
    : visit
      ? "La visite reste à confirmer par l’école."
      : type === "place" || !!extra?.row
        ? "L’école confirme votre place après vérification."
        : rental
          ? "La location reste à confirmer par l’école."
          : type === "online"
            ? "Aucun paiement ni inscription à cette étape."
            : type === "quote"
              ? "Demande de devis sans engagement."
              : type === "callback" || type === "catalogue"
                ? "Une demande de rappel ne réserve pas de place."
                : "";
  const sectorField = area && (
    <label>
      Secteur Taxi à préparer
      <select value={sector} aria-describedby={slotId + "-sector"} onChange={(event) => contact.update("sector", event.target.value)}>
        <option value="">À préciser avec l’école</option>
        <option value="75">Paris · 75</option>
        <option value="92">Hauts-de-Seine · 92{online && " · à confirmer"}</option>
      </select>
      <small id={slotId + "-sector"}>Vérifiez le secteur de l’examen. Il peut être différent de votre domicile.</small>
    </label>
  );
  const submitButton = (
    <button type="submit" disabled={pending}>
      {withCall ? <PhoneCall aria-hidden size={18} /> : <ArrowRight aria-hidden size={19} />}
      {pending ? "Vérification en cours…" : action}
    </button>
  );
  return (
    <div className="v52-inquiry" ref={screen} tabIndex={-1}>
      <form
        noValidate
        onSubmit={submit}
        autoComplete="off"
        onChange={() => {
          setProblem("");
          if (examError) setExamError(undefined);
        }}
        aria-busy={pending}
      >
        <fieldset className="v52-flow" data-registration={page} disabled={pending}>
          {rental ? (
            <p className="v52-nature" data-booking>
              <strong>Demande de disponibilité</strong>
              <span>Sans paiement ni réservation immédiate</span>
            </p>
          ) : <Nature booking={!advice && (type === "place" || type === "online" || !!extra?.row)} />}
          {summary}
          {cutoff && !reason && (
            <p className="v52-deadline">
              {target?.registered
                ? "Dossier CMA déclaré validé."
                : "Clôture CMA le " + readable(cutoff) + " à midi."}
            </p>
          )}
          {request.type === "retry" && (
            <p className="v52-info">
              {request.exam === "theory"
                ? "Retour en cours inclus après l’échec à la théorie."
                : "Véhicule fourni au deuxième passage après l’échec à la pratique."}{" "}
              Les nouveaux frais CMA restent à votre charge.
            </p>
          )}
          {type === "online" && !advice && (
            <p className="v52-info">Frais du premier examen inclus. Conduite et véhicule sur devis.</p>
          )}
          {bridgeCheck && (
            <label>
              Avez-vous réussi l’écrit d’un autre métier T3P ?
              <select
                required
                value={eligible}
                onChange={(event) => {
                  setEligible(event.target.value);
                  setRegistered(false);
                  setHasSlot(false);
                }}
              >
                <option value="">Choisir une réponse</option>
                <option value="yes">Oui, à vérifier avec l’école</option>
                <option value="no">Non</option>
                <option value="unknown">Je ne sais pas</option>
              </select>
            </label>
          )}
          {!page && sectorField}
          {rental && (
            <>
              <p className="v52-info">Recopiez les informations de votre convocation, à l’heure de Paris.</p>
              <div className="v52-inquiry-slots">
                <label>
                  Date de l’examen
                  <input
                    {...examField("examDate")}
                    type="date"
                    min={parisNow().slice(0, 10)}
                    value={examDate}
                    required
                    onChange={(e) => contact.update("examDate", e.target.value)}
                  />
                </label>
                <label>
                  Heure de convocation
                  <input
                    {...examField("examTime")}
                    type="time"
                    value={examTime}
                    required
                    onChange={(e) => contact.update("examTime", e.target.value)}
                  />
                </label>
              </div>
              <label>
                Centre d’examen
                <input
                  {...examField("centre")}
                  type="text"
                  maxLength={72}
                  value={centre}
                  required
                  onChange={(e) => contact.update("centre", e.target.value)}
                />
              </label>
              {examError && <p id={examErrorId} role="alert">{examError.message}</p>}
            </>
          )}
          {withCall && (
            <button
              type="button"
              className="v52-slot-toggle"
              aria-expanded={hasSlot}
              aria-controls={slotId}
              onClick={() => {
                setHasSlot(!hasSlot);
                setRegistered(false);
                setProblem("");
              }}
            >
              <Clock3 size={18} aria-hidden />
              {hasSlot ? "Sans préférence horaire" : "Choisir un créneau"}
              {!hasSlot && <span aria-hidden>Facultatif</span>}
            </button>
          )}
          {(withCall || visit) && (
            <div hidden={!slot} id={slotId}>
              {slot && (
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
              )}
            </div>
          )}
          {reason && (
            <div className="v52-retry" aria-live="polite">
              {reason === "closed" ? (
                <>
                  <p>{slot ? "Le rappel intervient après la clôture CMA." : "La clôture CMA est passée."}</p>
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
          <ContactFields contact={contact} onEdit={startRegistration} />
          {page === "address" && sectorField}
          {problem && (
            <p role="alert" className="v52-form-error" tabIndex={-1}>
              {problem}
            </p>
          )}
          {page === "contact" ? (
            <button type="submit" disabled={pending}>
              Continuer <ArrowRight aria-hidden size={19} />
            </button>
          ) : page === "address" ? (
            <div className="v52-registration-actions">
              <button
                type="button"
                onClick={() => {
                  setProblem("");
                  setRegistrationPage("contact");
                }}
              >
                <ArrowLeft aria-hidden size={18} /> Retour
              </button>
              {submitButton}
            </div>
          ) : submitButton}
          {note && <p className="v52-form-note">{note}</p>}
          <PrivacyNote />
          {problem && row && (
            <button type="button" onClick={change}>
              Revoir les dates
            </button>
          )}
        </fieldset>
      </form>
    </div>
  );
}
