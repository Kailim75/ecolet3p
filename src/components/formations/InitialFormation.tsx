import MobileHelp from "@/components/layout/MobileHelp";
import { lazy, memo, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Clock3, MapPin, PhoneCall } from "lucide-react";
import SiteHeader from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import type { Job } from "@/components/preview52/types";
import { examSchedule, examDate } from "@/course/examSchedule";
import { usePublicSchedule } from "@/hooks/usePublicSchedule";
import { publicHours, publicLocation, spotsLeft, type PublicSession } from "@/lib/publicSessions";
import { bridgeInfo, initialInfo, initialSchema } from "@/data/initialCourses";
import { CourseDockPrice } from "./CourseOverview";
import { coursePageProject, onlinePreparation, withCampaign } from "./courseLinks";
import { available, offerForJob } from "./catalogueOffer";
import InitialContent from "./InitialContent";
import "@/components/preview52/fonts.css";
import "./Renewal.css";
import "./InitialFormation.css";

const StepPreRegistrationForm = lazy(() => import("./StepPreRegistrationForm"));
const AlmaCheckout = lazy(() => import("./AlmaCheckout"));
const Header = memo(SiteHeader);
const preview = () => {
  import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé.")).catch(() => {});
};
type Action = PublicSession | "alert" | "payment" | "quote";

export default function InitialFormation({ job }: { job: Job }) {
  return <ExamFormation job={job} kind="initial" />;
}

