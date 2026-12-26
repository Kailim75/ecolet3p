import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Clock3, MapPin, Maximize2, Star, X } from "lucide-react";
import { approvals, directory, schoolHero, schoolPhotos, siret } from "@/data/school";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "@/lib/avis";
import { CourseAccess } from "../formations/CourseShared";
import { withCampaign } from "../formations/courseLinks";
import Footer from "../layout/Footer";
import ClassFilm from "./ClassFilm";

const longDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const reviewDate = longDate.format(new Date(avisGoogle.releveLe));

function Gallery() {
  const thumbnail = ([id, caption]: typeof schoolPhotos[number]) =>
    <a key={id} href={"/images/ecole-" + id + "-1024.webp"} data-photo="" aria-label={"Agrandir · " + caption}>
      <img src={"/images/ecole-" + id + "-360.webp"} loading="lazy" decoding="async" alt={caption} width="360" height="270" />
      <Maximize2 size={18} aria-hidden />
    </a>;
  return <section className="school-gallery vr-wrap" id="photos" tabIndex={-1}>
    <p className="vr-eyebrow">En images</p>
    <h2>Une journée à l’École T3P</h2>
    <div className="school-media">
      <ClassFilm name="immersion-ecole" />
      <div className="school-grid">{schoolPhotos.slice(0, 4).map(thumbnail)}</div>
    </div>
    <details>
      <summary>Les cinq autres photos <ChevronDown size={18} aria-hidden /></summary>
      <div className="school-grid">{schoolPhotos.slice(4).map(thumbnail)}</div>
    </details>
    <dialog aria-label="Photos de l’école">
      <button type="button" aria-label="Fermer la galerie" data-close=""><X aria-hidden /></button>
      <figure>
        <img alt="" />
        <figcaption aria-live="polite" aria-atomic="true" />
      </figure>
      <button type="button" aria-label="Photo précédente" data-prev=""><ChevronLeft aria-hidden /></button>
      <button type="button" aria-label="Photo suivante" data-next=""><ChevronRight aria-hidden /></button>
    </dialog>
  </section>;
}

function Proof() {
  return <section id="agrements" className="vr-columns" tabIndex={-1}>
    <div>
      <p className="vr-eyebrow">Préfecture des Hauts-de-Seine</p>
      <h2>Nos agréments</h2>
      <p>École T3P est le nom commercial de <strong>Drop Academy</strong>. Vous trouverez le centre sous le nom de Drop Academy dans les listes de la préfecture, comme sur l’ancienne devanture.</p>
      <p>SIRET {siret}</p>
      <a href={directory}>Vérifier dans l’Annuaire des Entreprises <ArrowUpRight size={16} aria-hidden /></a>
    </div>
    <div>
      {approvals.map(({ label, number, expiry, lists }) => {
        const date = expiry.split("/").reverse().join("-");
        return <div key={number} className="school-proof">
          <h3>{label} <span>n° {number}</span></h3>
          <p>Valable jusqu’au <time dateTime={date}>{longDate.format(new Date(date))}</time></p>
          <div>{lists.map(([text, url]) => <a key={url} href={url}>{text} (PDF) <ArrowUpRight size={15} aria-hidden /></a>)}</div>
        </div>;
      })}
    </div>
  </section>;
}

interface Props {
  search?: string;
  contact?: ReactNode;
  callBack?: ReactNode;
  visit?: ReactNode;
}

