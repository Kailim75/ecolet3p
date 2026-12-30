import MobileHelp from "@/components/layout/MobileHelp";
import { memo, lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Clock3, MapPin, PhoneCall } from "lucide-react";
import SiteHeader from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import RenewalContent, { courseSchema } from "@/components/formations/RenewalContent";
import MobilityContent from "./MobilityContent";
import { CourseDockPrice } from "./CourseOverview";
import { mobilityInfo, mobilitySchedule, validMobilityDate, type Sector } from "@/course/mobilitySchedule";
import { mobilitySchema } from "@/data/mobility";
import { validRenewalDate } from "@/components/formations/renewalDates";
import { renewalSchedule, period } from "@/course/renewalSchedule";
import { activeProject } from "@/components/formations/courseLinks";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import ContactLink from "@/components/preview52/ContactLink";
import { usePublicSchedule } from "@/hooks/usePublicSchedule";
import { publicHours, publicLocation, spotsLeft, type PublicSession } from "@/lib/publicSessions";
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

// Navigation interne dans l’application et aperçu de l’éditeur.
export default function ContinueFormationTemplate({ job, sector }: { job: Job; sector?: never } | { job: "taxi"; sector: Sector }) {
  const renewal = renewalInfo(job);
  const mobility = sector && mobilityInfo(sector);
  const { path, category, price } = mobility || renewal;
  const offerId = mobility ? mobility.offerId : category;
  const seo = pages[path];
  const schema = sector ? mobilitySchema(sector) : courseSchema(job);
  const payment = almaOffers.find(o => o.id === offerId && o.amountCents === price * 100);
  const { search, hash } = useLocation();
  const project = activeProject(path, "");
  const { status, rows, onRetry } = usePublicSchedule(category);
  const [interactive, setInteractive] = useState(false);
  useEffect(() => setInteractive(true), []);
  // En navigation React, le planning et les polices peuvent arriver après
  // ScrollToHash. Respecter tout geste de l’élève pendant ce premier chargement.
  const aligned = useRef(false);
  useEffect(() => {
    if (!sector || !/^#(sessions|tarifs|programme|acces|questions)$/.test(hash)) return;
    aligned.current = false;
    const controller = new AbortController();
    const cancel = () => { aligned.current = true; };
    for (const type of ["pointerdown", "wheel", "keydown", "touchstart"])
      window.addEventListener(type, cancel, { signal: controller.signal, passive: true });
    return () => controller.abort();
  }, [sector, hash]);
  useEffect(() => {
    if (!sector || !interactive || status === "loading" || aligned.current ||
        !/^#(sessions|tarifs|programme|acces|questions)$/.test(hash)) return;
    let active = true;
    void Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
      if (!active || aligned.current) return;
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
      aligned.current = true;
    }));
    return () => { active = false; };
  }, [hash, interactive, sector, status]);
  const [dialog, setDialog] = useState<PublicSession | "alert" | "payment" | null>(null);
  const { sessions, next, unavailable, action } = sector
    ? mobilitySchedule(sector, rows, status) : renewalSchedule(job, rows, status);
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
  const request = (row?: PublicSession) => {
    if (row && spotsLeft(row) && (sector ? validMobilityDate(row, sector) : validRenewalDate(row, category))) setDialog(row);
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
  const content = {
    search, schedule: interactive ? dates : undefined, callBack: interactive ? callback : undefined,
    contact: interactive ? contact : undefined,
    payment: interactive && payment ? <button className="vr-link" onClick={() => setDialog("payment")}>Simuler les échéances Alma <ArrowRight size={16} aria-hidden /></button> : undefined,
  };
  return <>
    <DynamicSEOHead pageUrl={path} defaultTitle={seo.title} defaultDescription={seo.description} canonicalUrl={schema.url}>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    {sector ? <MobilityContent sector={sector} {...content} /> : <RenewalContent job={job} {...content} />}
    {interactive && !dialog && <nav aria-label="Actions rapides" className={inView ? "vr-dock vr-inview" : "vr-dock"}>
      <CourseDockPrice price={price} />
      <MobileHelp>
        <ContactLink channel="call" project={project} onPreview={preview} />
        <ContactLink channel="whatsapp" project={project} onPreview={preview} />
        <CallbackLink className="vr-cb" project={project}><PhoneCall size={19} aria-hidden /><span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span></CallbackLink>
      </MobileHelp>
      {status === "loading" ? <a href="#sessions" className="vr-go">Les dates</a> : next && sessions.length > 1 ?
        <a href="#sessions" className="vr-go">Choisir une date</a> : button(next)}
    </nav>}
    {dialog && <Suspense fallback={<p role="status" className="vr-loading">Ouverture du formulaire…</p>}>
      {dialog === "payment" && payment ? <AlmaCheckout product={{ offerId, formationTitle: payment.title, price }}
        count={4} onClose={() => setDialog(null)} /> :
        <StepPreRegistrationForm isOpen onClose={() => setDialog(null)} category={category}
          offerId={mobility?.offerId} formationTitle={mobility?.title ?? `Formation continue ${renewal.card}`} explicitOffer initialAlert={dialog === "alert"}
          initialSession={typeof dialog === "object" ? dialog : undefined} />}
    </Suspense>}
  </>;
}
