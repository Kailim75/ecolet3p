import { ArrowRight, Clock3, MapPin, PhoneCall, MessageCircle, Phone } from "lucide-react";
import CookieConsent from "@/components/CookieConsent";
import { courseHome } from "@/components/formations/courseLinks";
import type { Job } from "@/components/preview52/types";
import rates from "@/data/tarifs.json";
import { renewalInfo } from "@/data/renewals";
import { mobilityInfo, type Sector } from "./mobilitySchedule";
import { almaOffers } from "@/lib/almaValidation";

// Ces fragments restent inertes jusqu'à leur utilisation. Les données du
// planning ne sont jamais intégrées à la compilation de la page.
export default function RenewalTemplates({ job, bridge = false, mobility = false, sector }: { job: Job; bridge?: boolean; mobility?: boolean; sector?: Sector }) {
  const { category, price } = bridge ? { category: "passerelle-" + job, price: rates.passerelle } : renewalInfo(job);
  const offerId = sector ? mobilityInfo(sector).offerId : category;
  const amount = sector ? mobilityInfo(sector).price : price;
  const callback = courseHome("", { kind: mobility ? "mobility" : bridge ? "bridge" : "renew", job, sector }) + "#rappel";
  const request = <button type="button" className="vr-go" aria-haspopup="dialog"><span>Demander une place</span><ArrowRight size={19} aria-hidden /></button>;
  const call = <a href="tel:+33188750555" aria-label="Appeler l’école au 01 88 75 05 55" data-contact="call"><Phone size={20} aria-hidden />01 88 75 05 55</a>;
  const reminder = <a className="vr-link" href={callback} aria-haspopup="dialog">Être rappelé</a>;
  return <>
    <template id="course-consent"><CookieConsent template /></template>
    <template id="course-dock">
      <nav className="vr-dock" aria-label="Actions rapides">
        <a href="tel:+33188750555" data-contact="call" aria-label="Appeler"><Phone size={20} aria-hidden />Appeler</a>
        <a data-contact="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={20} aria-hidden />WhatsApp</a>
        <a className="vr-cb" href={callback} aria-haspopup="dialog"><PhoneCall size={19} aria-hidden />
          <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
        </a>
        <a href="#sessions" className="vr-go">{mobility && !sector ? "Choisir la zone" : "Les dates"}</a>
      </nav>
    </template>
    <template id="course-reminder">{reminder}</template>
    {(!mobility || sector) && <>
    <template id="course-date">
      <article className="vr-book">
        <div className="vr-date"><span className="vr-label">Session</span><h2 /><span className="vr-available" /></div>
        <div className="vr-time">
          <p><Clock3 size={18} aria-hidden /><span /></p>
          <p><MapPin size={18} aria-hidden /><span /></p>
        </div>
        <div className="vr-action">{request}<p>Sans paiement · Place à confirmer</p></div>
      </article>
    </template>
    <template id="course-loading"><div className="vr-book vr-status" role="status"><p>Vérification des places disponibles…</p>{call}</div></template>
    <template id="course-empty">
      <div className="vr-book vr-status">
        <div role="status"><h2 /><p>L’école vous prévient dès qu’une nouvelle date est disponible.</p>{call}</div>
        {request}
      </div>
    </template>
    <template id="course-other"><div className="vr-alternate"><button type="button">Recevoir les prochaines dates</button>{reminder}</div></template>
    {bridge && <>
      <template id="course-quote"><button className="vr-link" type="button">Demander un devis pour la pratique <ArrowRight size={16} aria-hidden /></button></template>
      <template id="course-registered"><div className="vr-contacts"><a href="#session-cma">Déjà inscrit à l’écrit ? Voir les dates</a>{reminder}</div></template>
    </>}
    {almaOffers.some(o => o.id === offerId && o.amountCents === amount * 100) &&
      <template id="course-alma"><button className="vr-link" type="button">Payer en 4 fois avec Alma <ArrowRight size={16} aria-hidden /></button></template>}
    </>}
  </>;
}