export default function SchoolContent({ search = "", contact, callBack, visit }: Props) {
  const internal = (path: string) => withCampaign(path, search);
  return <div className="vtc-renew ic-course school">
    <main id="contenu" tabIndex={-1}>
      <section className="vr-hero" aria-labelledby="titre-ecole">
        <div className="vr-wrap">
          <div className="vr-intro">
            <p className="vr-eyebrow">Taxi · VTC · Moto-taxi</p>
            <h1 id="titre-ecole">L’École T3P <span>à Montrouge</span></h1>
            <p className="vr-proof">Vous préparez votre première carte, une passerelle ou un renouvellement ? Venez voir les salles et parler de votre projet avec l’équipe.</p>
            <a className="ic-online" href="#photos">Voir la vidéo et les photos <ArrowRight size={16} aria-hidden /></a>
          </div>
          <figure>
            <picture>
              <source media="(max-width: 880px)" srcSet={"/images/ecole-" + schoolHero + "-640.webp"} />
              <img src={"/images/ecole-" + schoolHero + "-1024.webp"} width="1024" height="768" alt="Un formateur au tableau et ses élèves dans la salle de Montrouge" />
            </picture>
            <figcaption><MapPin size={16} aria-hidden />En cours à Montrouge</figcaption>
          </figure>
        </div>
      </section>
      <div className="vr-wrap">
        <section id="visite" tabIndex={-1} className="vr-book">
          <div className="vr-date">
            <span className="vr-label">Sur rendez-vous</span>
            <h2>Visiter l’école</h2>
          </div>
          <div className="vr-time">
            <p><MapPin size={18} aria-hidden />3 rue Corneille, 92120 Montrouge</p>
            <p><Clock3 size={18} aria-hidden />Du lundi au vendredi</p>
          </div>
          <div className="vr-action">
            {visit ?? <a href={internal("/#visite")} data-visit="" className="vr-go" aria-haspopup="dialog">Planifier ma visite <ArrowRight size={18} aria-hidden /></a>}
            <p>L’école vous confirme le créneau.</p>
            <noscript><a href="#acces">Demander une visite par téléphone</a></noscript>
          </div>
        </section>
        <div className="vr-trust" id="avis" tabIndex={-1}>
          <a className="vr-rating" href={urlAvisGoogle}>
            <Star size={18} fill="currentColor" aria-hidden /><strong>{noteGoogle}/5</strong>
            <span>{libelleAvisGoogle}</span><ArrowUpRight size={15} aria-hidden />
          </a>
          <span>Relevé du <time dateTime={avisGoogle.releveLe}>{reviewDate}</time></span>
          <a href="#agrements"><span>Vérifier les agréments</span> <ArrowRight size={16} aria-hidden /></a>
        </div>
        <nav className="vr-nav" aria-label="Découvrir l’école">
          <a href="#equipe">Équipe</a><a href="#photos">En images</a><a href="#agrements">Agréments</a><a href="#acces">Accès</a>
        </nav>
        <section id="equipe" className="vr-columns" tabIndex={-1}>
          <div>
            <p className="vr-eyebrow">L’équipe</p>
            <h2>Karim Kati</h2>
            <p><strong>Directeur et référent pédagogique</strong></p>
            <p>Ancien artisan taxi, Karim vous aide à choisir vos horaires et à vérifier les pièces de votre dossier d’examen.</p>
          </div>
          <div>
            <h3>Ce que vous travaillez avec les formateurs</h3>
            <dl>
              <div><dt>Réglementation et sécurité</dt><dd>Quels documents présenter lors d’un contrôle ?</dd></div>
              <div><dt>Français et anglais</dt><dd>Comment confirmer une adresse avec un passager ?</dd></div>
              <div><dt>Gestion</dt><dd>Combien vous reste-t-il sur une course une fois les frais déduits ?</dd></div>
              <div><dt>Spécialité Taxi</dt><dd>Quel itinéraire proposer à votre client et pourquoi ?</dd></div>
            </dl>
          </div>
        </section>
      </div>
      <div className="vr-band"><Gallery /></div>
      <div className="vr-wrap"><Proof /></div>
      <div className="vr-band"><div className="vr-wrap"><CourseAccess contact={contact} callBack={callBack} /></div></div>
      <div className="vr-wrap">
        <div className="vr-end" id="formations" tabIndex={-1}>
          <section><h2>Préparer sa première carte</h2>
            <a href={internal("/formations/taxi")}>Taxi</a>
            <a href={internal("/formations/vtc")}>VTC</a>
            <a href={internal("/formations/vmdtr")}>Moto-taxi</a>
          </section>
          <a className="vr-go" href={internal("/formations#sessions")}>Voir les sessions et tarifs <ArrowRight size={18} aria-hidden /></a>
        </div>
      </div>
    </main>
    <Footer home pilot />
  </div>;
}
