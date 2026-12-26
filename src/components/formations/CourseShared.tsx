import type { ReactNode } from "react";
import { ArrowUpRight, MapPin, Phone, Star } from "lucide-react";
import { renewalInfo } from "@/data/renewals";
import type { Job } from "../preview52/types";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "../../lib/avis";

const reviewDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date(avisGoogle.releveLe));

export function Classroom() {
  return (
  <figure>
    <picture><source media="(max-width: 880px)" srcSet="/images/hero-formation-session-768.webp" />
      <img src="/images/hero-formation-session-1200.webp" alt="Un formateur devant les élèves dans la salle de cours de Montrouge" width="1344" height="896" /></picture>
    <figcaption><MapPin size={16} aria-hidden />3 rue Corneille, Montrouge</figcaption>
  </figure>
  );
}

export function CourseTrust({ job, proofUrl, rental = false }: { job: Job; proofUrl?: string; rental?: boolean }) {
  const { card, proof, approval } = renewalInfo(job);
  return <>
    <div className="vr-trust">
      <a href={urlAvisGoogle} className="vr-rating">
        <Star size={18} fill="currentColor" aria-hidden /><strong>{noteGoogle}/5</strong>
        <span>{libelleAvisGoogle}</span><ArrowUpRight size={15} aria-hidden />
      </a>
      <span>Relevé du {reviewDate}</span>
      <a href={proofUrl ?? proof}>Agrément {card} n° {approval}<ArrowUpRight size={15} aria-hidden /></a>
    </div>
    <nav aria-label="Sur cette fiche" className="vr-nav">
      <a href="#sessions">{rental ? "Disponibilité" : "Dates"}</a><a href="#tarifs">{rental ? "Tarif" : "Tarifs"}</a>
      <a href="#programme">{rental ? "Déroulement" : "Programme"}</a><a href="#acces">Accès</a><a href="#questions">Questions</a>
    </nav>
  </>;
}

export function CourseAccess({ contact, callBack }: { contact?: ReactNode; callBack?: ReactNode }) {
  return (
    <section id="acces" tabIndex={-1} className="vr-columns">
      <div>
        <p className="vr-eyebrow">Sur place</p>
        <h2>Venir à l’école</h2>
        <p><strong>3 rue Corneille, 92120 Montrouge</strong><br />Métro 4 · Mairie de Montrouge</p>
        <a href="https://www.google.com/maps/search/?api=1&query=3+rue+Corneille+92120+Montrouge">Ouvrir l’itinéraire <ArrowUpRight size={16} aria-hidden /></a>
      </div>
      <div>
        <h3>Accueil et accessibilité</h3>
        <p>Vous êtes en situation de handicap ? Avant de vous déplacer, contactez l’école pour vérifier l’accès à la salle et les aménagements possibles avec l’équipe.</p>
        <p>Du lundi au vendredi de 9 h 30 à 12 h 30 et de 13 h 30 à 18 h.</p>
        <div className="vr-contacts">{contact ?? <a href="tel:+33188750555" data-contact="call" aria-label="Appeler l’école au 01 88 75 05 55"><Phone size={20} aria-hidden />01 88 75 05 55</a>}{callBack}</div>
        <a href="mailto:montrouge@ecolet3p.fr">montrouge@ecolet3p.fr</a>
      </div>
    </section>
  );
}
