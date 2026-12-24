import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, Clock, Star, ChevronDown } from "lucide-react";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "@/lib/avis";
import { openCookieSettings } from "@/lib/cookieConsent";
import agrements from "@/data/agrements.json";
import "./HomeFooter.css";


// ── SILO 1 : Formations initiales ────────────────────────────────────────────
const siloFormationsInitiales = [
  { name: "Formation VTC — 990€", path: "/formations/vtc" },
  { name: "Formation Taxi — 990€", path: "/formations/taxi" },
  { name: "Formation Moto-taxi", path: "/formations/vmdtr" },
  { name: "Passerelles VTC, Taxi et moto-taxi", path: "/passerelle-vtc-taxi" },
  { name: "Préparation en ligne à l’examen", path: "/preparation-examen-en-ligne" },
  // T3P Campus, l'autre site de l'école : un lien depuis chaque page, pour
  // que les moteurs de recherche le connaissent (relevé du 01/10/2026 : aucun).
  { name: "S’entraîner sur T3P Campus", path: "https://www.t3pcampus.com/" },
  { name: "Toutes les formations", path: "/formations" },
];

// ── SILO 2 : Renouvellement & Services ───────────────────────────────────────
const siloServices = [
  { name: "Guide renouvellement →", path: "/formations/renouvellement" },
  { name: "Renouvellement VTC", path: "/formations/continue-vtc" },
  { name: "Renouvellement Taxi", path: "/formations/continue-taxi" },
  { name: "Renouvellement Moto-taxi", path: "/formations/continue-vmdtr" },
  { name: "Mobilité Taxi · Paris et Hauts-de-Seine", path: "/formations/mobilite" },
  { name: "Récupération de points", path: "/stage-recuperation-points" },
  { name: "Accessibilité PMR", path: "/formation-accessibilite-pmr" },
  { name: "Location véhicule examen", path: "/services/location-vehicule-examen" },
  { name: "Calendrier examens CMA", path: "/calendrier-examens" },
  { name: "Formule soirée (18h-21h30)", path: "/formations/formule-soiree" },
  { name: "Guide de formation", path: "/guide-formation" },
];

// ── SILO 3 : Blog Transport ───────────────────────────────────────────────────
const siloBlog = [
  { name: "Devenir chauffeur VTC 2026", path: "/blog/comment-devenir-chauffeur-vtc-2026" },
  { name: "Devenir chauffeur Taxi 2026", path: "/blog/comment-devenir-chauffeur-taxi-2026" },
  { name: "Guide du moto-taxi", path: "/blog/formation-vmdtr-2026-devenir-conducteur-moto-taxi" },
  { name: "VTC, Taxi ou Moto-taxi en 2026", path: "/blog/vtc-taxi-vmdtr-2026-quel-metier-choisir" },
  { name: "Financement formation T3P", path: "/blog/facilites-paiement-formation-taxi-vtc" },
  { name: "Tous les articles →", path: "/blog" },
];

// ── Liens institutionnels ─────────────────────────────────────────────────────
const paymentLink = { name: "Paiement en plusieurs fois", path: "/paiement" };
const schoolLinks = [
  { name: "À propos d'ECOLE T3P", path: "/a-propos" },
  { name: "Les chiffres de l’école", path: "/nos-chiffres" },
  { name: "Mes résultats et ma conduite", path: "/resultats" },
  { name: "Contact", path: "/contact" },
];
const legalLinks = [
  { name: "Mentions légales", path: "/mentions-legales" },
  { name: "CGV", path: "/cgv" },
  { name: "Règlement intérieur", path: "/reglement-interieur" },
  { name: "Politique de confidentialité", path: "/politique-de-confidentialite" },
];

const siloInstitutionnel = [paymentLink, ...schoolLinks, ...legalLinks];
const cityLinks = [
  { name: "Montrouge", path: "/formations/montrouge" },
  { name: "Bagneux", path: "/formations/bagneux" },
  { name: "Malakoff", path: "/formations/malakoff" },
  { name: "Vanves", path: "/formations/vanves" },
  { name: "Châtillon", path: "/formations/chatillon" },
  { name: "Issy-les-Moulineaux", path: "/formations/issy-les-moulineaux" },
  { name: "Clamart", path: "/formations/clamart" },
  { name: "Paris 14e", path: "/formations/paris-14" },
  { name: "Antony", path: "/formations/antony" },
  { name: "Boulogne-Billancourt", path: "/formations/boulogne-billancourt" },
  { name: "Créteil", path: "/formations/creteil" },
  { name: "Villejuif", path: "/formations/villejuif" },
  { name: "Gentilly", path: "/formations/gentilly" },
  { name: "Ivry-sur-Seine", path: "/formations/ivry-sur-seine" },
  { name: "Fontenay-aux-Roses", path: "/formations/fontenay-aux-roses" },
  { name: "Meudon", path: "/formations/meudon" },
  { name: "Voir toutes les villes →", path: "/formations/villes" },
];

