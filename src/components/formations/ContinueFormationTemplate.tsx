import { memo, lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Clock3, MapPin, PhoneCall } from "lucide-react";
import SiteHeader from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import RenewalContent, { courseSchema } from "@/components/formations/RenewalContent";
import { validRenewalDate } from "@/components/formations/renewalDates";
import { orderSessions, catalogueOffer } from "@/components/formations/catalogueOffer";
import { activeProject } from "@/components/formations/courseLinks";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import ContactLink from "@/components/preview52/ContactLink";
import { usePublicSchedule } from "@/hooks/usePublicSchedule";
import { publicHours, publicLocation, spotsLeft, type PublicSession } from "@/lib/publicSessions";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import pages from "@/data/seoPages.json";
import { renewalInfo } from "@/data/renewals";
import type { Job } from "../preview52/types";
import { almaOffers } from "@/lib/almaValidation";
import "@/components/preview52/fonts.css";
import "./Renewal.css";

// Le menu ne dépend ni du planning ni de la position de défilement.
const Header = memo(SiteHeader);
const StepPreRegistrationForm = lazy(() => import("@/components/formations/StepPreRegistrationForm"));
const AlmaCheckout = lazy(() => import("@/components/formations/AlmaCheckout"));
const preview = () => {
  import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé.")).catch(() => {});
};

function period(row: PublicSession) {
  const text = formatSessionPeriod(row.start_date, row.end_date);
  const twoDays = row.end_date && Date.parse(row.end_date) - Date.parse(row.start_date) === 86400000;
  return twoDays ? text.replace(/^du /, "").replace(" au ", " et ") : text.replace(/^du /, "Du ");
}