// Même calendrier et mêmes contrôles pour les formations préparant un examen.
// Le métier et le type de dossier sont définis par la fiche, jamais par un tarif.
export function ExamFormation({ job, kind }: { job: Job; kind: "initial" | "bridge" }) {
  const { search } = useLocation();
  const bridge = kind === "bridge";
  const { path, title, price, online, seo } = bridge ? bridgeInfo(job) : initialInfo(job);
  const schema = initialSchema(job, bridge);
  // Le métier de la fiche prime sur la campagne. Seuls le rythme et le
  // département de préparation explicites complètent le choix de l’élève.
  const project = coursePageProject(path, search);
  const format = project?.format;
  const rhythm = format === "night" ? "en soirée" : format === "day" ? "en journée" : format === "distance" ? "à distance" : "";
  const alternative = format === "night" ? "journee" : "soiree";
  const otherDates = withCampaign(path + "?rythme=" + alternative +
    (project?.sector ? "&departement=" + project.sector : "") + "#sessions", search);
  const offer = offerForJob(kind, job);
  const category = offer.category;
  const { rows, status, onRetry } = usePublicSchedule(category);
  const [dialog, setDialog] = useState<Action | null>(null);
  const [active, setActive] = useState(false);
  const [inView, setInView] = useState(false);
  useEffect(() => setActive(true), []);
  const { sessions, next, reserved } = examSchedule(kind, job, rows, status === "error", format);
  const loading = status === "loading";
  const failed = status === "error";
  const open = (row: PublicSession) => {
    if (available(row)) setDialog(row);
    else onRetry();
  };
  useEffect(() => {
    setInView(false);
    if (!active || loading || typeof IntersectionObserver === "undefined") return;
    const target = document.querySelector("#sessions .vr-go");
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.99),
      { rootMargin: "-78px 0px -70px", threshold: [0, 0.99, 1] });
    observer.observe(target);
    return () => observer.disconnect();
  }, [active, loading, status, sessions.length, next?.id]);

  const contact = <ContactLink channel="call" header project={project} onPreview={preview} />;
  const callback = <CallbackLink project={project} className="vr-link">Être rappelé</CallbackLink>;
  const arrow = <ArrowRight size={18} aria-hidden />;
  const alert = () => setDialog("alert");
  const dates = <>
    {loading && <div role="status" className="vr-book vr-status"><p>Vérification des places disponibles…</p>{contact}</div>}
    {!loading && !sessions.length && <div className="vr-book vr-status">
      <div role="status">
        <h2>{failed ? "Planning indisponible" : rhythm ? "Aucune session " + rhythm + " pour le moment." : "Aucune session publiée pour le moment."}</h2>
        <p>{failed ? "Réessayez ou appelez l’école pour vérifier les dates." : "L’école vous prévient dès qu’une nouvelle date est disponible."}</p>
        {failed && contact}
      </div>
      <button className="vr-go" onClick={failed ? onRetry : alert}>{failed ? "Réessayer" : "Recevoir les prochaines dates"}{arrow}</button>
    </div>}
    {!next && sessions.length > 0 && <div className="vr-book vr-status ic-wait">
      <div>
        <h2>{reserved ? "Pas encore inscrit à l’écrit ?" : rhythm ? "Sessions " + rhythm + " complètes" : "Toutes les sessions sont complètes"}</h2>
        <p>Recevez les prochaines dates dès leur ouverture.</p>
        <div className="vr-contacts">
          {reserved && <a href="#session-cma">Déjà inscrit à l’écrit ? Voir les dates</a>}
          {callback}
        </div>
      </div>
      <button className="vr-go" onClick={alert}>Recevoir les prochaines dates{arrow}</button>
    </div>}
    {sessions.map(row => {
      const remaining = spotsLeft(row);
      const { registered, cutoff, label, date, rate } = examDate(row);
      return <article className="vr-book" key={row.id} id={reserved === row ? "session-cma" : undefined}>
        <div className="vr-date">
          <span className="vr-label">{label}</span>
          <h2>{date}</h2>
          {registered ? <span className="vr-full">Inscriptions à l’écrit closes</span> :
            <span className={remaining ? "vr-available" : "vr-full"}>{remaining ?
              remaining === 1 ? "1 place disponible" : remaining + " places disponibles" : "Session complète"}</span>}
        </div>
        <div className="vr-time">
          <p><Clock3 size={18} aria-hidden />{publicHours(row).replace(/0?(\d{1,2}):(\d{2})/g, "$1 h $2").replace(/\s*\/\s*/, " et ")}</p>
          <p><MapPin size={18} aria-hidden />{publicLocation(row)}</p>
          {cutoff && !registered && remaining > 0 && <p>{cutoff}</p>}
        </div>
        {remaining > 0 && <div className="vr-action">
          <button type="button" className="vr-go" aria-haspopup="dialog" onClick={() => open(row)}>
            {registered ? "Déjà inscrit à l’écrit" : "Demander une place"}{arrow}</button>
          <p>{registered ? "Confirmation CMA nécessaire" : "Sans paiement · Place à confirmer"}</p>
          {rate !== price && <p>Tarif particulier à vérifier avec l’école.</p>}
        </div>}
      </article>;
    })}
    {!loading && !failed && (format === "night" || format === "day") && (
      <div className="text-center"><a className="vr-link inline-flex min-h-11 items-center" href={otherDates}>
        {format === "night" ? "Voir les dates en journée" : "Voir les dates en soirée"}
      </a></div>
    )}
    {next && <div className="vr-alternate"><button onClick={alert}>Recevoir les prochaines dates</button>{callback}</div>}
  </>;
  const close = () => setDialog(null);
  return <>
    <DynamicSEOHead pageUrl={path} defaultTitle={seo.title} defaultDescription={seo.description} canonicalUrl={schema.url}>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <InitialContent job={job} bridge={bridge} search={search} schedule={active ? dates : undefined} contact={active ? contact : undefined}
      callBack={active ? callback : undefined}
      payment={active ? <button className="vr-link" onClick={() => setDialog("payment")}>Simuler les échéances Alma {arrow}</button> : undefined}
      quote={active ? <button className="vr-link" onClick={() => setDialog("quote")}>Demander un devis pour la pratique {arrow}</button> : undefined} />
    {active && !dialog && <nav aria-label="Actions rapides" className={inView ? "vr-dock vr-inview" : "vr-dock"}>
      <CourseDockPrice price={price} online={online} onlineUrl={onlinePreparation(job, bridge, search)} />
      <MobileHelp>
        <ContactLink channel="call" project={project} onPreview={preview} />
        <ContactLink channel="whatsapp" project={project} onPreview={preview} />
        <CallbackLink className="vr-cb" project={project}><PhoneCall size={19} aria-hidden /><span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span></CallbackLink>
      </MobileHelp>
      {loading || failed || (next && sessions.length > 1) ?
        <a href="#sessions" className="vr-go">Voir les dates</a> : next ?
          <button className="vr-go" onClick={() => open(next)}>Demander une place</button> :
          <button className="vr-go" onClick={alert}>Recevoir les dates</button>}
    </nav>}
    {dialog && <Suspense fallback={<p role="status" className="vr-loading">Ouverture du formulaire…</p>}>
      {dialog === "payment" ?
        <AlmaCheckout product={bridge
          ? { offerId: category, formationTitle: title, price }
          : { initial: { job, tier: "essentiel", rhythm: format === "night" ? "soiree" : format === "day" ? "journee" : undefined }, formationTitle: title, price }} count={4} onClose={close} /> :
        <StepPreRegistrationForm isOpen onClose={close} category={category} courseProject={project} formationTitle={title} initialAlert={dialog === "alert"}
          initialSession={typeof dialog === "object" ? dialog : undefined}
          service={dialog === "quote" ? {type: "quote", job, kind} : undefined} />}
    </Suspense>}
  </>;
}
