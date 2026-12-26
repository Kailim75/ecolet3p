import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, CheckCircle } from "lucide-react";
import { useLeadAttempt } from "@/hooks/useLeadAttempt";
import { isSitePreview } from "@/lib/sitePreview";
import { isValidEmail, isValidFrenchPhone, MESSAGE_EMAIL_INVALIDE, MESSAGE_TELEPHONE_INVALIDE } from "@/lib/formValidation";
import { withCampaign } from "../formations/courseLinks";
import type { ContactRecord, saveContact } from "./saveContact";
import prices from "@/data/tarifs.json";

const practice = "pratique-en-ligne";
const individual = "accompagnement-individuel";
const individualPrice = prices.accompagnementIndividuel + " €";
const individualMessage = "Je souhaite bénéficier de l’accompagnement administratif individuel à " + individualPrice + ".";
const choices = [
  ["taxi", "Taxi", prices.initiale + " €"],
  ["vtc", "VTC", prices.initiale + " €"],
  ["vmdtr", "Moto-taxi", prices.initiale + " €"],
  ["continue", "Formation continue", prices.continueVTC + " à " + Math.max(prices.continueTaxi, prices.continueVMDTR) + " €"],
  ["passerelle", "Passerelle", prices.passerelle + " €"],
  ["mobilite-taxi", "Mobilité Taxi", prices.mobiliteGeographique + " €"],
  ["recup-points", "Récupération de points", prices.recuperationPoints + " €"],
  [individual, "Accompagnement administratif individuel", individualPrice],
  [practice, "Pratique après formation en ligne", "Sur devis"],
] as const;
const fields = [
  ["lastName", "Nom", "family-name", "text", "Dupont", 70],
  ["firstName", "Prénom", "given-name", "text", "Camille", 70],
  ["phone", "Téléphone", "tel", "tel", "06 39 98 00 01", 24],
  ["email", "Adresse e-mail", "email", "email", "camille@example.com", 254],
] as const;

function contactDefaults(search: string) {
  const params = new URLSearchParams(search);
  const subject = choices.find(([id]) => id === params.get("projet"))?.[0] ?? "";
  const vehicle = params.get("metier");
  const job = vehicle === "taxi" ? "Taxi" : vehicle === "vtc" ? "VTC" : vehicle === "vmdtr" ? "Moto-taxi" : "";
  const message = subject === individual ? individualMessage : subject === practice && job
    ? "Examen " + job + " · Je souhaite un devis pour la conduite et le véhicule du premier passage." : "";
  return { subject, message };
}

type Errors = Partial<Record<typeof fields[number][0] | "consent", string>>;
interface Props {
  search?: string;
  save?: typeof saveContact;
  onError?: (message: string) => void;
  prerender?: boolean;
}