// En accès direct, rattacher React à la fiche déjà générée, y compris sans réseau.
export default function ContinueFormationTemplate({ job }: { job: Job }) {
  const { path, category, price, card } = renewalInfo(job);
  const seo = pages[path];
  const schema = courseSchema(job);
  const offer = catalogueOffer({ category });
  const payment = almaOffers.find(o => o.id === category && o.amountCents === price * 100);
  const { search } = useLocation();
  const project = activeProject(path, "");
  const { status, rows, onRetry } = usePublicSchedule(category);
  const [interactive, setInteractive] = useState(false);
  useEffect(() => setInteractive(true), []);
  const [dialog, setDialog] = useState<PublicSession | "alert" | "payment" | null>(null);
  const intended = orderSessions(rows, new Date(), offer);
  const sessions = intended.filter(row => validRenewalDate(row, category));
  const next = sessions.find(row => spotsLeft(row) > 0);
  const unavailable = status === "error" || intended.some(r =>
    r.web_mode === "distance" || (r.price_override ?? r.formations.price) !== price);
  // Un seul bouton de demande visible quand la session est déjà à portée de pouce.
  const [inView, setInView] = useState(false);
  useEffect(() => {
    // Le lien téléphonique du HTML initial est remplacé dès l’activation.
    // Ne jamais masquer le raccourci des dates à cause de cet ancien élément.
    if (!interactive || status === "loading") {
      setInView(false);
      return;
    }
    const target = document.querySelector("#sessions .vr-go");
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.99),
      { rootMargin: "-78px 0px -70px", threshold: [0, 0.99, 1] });
    observer.observe(target);
    return () => observer.disconnect();
  }, [interactive, status, next?.id, sessions.length, unavailable]);
  const action = next ? "Demander une place" : unavailable ? "Vérifier les dates" : "Recevoir les prochaines dates";
  const request = (row?: PublicSession) => {
    if (row && validRenewalDate(row, category) && spotsLeft(row)) setDialog(row);
    else if (row || unavailable) onRetry();
    else setDialog("alert");
  };
  const button = (row?: PublicSession) => <button className="vr-go" onClick={() => request(row)}>
    {row ? "Demander une place" : action}<ArrowRight size={19} aria-hidden />
  </button>;
  const callback = <CallbackLink project={project} className="vr-link">Être rappelé</CallbackLink>;
  const contact = <ContactLink channel="call" header project={project} onPreview={preview} />;
  const dates = <>
    {sessions.map(row => {
      const remaining = spotsLeft(row);
      return <article className="vr-book" key={row.id}>
        <div className="vr-date">
          <span className="vr-label">{row === next ? "Prochaine session" : "Session"}</span>
          <h2>{period(row)}</h2>
          <span className={remaining ? "vr-available" : "vr-full"}>{remaining
            ? remaining === 1 ? "1 place disponible" : remaining + " places disponibles"
            : "Session complète"}</span>
        </div>
        <div className="vr-time">
          <p><Clock3 size={18} aria-hidden />{publicHours(row).replace(/0?(\d{1,2}):(\d{2})/g, "$1 h $2").replace(/\s*\/\s*/, " et ")}</p>
          <p><MapPin size={18} aria-hidden />{publicLocation(row)}</p>
        </div>
        {remaining > 0 && <div className="vr-action">{button(row)}<p>Sans paiement · Place à confirmer</p></div>}
      </article>;
    })}
    {status === "loading" && <div role="status" className="vr-book vr-status">
      <p>Vérification des places disponibles…</p>{contact}
    </div>}
    {status !== "loading" && !next && <div className="vr-book vr-status">
      <div role="status"><h2>{unavailable ? "Planning à vérifier" : sessions.length ? "Recevez les dates suivantes" : "Aucune session publiée pour le moment."}</h2>
        <p>{unavailable ? "Réessayez ou appelez l’école pour vérifier les dates et le tarif." : "L’école vous prévient dès qu’une nouvelle date est disponible."}</p>
        {unavailable && contact}
      </div>
      {button()}
    </div>}
    {next && unavailable && <p>Pour les autres dates, vérifiez les conditions auprès de l’école. {callback}</p>}
    {next && !unavailable && <div className="vr-alternate"><button onClick={() => setDialog("alert")}>Recevoir les prochaines dates</button>{callback}</div>}
  </>;
  return <>
    <DynamicSEOHead pageUrl={path} defaultTitle={seo.title} defaultDescription={seo.description} canonicalUrl={schema.url}>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <RenewalContent job={job} search={search} schedule={interactive ? dates : undefined} callBack={interactive ? callback : undefined}
      contact={interactive ? contact : undefined}
      payment={interactive && payment ? <button className="vr-link" onClick={() => setDialog("payment")}>Payer en 4 fois avec Alma <ArrowRight size={16} aria-hidden /></button> : undefined} />
    {interactive && !dialog && <nav aria-label="Actions rapides" className={inView ? "vr-dock vr-inview" : "vr-dock"}>
      <ContactLink channel="call" project={project} onPreview={preview} />
      <ContactLink channel="whatsapp" project={project} onPreview={preview} />
      <CallbackLink className="vr-cb" project={project}><PhoneCall size={19} aria-hidden /><span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span></CallbackLink>
      {status === "loading" ? <a href="#sessions" className="vr-go">Les dates</a> : next && sessions.length > 1 ?
        <a href="#sessions" className="vr-go">Choisir une date</a> : button(next)}
    </nav>}
    {dialog && <Suspense fallback={<p role="status" className="vr-loading">Ouverture du formulaire…</p>}>
      {dialog === "payment" && payment ? <AlmaCheckout product={{ offerId: category, formationTitle: payment.title, price }}
        count={4} onClose={() => setDialog(null)} /> :
        <StepPreRegistrationForm isOpen onClose={() => setDialog(null)} category={category}
          formationTitle={`Formation continue ${card}`} quickRenewal initialAlert={dialog === "alert"}
          initialSession={typeof dialog === "object" ? dialog : undefined} />}
    </Suspense>}
  </>;
}
