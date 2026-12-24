import { memo, type ReactNode } from "react";
import { ArrowUpRight, Check, ChevronDown, MapPin, Phone, Star } from "lucide-react";
import SiteFooter from "../layout/Footer";
import { withCampaign } from "./courseLinks";
import { renewalInfo } from "../../data/renewals";
import type { Job } from "../preview52/types";
import rates from "../../data/tarifs.json";
import pages from "../../data/seoPages.json";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "../../lib/avis";
import { getCanonicalUrl, SITE_URL } from "../../lib/siteConfig";

const Footer = memo(SiteFooter);
const hours = rates.dureeContinueHeures;
const reviewDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date(avisGoogle.releveLe));

// Ce contenu sert au rendu React et à la version HTML produite par le build.
// eslint-disable-next-line react-refresh/only-export-components
export function courseSchema(job: Job) {
  const { price, path } = renewalInfo(job);
  const page = pages[path];
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: page.h1, description: page.description, inLanguage: "fr",
    url: getCanonicalUrl(path),
    timeRequired: "PT" + hours + "H",
    provider: {
      "@type": "EducationalOrganization", name: "École T3P", url: SITE_URL,
      telephone: "+33188750555",
      address: { "@type": "PostalAddress", streetAddress: "3 rue Corneille", addressLocality: "Montrouge", postalCode: "92120", addressCountry: "FR" },
    },
    offers: { "@type": "Offer", price, priceCurrency: "EUR", url: getCanonicalUrl(path) },
  };
}

interface Props {
  job: Job;
  schedule?: ReactNode;
  callBack?: ReactNode;
  contact?: ReactNode;
  payment?: ReactNode;
  search?: string;
}

export default function RenewalContent({ job, schedule, callBack, contact, payment, search = "" }: Props) {
  const { label, card, price, approval, proof } = renewalInfo(job);
  const quiz = job === "vtc" ? "quiz corrigé" : "quiz";
  const internal = (path: string) => withCampaign(path, search);
  return (
    <div className="vtc-renew">
      <main id="contenu" tabIndex={-1}>
        <RenewalHero job={job} />
        <div className="vr-wrap">
          <section aria-label={`Sessions de formation continue ${label}`} id="sessions" tabIndex={-1}>
            {schedule ?? <div className="vr-book vr-status"><div><h2>Prochaines sessions</h2>
              <p>Demandez une place jusqu’à la veille du stage, selon les disponibilités.</p></div>
              <a className="vr-go" href="tel:+33188750555">Appeler pour les dates</a>
            </div>}
          </section>
          <div className="vr-trust">
            <a href={urlAvisGoogle} className="vr-rating">
              <Star size={18} fill="currentColor" aria-hidden /><strong>{noteGoogle}/5</strong>
              <span>{libelleAvisGoogle}</span><ArrowUpRight size={15} aria-hidden />
            </a>
            <span>Relevé du {reviewDate}</span>
            <a href={proof}>Agrément {card} n° {approval}<ArrowUpRight size={15} aria-hidden /></a>
          </div>
          <nav aria-label="Sur cette fiche" className="vr-nav">
            <a href="#sessions">Dates</a><a href="#tarifs">Tarifs</a><a href="#programme">Programme</a><a href="#acces">Accès</a><a href="#questions">Questions</a>
          </nav>
          <div className="vr-pair">
            <div>
              <h2>À qui s’adresse le stage ?</h2>
              <p>Ce stage s’adresse aux chauffeurs titulaires d’une carte professionnelle {card} qui souhaitent la renouveler. En deux jours, vous actualisez vos connaissances pour prendre en charge vos clients, conduire en sécurité et gérer votre activité.</p>
              {job === "vmdtr" && <p>VMDTR signifie « véhicule motorisé à deux ou trois roues ». C’est le nom officiel du moto-taxi.</p>}
              {job === "taxi" && <p>Vous souhaitez exercer dans un autre département ? <a href={internal("/formations/mobilite")}>Consulter la mobilité Taxi</a>.</p>}
              <p>Vous préparez votre première carte ? <a href={internal("/formations/" + job)}>Voir la formation initiale {label}</a>.</p>
              <h3>Inscription et délai d’accès</h3>
              <p>Vous pouvez demander une place jusqu’à la veille du stage. L’école vous confirme la disponibilité et les pièces à fournir. Si la date est complète, demandez à recevoir les suivantes.</p>
            </div>
            <div id="tarifs" tabIndex={-1}>
              <h2>Que couvrent les {price} € ?</h2>
              <p>Le tarif comprend les {hours} h de cours, les supports pédagogiques, le {quiz} et votre attestation de suivi. {job === "vtc" ? "Les frais de renouvellement de la carte restent à votre charge." : "Les démarches de renouvellement de la carte restent à votre charge."}</p>
              <h3>Financement personnel, hors CPF</h3>
              <p>Après confirmation de votre place, vous pouvez régler en 4 fois sans frais avec Alma, sous réserve d’acceptation. Soit 4 mensualités de {(price / 4).toFixed(2).replace(".", ",")} €.</p>
              {payment ?? <a href={internal("/paiement")}>Consulter les modalités de paiement</a>}
            </div>
          </div>
        </div>

        <RenewalProgram job={job} />
        <div className="vr-wrap">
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
          <RenewalQuestions job={job} />
          <div className="vr-end">
            <section><h2>Articles utiles</h2>
              <a href={internal("/blog/formation-continue-renouvellement-carte-professionnelle")}>Préparer son renouvellement</a>
              <a href={internal("/blog/facilites-paiement-formation-taxi-vtc")}>Comprendre le paiement en quatre fois</a>
            </section>
            <a href="#sessions" className="vr-go">Revoir les dates</a>
          </div>
        </div>
      </main>
      <Footer home pilot />
    </div>
  );
}