// L'accueil regroupe les mêmes destinations, sans dupliquer les liens réglementaires.
const homeGroups = [
  { title: "Formations initiales", links: siloFormationsInitiales },
  { title: "Renouvellement et services", links: siloServices },
  { title: "Guides et articles", links: siloBlog },
  { title: "L’école et vos résultats", links: schoolLinks },
  { title: "Zones desservies", links: cityLinks },
];

function HomeFooterGroup({ title, links, index }: (typeof homeGroups)[number] & { index: number }) {
  const [open, setOpen] = useState(false);
  const id = "footer-group-" + index;
  return (
    <nav aria-label={title} className="home-footer-group" data-open={open}>
      <h2>
        <span>{title}</span>
        <button type="button" aria-controls={id} aria-expanded={open} onClick={() => setOpen(!open)}>
          {title}
          <ChevronDown size={18} aria-hidden="true" />
        </button>
      </h2>
      <ul id={id}>
        {links.map(({ path, name }) => (
          <li key={path}><Link to={path}>{name}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

function HomeFooter({ pilot }: { pilot?: boolean }) {
  return (
    <footer className="home-footer">
      <div className="home-footer-inner">
        <div className="home-footer-main">
          <div className="home-footer-centre">
            <picture>
              <source type="image/webp" media="(max-width: 880px)" srcSet="/images/ecole-t3p-mobile.webp" />
              <img src="/images/ecole-t3p-logo-white.svg" alt="École T3P" width="144" height="48" loading="lazy" decoding="async" />
            </picture>
            <address>
              <a href={urlAvisGoogle} target="_blank" rel="noopener noreferrer" aria-label="3 rue Corneille, 92120 Montrouge sur Google Maps">
                3 rue Corneille, 92120 Montrouge <span aria-hidden="true">↗</span>
              </a>
              <p>Du lundi au vendredi<br />9 h 30 – 12 h 30 et 13 h 30 – 18 h</p>
              <div>
                <a href="tel:+33188750555">01 88 75 05 55</a>
                <a href="mailto:montrouge@ecolet3p.fr">montrouge@ecolet3p.fr</a>
              </div>
            </address>
            {!pilot && <p>Nos formateurs exercent depuis 2014.</p>}
          </div>
          {homeGroups.map((group, index) => <HomeFooterGroup key={group.title} index={index} {...group} />)}
        </div>
        <p className="home-footer-payment">
          CB, Visa et Mastercard. <Link to={paymentLink.path}>4 fois sans frais avec Alma</Link> sous réserve d’acceptation.
        </p>
        <nav className="home-footer-legal" aria-label="Informations légales et cookies">
          {legalLinks.map(({ path, name }) => <Link key={path} to={path}>{name}</Link>)}
          <button type="button" onClick={openCookieSettings}>Gérer les cookies</button>
        </nav>
        <div className="home-footer-registration">
          <p>{agrements.prefecture} · Agréments n° {agrements.taxiVtc} et {agrements.vmdtr}</p>
          <p>© 2026 ECOLE T3P · Tous droits réservés · <span>SIRET 94856480200023</span></p>
        </div>
      </div>
    </footer>
  );
}

const AccordionSection = ({ title, children }: { title: string; children: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/10 md:border-0">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between py-4 md:hidden">
        <h4 className="text-sm font-bold uppercase tracking-wider text-white">{title}</h4>
        <ChevronDown className={`w-5 h-5 text-white/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`overflow-hidden transition-all duration-300 md:!max-h-none md:!opacity-100 ${open ? "max-h-[500px] opacity-100 pb-4" : "max-h-0 opacity-0"} md:block`}>
        <h4 className="hidden md:block text-sm font-bold uppercase tracking-wider text-white mb-5">{title}</h4>
        {children}
      </div>
    </div>
  );
};

const Footer = ({ home = false, pilot = false }: { home?: boolean; pilot?: boolean }) => {
  if (home) return <HomeFooter pilot={pilot} />;
  return (
    <footer className="bg-primary text-white">
      <div className="container-custom py-10 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-0 md:gap-8">

          {/* Col 1 : Info centre — 2 colonnes sur lg */}
          <div className="pb-6 md:pb-0 lg:col-span-1">
            <picture>
              <source type="image/webp" media="(max-width: 880px)" srcSet="/images/ecole-t3p-mobile.webp" />
              <img src="/images/ecole-t3p-logo-white.svg" alt="ÉCOLE T3P — Centre de Formation Agréé" width="168" height="56" className="h-14 w-auto mb-4 block" loading="lazy" decoding="async" />
            </picture>
            <p className="text-white/80 text-xs mb-4 leading-relaxed">
              Centre de formation agréé Préfecture des Hauts-de-Seine.<br />
              Agréments n° {agrements.taxiVtc} et {agrements.vmdtr}.{!pilot && " Depuis 2014."}
            </p>
            <ul className="space-y-3 mb-5">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-accent mt-1 shrink-0" />
                <span className="text-white/85 text-sm">3 rue Corneille,<br />92120 Montrouge</span>
              </li>
              <li>
                <a href="tel:+33188750555" className="flex items-center gap-3 text-white/85 hover:text-white transition-colors text-sm">
                  <Phone className="w-4 h-4 text-accent shrink-0" />
                  01 88 75 05 55
                </a>
              </li>
              <li>
                <a href="mailto:montrouge@ecolet3p.fr" className="flex items-start gap-3 text-white/85 hover:text-white transition-colors text-sm">
                  <Mail className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                  montrouge@ecolet3p.fr
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-accent mt-1 shrink-0" />
                <span className="text-white/85 text-sm">Du lundi au vendredi<br />9 h 30 – 12 h 30<br />13 h 30 – 18 h</span>
              </li>
            </ul>
            {/* Google Reviews */}
            <div className="bg-white/10 rounded-lg p-3 border border-white/10">
              <div className="flex items-center gap-2 mb-1">
                {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />)}
                <span className="text-white font-bold text-sm">{noteGoogle}/5</span>
              </div>
              <p className="text-white/80 text-xs">{libelleAvisGoogle}<br />Relevé du {new Date(avisGoogle.releveLe + "T12:00Z").toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" })}</p>
              <a
                href={urlAvisGoogle}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white text-xs font-semibold hover:text-white/80 hover:underline mt-1 inline-block"
              >
                Voir sur Google Maps →
              </a>
            </div>
          </div>

          {/* Col 2 : SILO Formations initiales */}
          <AccordionSection title="Formations initiales">
            <ul className="space-y-2.5">
              {siloFormationsInitiales.map(l => (
                <li key={l.name}>
                  <Link to={l.path} className="inline-block py-1.5 text-white/80 hover:text-white transition-colors text-sm">
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </AccordionSection>

          {/* Col 3 : SILO Renouvellement & Services */}
          <AccordionSection title="Renouvellement & Services">
            <ul className="space-y-2.5">
              {siloServices.map(l => (
                <li key={l.name}>
                  <Link to={l.path} className="inline-block py-1.5 text-white/80 hover:text-white transition-colors text-sm">
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </AccordionSection>

          {/* Col 4 : SILO Blog Transport */}
          <AccordionSection title="Blog Transport">
            <ul className="space-y-2.5">
              {siloBlog.map(l => (
                <li key={l.name}>
                  <Link to={l.path} className="inline-block py-1.5 text-white/80 hover:text-white transition-colors text-sm">
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </AccordionSection>

          {/* Col 5 : Paiement + Institutionnel */}
          <div className="pt-4 md:pt-0">
            <h4 className="hidden md:block text-sm font-bold uppercase tracking-wider text-white mb-5">Informations</h4>
            <ul className="space-y-2.5 mb-6">
              {siloInstitutionnel.map(l => (
                <li key={l.name}>
                  <Link to={l.path} className="inline-block py-1.5 text-white/80 hover:text-white transition-colors text-sm">
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-white/10 pt-4">
              <p className="text-white/75 text-xs font-semibold uppercase tracking-wider mb-2">Paiement</p>
              <p className="text-white/85 text-xs mb-3 leading-relaxed">
                4× sans frais avec Alma.<br />CB, Visa, Mastercard acceptés.
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-white/80 border border-white/25 rounded px-2 py-0.5">Alma</span>
                <span className="text-xs text-white/80 border border-white/25 rounded px-2 py-0.5">Visa</span>
                <span className="text-xs text-white/80 border border-white/25 rounded px-2 py-0.5">MC</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Zone locale — maillage interne villes */}
      <div className="border-t border-white/10">
        <div className="container-custom py-4">
          <p className="text-white/75 text-xs text-center mb-2 font-semibold uppercase tracking-wider">Zones desservies</p>
          <p className="text-white/80 text-xs text-center leading-relaxed max-w-4xl mx-auto">
            {cityLinks.map(({ path, name }, index) => (
              <React.Fragment key={path}>
                {index > 0 && " · "}
                <Link to={path} className={index === cityLinks.length - 1
                  ? "hover:text-white transition-colors font-semibold" : "hover:text-white transition-colors"}>
                  {name}
                </Link>
              </React.Fragment>
            ))}
          </p>
        </div>
      </div>

      {/* Bottom */}
      <div className="border-t border-white/10">
        <div className="container-custom py-6">
          <div className="flex flex-col items-center gap-2 text-xs text-white/80 text-center">
            <p>© 2026 ECOLE T3P - Tous droits réservés | SIRET : 94856480200023</p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link to="/mentions-legales" className="hover:text-white transition-colors">Mentions légales</Link>
              <Link to="/cgv" className="hover:text-white transition-colors">CGV</Link>
              <Link to="/reglement-interieur" className="hover:text-white transition-colors">Règlement intérieur</Link>
              <Link to="/nos-chiffres" className="hover:text-white transition-colors">Nos chiffres</Link>
              <Link to="/politique-de-confidentialite" className="hover:text-white transition-colors">Confidentialité</Link>
              {/* Revenir sur son choix de cookies à tout moment (annoncé par la politique de confidentialité) */}
              <button type="button" onClick={openCookieSettings} className="hover:text-white transition-colors underline-offset-2 hover:underline">
                Gérer les cookies
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
