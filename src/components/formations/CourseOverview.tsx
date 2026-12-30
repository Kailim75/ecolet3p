import { useEffect, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, CircleCheck, Clock3, CreditCard, ShieldCheck, Star } from "lucide-react";
import { libelleAvisGoogle, noteGoogle, urlAvisGoogle } from "@/lib/avis";
import { almaOffers } from "@/lib/almaValidation";
import campus from "@/data/t3pCampus.json";
import { withCampaign } from "./courseLinks";
import { bindCourseOverview } from "@/course/courseOverview";

export function CourseBanner({ title, children, search, exam, id = "titre-formation" }: {
  title: ReactNode; children: ReactNode; search: string; exam?: boolean; id?: string;
}) {
  const photo = exam ? "ecole-formation-whiteboard" : "ecole-formation-session";
  return <section className="vr-hero co-banner" aria-labelledby={id}>
    <picture aria-hidden="true">
      {exam && <source media="(max-width: 760px)" srcSet={`/images/${photo}-640.webp`} />}
      <img src={`/images/${photo}-1024.webp`} alt="" width="1024" height="683" />
    </picture>
    <div className="vr-wrap">
      <a className="co-back" href={withCampaign("/formations", search)}><ArrowLeft size={19} aria-hidden />Toutes les formations</a>
      <h1 id={id}>{title}</h1>
      <p className="co-room">{children}</p>
      {exam && <p className="co-online">Préparez la théorie et les épreuves écrites à votre rythme sur T3P Campus. La pratique du premier passage est proposée sur devis.</p>}
    </div>
  </section>;
}

type Fees = { price: number; online?: number; onlineUrl?: string };

function OnlineLink({ href }: { href: string }) {
  return <a className="co-online co-link" href={href}>Voir l’offre en ligne <ArrowUpRight size={19} aria-hidden /></a>;
}

export function CourseDockPrice({ price, online, onlineUrl }: Fees) {
  return <>
    <span className="co-amount co-room"><small>En salle</small><b>{price} €</b></span>
    {online && onlineUrl && <>
      <span className="co-amount co-online"><small>En ligne</small><b>{online} €</b></span>
      <OnlineLink href={onlineUrl} />
    </>}
  </>;
}

function Pick({ amount, web = false }: { amount: number; web?: boolean }) {
  return <label className="co-option">
    <input type="radio" name="formule" value={web ? "en-ligne" : "salle"} defaultChecked={!web} />
    <span>{web ? "En ligne" : "En salle"} <i><Check size={13} strokeWidth={3} aria-hidden /></i></span>
    <strong>{amount} €</strong>
    <small>Conduite et véhicule {web ? "sur devis" : "inclus"}</small>
  </label>;
}

function Finance({ instalment }: { instalment: number }) {
  return <div className="co-line"><CreditCard aria-hidden />
    <div><b>4 × {instalment.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(instalment) ? 0 : 2 })} € sans frais</b>
      <small>Sous réserve d’acceptation par Alma.</small></div>
  </div>;
}

interface Props extends Fees {
  offerId: string;
  duration: string;
  search: string;
  taxi?: boolean;
  children: ReactNode;
}

export default function CourseOverview({ price, online, onlineUrl, offerId, duration, search, taxi, children }: Props) {
  useEffect(() => bindCourseOverview(search), [search, offerId]);
  const offers = offerId.startsWith("initiale-") ? [offerId + "-journee", offerId + "-soiree"] : [offerId];
  const alma = offers.every(id => almaOffers.some(o => o.id === id && o.amountCents === price * 100));
  const cta = <div className="co-enroll">
    <a className="co-room co-link" href="#sessions"><span data-course-action="">Voir les dates</span><ArrowRight size={20} aria-hidden /></a>
    {onlineUrl && <OnlineLink href={onlineUrl} />}
  </div>;
  return <div className="vr-wrap co-layout">
    <aside className="co-price" aria-label="Formule et financement">
      {online ? <>
        <fieldset>
          <legend>Choisissez votre formule</legend>
          <div className="co-picks"><Pick amount={price} /><Pick amount={online} web /></div>
        </fieldset>
        <p className="co-both"><CircleCheck aria-hidden />Frais du premier examen inclus dans les deux formules.</p>
        {cta}
      </> : <>
        <p className="co-label">Tarif et durée</p>
        <div className="co-sum">{price} € <small>TTC</small></div>
      </>}
      <div className="co-info" aria-live="polite">
        <div className="co-room">
          <div className="co-line"><Clock3 aria-hidden /><span>{duration}</span></div>
          <div className="co-line" data-course-date="" hidden><CalendarDays aria-hidden /><div><b /><small /></div></div>
          {alma && <Finance instalment={price / 4} />}
        </div>
        {online && <div className="co-online">
          <div className="co-line"><Clock3 aria-hidden />
            <span>À votre rythme sur T3P Campus{taxi && <small>Pour les taxis parisiens. Vérifiez le secteur 92 avec l’école.</small>}</span>
          </div>
          {offerId.startsWith("initiale-") && campus.mensualiteFormationEnLigne * 4 === online &&
            <Finance instalment={campus.mensualiteFormationEnLigne} />}
        </div>}
      </div>
      {!online && cta}
      {online && <details className="co-warranty">
        <summary><ShieldCheck aria-hidden />Garanties après un premier échec<ChevronDown aria-hidden /></summary>
        <div>
          <p><strong>À l’écrit</strong>, vous pouvez revenir en cours sans frais de formation.</p>
          <p><strong>À la conduite</strong>, l’école fournit le véhicule pour votre deuxième passage.</p>
          <p>Les frais de réinscription à l’examen restent à votre charge. Consultez votre contrat pour les conditions.</p>
        </div>
      </details>}
      <a className="co-review" href={urlAvisGoogle}><Star size={17} fill="currentColor" aria-hidden /><b>{noteGoogle}/5</b> {libelleAvisGoogle} <ArrowUpRight size={16} aria-hidden /></a>
      <p className="co-terms">Tarifs TTC · Financement personnel, hors CPF.</p>
    </aside>
    <section id="programme" className="co-program" tabIndex={-1} aria-labelledby="titre-programme">
      <h2 id="titre-programme">Programme</h2>
      {children}
    </section>
  </div>;
}