// La réception des dates, les changements de consentement et la barre mobile
// ne modifient pas le contenu pédagogique déjà livré dans le HTML.
const RenewalHero = memo(function RenewalHero({ job }: { job: Job }) {
  const { label, path, price } = renewalInfo(job);
  const page = pages[path];
  const splitAt = page.h1.indexOf(label);
  return (
    <section className="vr-hero" aria-labelledby="titre-stage">
      <div className="vr-wrap">
        <div className="vr-intro">
          <p className="vr-eyebrow">Renouvellement de carte</p>
          <h1 id="titre-stage">{splitAt < 1 ? page.h1 : <>
            {page.h1.slice(0, splitAt)}<span>{page.h1.slice(splitAt)}</span>
          </>}</h1>
          <div className="vr-fee"><strong>{price} €</strong><span>2 jours · {hours} h en salle</span></div>
          <p className="vr-proof"><Check size={19} aria-hidden /> Attestation remise à la fin du stage</p>
        </div>
        <figure>
          <picture><source media="(max-width: 880px)" srcSet="/images/hero-formation-session-768.webp" />
            <img src="/images/hero-formation-session-1200.webp" alt="Un formateur devant les élèves dans la salle de cours de Montrouge" width="1344" height="896" /></picture>
          <figcaption><MapPin size={16} aria-hidden />3 rue Corneille, Montrouge</figcaption>
        </figure>
      </div>
    </section>
  );
});

const RenewalProgram = memo(function RenewalProgram({ job }: { job: Job }) {
  const { law, decree, articles, regulation } = renewalInfo(job);
  const modules = [
    ["Droit du transport de personnes", "Repérez les règles communes aux métiers du transport public particulier de personnes.", "Distinguez les obligations du conducteur de celles de l’exploitant."],
    regulation,
    ["Sécurité routière", "Repérez les signes de fatigue et les situations à risque en ville.", "Adaptez votre conduite lorsque vous déposez un passager."],
    ["Gestion et développement commercial", "Estimez le coût d’une course en tenant compte du retour à vide.", "Comparez les outils numériques de réservation et de suivi de votre activité."],
  ];
  return (
    <section className="vr-band" id="programme" tabIndex={-1}>
      <div className="vr-wrap vr-columns">
        <div>
          <p className="vr-eyebrow">Les deux journées</p>
          <h2>Au programme</h2>
          <p>Quatre modules de 3 h 30. Les trois premiers sont obligatoires. Pour le quatrième, l’école a retenu la gestion et le développement commercial.</p>
          <a href={law}>Arrêté du {decree}, articles {articles} <ArrowUpRight size={16} aria-hidden /></a>
        </div>
        <div>
          {modules.map(([title, first, second], i) => <details key={title}>
            <summary><span className="vr-count" aria-hidden>0{i + 1}</span>{title}<ChevronDown aria-hidden /></summary>
            <ul><li>{first}</li><li>{second}</li></ul>
          </details>)}
          <h3>Comment se déroule le stage ?</h3>
          <p>En salle, le formateur alterne explications, échanges et cas pratiques. {job === "vtc" ? "Vous répondez à un quiz écrit, puis vous reprenez les réponses avec lui." : "Un quiz permet de vérifier vos acquis pendant le stage."} À l’issue des {hours} h, vous recevez votre attestation de suivi.</p>
        </div>
      </div>
    </section>
  );
});

const RenewalQuestions = memo(function RenewalQuestions({ job }: { job: Job }) {
  const { card, procedure, law, articles } = renewalInfo(job);
  const quiz = job === "vtc" ? "quiz corrigé" : "quiz";
  const questions = [
    [`Quand renouveler ma carte ${card} ?`, <>Vous devez renouveler votre carte professionnelle tous les cinq ans. Anticipez la date d’expiration pour suivre le stage et déposer votre demande. <a href={procedure}>Consultez la démarche officielle</a>.</>],
    ["Dois-je repasser l’examen ?", <>Le stage de renouvellement donne lieu à une attestation de suivi. Vous ne repassez pas l’examen initial pendant ces deux jours. Le {quiz} sert à vérifier vos acquis. <a href={law}>Voir les articles {articles} de l’arrêté</a>.</>],
    ["Quand ma place est-elle confirmée ?", "Après votre demande, l’école vérifie les disponibilités et vous contacte pour confirmer votre inscription. Vous ne payez rien au moment de la demande."],
    ["Quels documents dois-je préparer ?", "Pour demander une place, vos coordonnées suffisent. Gardez votre carte professionnelle et votre pièce d’identité à portée de main pour finaliser le dossier avec l’école."],
    ["Que faire après le stage ?", <>Conservez votre attestation et effectuez votre <a href={procedure}>demande de renouvellement en ligne</a>. La demande de carte est une démarche distincte{job === "vtc" && " et payante"}. L’école ne fixe pas le délai de traitement.</>],
    ["Pourquoi certains avis parlent-ils de Drop Academy ?", "Drop Academy Montrouge est l’ancien nom de l’école. Les avis concernent le même centre, au 3 rue Corneille."],
  ] as const;
  return (
    <section id="questions" className="vr-columns" tabIndex={-1}>
      <div><h2>Questions fréquentes</h2><p>Du choix de la date à la demande de carte.</p></div>
      <div>{questions.map(([q, a]) => <details key={q}>
        <summary>{q}<ChevronDown aria-hidden /></summary><p>{a}</p>
      </details>)}</div>
    </section>
  );
});
