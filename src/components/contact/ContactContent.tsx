import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Clock3, MapPin, MessageCircle, Phone } from "lucide-react";
import { CourseAccess } from "../formations/CourseShared";
import { withCampaign } from "../formations/courseLinks";
import Footer from "../layout/Footer";
import pages from "@/data/seoPages.json";
import { urlAvisGoogle } from "@/lib/avis";
import ContactForm from "./ContactForm";

interface Props {
  title?: string;
  search?: string;
  form?: ReactNode;
  telephone?: ReactNode;
  whatsapp?: ReactNode;
  visit?: ReactNode;
  callback?: ReactNode;
}

export default function ContactContent({ title = pages["/contact"].h1, search = "", form, telephone, whatsapp, visit, callback }: Props) {
  const [verb, ...school] = title.split(" ");
  const internal = (path: string) => withCampaign(path, search);
  return <div className="vtc-renew ic-course contact-page">
    <main id="contenu" tabIndex={-1}>
      <section className="vr-hero" aria-labelledby="titre-contact">
        <div className="vr-wrap">
          <div className="vr-intro">
            <p className="vr-eyebrow">Montrouge · Hauts-de-Seine</p>
            <h1 id="titre-contact">{verb} <span>{school.join(" ")}</span></h1>
            <p className="vr-proof">Une question sur une formation, une date ou votre dossier ? L’équipe vous répond du lundi au vendredi.</p>
            <a className="ic-online" href="#acces">Venir à l’école <ArrowRight size={16} aria-hidden /></a>
          </div>
          <figure>
            <picture>
              <source media="(max-width: 880px)" srcSet="/images/ecole-accueil-reception-640.webp" />
              <img src="/images/ecole-accueil-reception-1024.webp" width="768" height="1024" alt="L’accueil de l’École T3P à Montrouge, avec le comptoir à droite de l’entrée" />
            </picture>
            <figcaption><MapPin size={16} aria-hidden />3 rue Corneille, Montrouge</figcaption>
          </figure>
        </div>
      </section>
      <div className="vr-wrap">
        <section id="joindre" className="vr-book" aria-label="Joindre l’équipe">
          <div className="vr-date">
            <span className="vr-label">Accueil téléphonique</span>
            {telephone ?? <a href="tel:+33188750555" aria-label="Appeler l’école au 01 88 75 05 55" data-contact="call">
              <Phone size={20} aria-hidden />01 88 75 05 55</a>}
          </div>
          <div className="vr-time">
            <p><Clock3 size={18} aria-hidden />9 h 30 – 12 h 30 et 13 h 30 – 18 h</p>
            {whatsapp ?? <a data-contact="whatsapp" href="https://wa.me/33783787663" aria-label="WhatsApp" target="_blank" rel="noopener noreferrer">
              <MessageCircle size={20} aria-hidden />WhatsApp</a>}
          </div>
          <div className="vr-action">
            <a className="vr-go" href="#formulaire">Écrire à l’école <ArrowRight size={18} aria-hidden /></a>
            <noscript><a href="mailto:montrouge@ecolet3p.fr">Envoyer un e-mail</a></noscript>
          </div>
        </section>
        <section id="formulaire" tabIndex={-1}>{form ?? <ContactForm prerender />}</section>
      </div>
      <div className="vr-band">
        <div className="vr-wrap">
          <CourseAccess contact={telephone} callBack={<>
            {visit ?? <a href={internal("/#visite")} data-visit="" className="vr-link" aria-haspopup="dialog">Visiter l’école</a>}
            {callback}
          </>} />
        </div>
      </div>
      <div className="vr-wrap">
        <div className="vr-end">
          <section>
            <h2>Avant de vous déplacer</h2>
            <a href={internal("/a-propos#photos")}>Voir les salles</a>
            <a href={urlAvisGoogle}>Lire les avis Google <ArrowUpRight size={16} aria-hidden /></a>
          </section>
          <a className="vr-go" href={internal("/formations#sessions")}>Voir les sessions et tarifs <ArrowRight size={18} aria-hidden /></a>
        </div>
      </div>
    </main>
    <Footer home pilot />
  </div>;
}