export default function ContactForm({ search = "", save, onError, prerender = false }: Props) {
  // En accès direct, le premier rendu reprend exactement le HTML neutre.
  // Les champs ne sont activés qu’une fois la soumission gérée côté client.
  const [ready, setReady] = useState(!prerender);
  const [defaults] = useState(() => contactDefaults(search));
  const [subject, setSubject] = useState<string>(prerender ? "" : defaults.subject);
  const [message, setMessage] = useState(prerender ? "" : defaults.message);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const locked = useRef(false);
  const attempt = useLeadAttempt();
  const status = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorSummary = useRef<HTMLParagraphElement>(null);
  const focusHeading = useRef(false);
  const preview = ready && isSitePreview();
  const quote = subject === practice;
  const price = choices.find(([id]) => id === subject)?.[2];

  useEffect(() => {
    if (!prerender) return;
    setSubject(defaults.subject);
    setMessage(defaults.message);
    setReady(true);
  }, [defaults, prerender]);

  useEffect(() => {
    if (sent) status.current?.focus();
    else if (focusHeading.current) {
      focusHeading.current = false;
      heading.current?.focus();
    }
  }, [sent, quote]);
  useEffect(() => {
    if (failure) errorSummary.current?.focus();
  }, [failure]);

  function select(id: string) {
    if (quote || id === practice) focusHeading.current = true;
    const next = id === subject ? "" : id;
    if (!message || (quote && message === defaults.message) || (subject === individual && message === individualMessage)) {
      setMessage(next === individual ? individualMessage : "");
    }
    setSubject(next);
    setFailure("");
  }

  function clear(field: keyof Errors) {
    if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined }));
    if (failure) setFailure("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || locked.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const firstName = text("firstName").replace(/\s+/g, " ");
    const lastName = text("lastName").replace(/\s+/g, " ");
    const phone = text("phone");
    const email = text("email");
    const invalid: Errors = {};
    if (!lastName) invalid.lastName = "Indiquez votre nom.";
    if (!firstName) invalid.firstName = "Indiquez votre prénom.";
    if (!isValidFrenchPhone(phone)) invalid.phone = phone ? MESSAGE_TELEPHONE_INVALIDE : "Indiquez votre téléphone.";
    if (!isValidEmail(email)) invalid.email = email ? MESSAGE_EMAIL_INVALIDE : "Indiquez votre adresse e-mail.";
    if (!data.has("consent")) invalid.consent = "Votre accord est nécessaire pour traiter la demande.";
    setErrors(invalid);
    setFailure("");
    const first = Object.keys(invalid)[0];
    if (first) {
      form.querySelector<HTMLInputElement>("#" + first)?.focus();
      return;
    }
    locked.current = true;
    if (preview) {
      setSent(true);
      return;
    }

    const record: ContactRecord = {
      full_name: firstName + (firstName.includes(" ") ? " · " : " ") + lastName,
      email, phone,
      formation: quote ? "Devis de conduite et véhicule du premier passage · Formation en ligne"
        : subject === individual ? "Accompagnement administratif individuel · " + individualPrice : subject || null,
      message: text("message") || null,
      status: "new",
    };
    setPending(true);
    let response: Awaited<ReturnType<typeof saveContact>>;
    try {
      response = save ? await save(attempt.idFor(record), record, firstName, lastName) : "failed";
    } catch {
      response = "failed";
    }
    setPending(false);
    if (response === "saved") {
      attempt.complete();
      setSent(true);
      return;
    }
    locked.current = false;
    const problem = response === "duplicate"
      ? "Cette demande semble déjà enregistrée. Appelez le 01 88 75 05 55 pour la vérifier."
      : "Envoi impossible. Vos informations sont conservées sur cette page. Réessayez ou appelez le 01 88 75 05 55.";
    setFailure(problem);
    onError?.(problem);
  }

  function restart() {
    locked.current = false;
    focusHeading.current = true;
    setMessage("");
    setSubject("");
    setErrors({});
    setFailure("");
    setSent(false);
  }

  if (sent) return <div className="ct-success">
    <div role="status" tabIndex={-1} ref={status}>
      <CheckCircle size={32} aria-hidden />
      <h2>{preview ? "Demande simulée" : "Demande envoyée avec succès"}</h2>
      <p>{preview ? "Aucune donnée envoyée. L’école ne vous rappellera pas pour cet essai."
        : quote ? "L’équipe vous recontactera pour le devis de conduite et de véhicule du premier passage."
          : "L’équipe vous recontactera pendant les horaires d’ouverture."}</p>
    </div>
    <button className="vr-link" type="button" onClick={restart}>Envoyer une autre demande</button>
  </div>;

  return <form onSubmit={submit} method="post" noValidate aria-busy={pending} aria-labelledby="titre-demande">
    <fieldset disabled={pending || !ready}>
      <div className="ct-columns">
        <div className="ct-intent">
          <p className="vr-eyebrow">Écrire à l’école</p>
          <h2 id="titre-demande" ref={heading} tabIndex={-1}>{quote ? "Devis pour la pratique" : "Parlez-nous de votre projet"}</h2>
          {quote ? <>
            <p><strong>Formation en ligne · Premier passage</strong></p>
            <p>Pour un devis de conduite et de véhicule d’examen, précisez le métier, la date et le centre d’examen si vous les connaissez.</p>
            <button type="button" className="vr-link" onClick={() => select("")}>Changer de demande</button>
          </> : <fieldset className="ct-choice">
            <legend>Formation recherchée <span>(facultative)</span></legend>
            <div>{choices.map(([id, label]) => <button key={id} type="button" data-project={id}
              aria-pressed={subject === id} onClick={() => select(id)}>
              {subject === id && <Check size={16} aria-hidden />}{label}
            </button>)}</div>
            <p aria-live="polite">{price && <>Tarif indicatif · <strong>{price}</strong></>}</p>
          </fieldset>}
        </div>
        <div className="ct-fields">
          <p className="ct-intro">{preview ? "Essai sans envoi. Coordonnées fictives uniquement." : "Les champs marqués d’un * sont obligatoires."}</p>
          {fields.map(([name, label, completion, type, placeholder, max]) => <div key={name}>
            <label htmlFor={name}>{label} *</label>
            <input id={name} type={type} name={name} maxLength={max} autoComplete={preview || !ready ? "off" : completion}
              placeholder={placeholder} required onChange={() => clear(name)} aria-invalid={Boolean(errors[name])}
              aria-describedby={errors[name] ? name + "-error" : undefined} />
            {errors[name] && <p role="alert" id={name + "-error"}>{errors[name]}</p>}
          </div>)}
          <div className="ct-wide">
            <label htmlFor="message">Votre message <span>(facultatif)</span></label>
            <textarea name="message" id="message" rows={4} maxLength={1600} value={message}
              placeholder={quote ? "Métier, date et centre d’examen…" : "Votre question, vos disponibilités…"}
              onFocus={({ currentTarget }) => {
                if (currentTarget.getBoundingClientRect().bottom > window.innerHeight)
                  currentTarget.scrollIntoView({ block: "center", behavior: "instant" });
              }}
              onChange={event => { setMessage(event.target.value); setFailure(""); }} />
          </div>
          <div className="ct-wide">
            <div className="ct-consent">
              <input id="consent" name="consent" type="checkbox" required onChange={() => clear("consent")}
                aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? "consent-error" : undefined} />
              <label htmlFor="consent">J’accepte que l’École T3P utilise mes coordonnées pour traiter ma demande et me recontacter.&nbsp;*</label>
            </div>
            {errors.consent && <p id="consent-error" role="alert">{errors.consent}</p>}
          </div>
          {failure && <p ref={errorSummary} className="ct-wide ct-error" role="alert" tabIndex={-1}>{failure}</p>}
          <div className="ct-send ct-wide">
            <a href={withCampaign("/politique-de-confidentialite", ready ? search : "")}>Données personnelles</a>
            <button className="vr-go" type="submit" disabled={pending || !ready}>
              {pending ? "Envoi en cours…" : preview ? "Simuler ma demande" : "Envoyer ma demande"} <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </fieldset>
  </form>;
}
