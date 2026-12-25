import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown } from "lucide-react";
import rates from "@/data/tarifs.json";
import { mobilityInfo, type Sector } from "@/course/mobilitySchedule";
import Footer from "../layout/Footer";
import { Classroom, CourseAccess, CourseTrust } from "./CourseShared";
import { withCampaign } from "./courseLinks";

interface Props {
  sector?: Sector;
  search?: string;
  schedule?: ReactNode;
  callBack?: ReactNode;
  contact?: ReactNode;
  payment?: ReactNode;
}

const price = rates.mobiliteGeographique;
const communalProof = "https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20taxis%20communaux%2007%2012%202026.pdf#page=1";
const sectors = {
  "75": {
    name: "Zone des taxis parisiens",
    link: "75 · Taxis parisiens",
    goal: "dans la zone des taxis parisiens",
    example: "Un client vous attend à la gare de Lyon pour rejoindre le palais des congrès de Paris. Comment lui expliquer votre choix d’itinéraire ?",
    rules: "Repérez les stations et les règles de prise en charge autour des gares parisiennes.",
  },
  "92": {
    name: "Taxis communaux des Hauts-de-Seine",
    link: "92 · Hauts-de-Seine",
    goal: "comme taxi communal dans les Hauts-de-Seine",
    example: "Un passager doit rejoindre la préfecture à Nanterre depuis Saint-Cloud. Quels axes et points de repère retenez-vous pour la course ?",
    rules: "Identifiez les règles de stationnement et de prise en charge dans votre commune d’exercice.",
  },
} as const;

function MobilityProgram({ sector }: { sector: Sector }) {
  const { hours } = mobilityInfo(sector);
  const { example, rules } = sectors[sector];
  return <section className="vr-band" id="programme" tabIndex={-1} aria-labelledby="titre-programme">
    <div className="vr-wrap vr-columns">
      <div>
        <p className="vr-eyebrow">{hours} h de formation en salle</p>
        <h2 id="titre-programme">Programme de la mobilité Taxi {sector}</h2>
        <p>{sector === "75" ? "Vous consacrez au moins 7 h à chacun des deux modules obligatoires." : "Le stage comprend deux modules obligatoires de 7 h chacun."}</p>
        <a href="https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000037247792">Arrêté du 11 août 2017, article 2 <ArrowUpRight size={16} aria-hidden /></a>
      </div>
      <div>
        <details>
          <summary><span className="vr-count" aria-hidden>01</span>Connaissance du territoire<ChevronDown aria-hidden /></summary>
          <ul>
            <li>Situez les gares, les hôpitaux, les bâtiments publics et les principaux sites à desservir.</li>
            <li>Choisissez un itinéraire en vous aidant des grands axes et des accès à destination.</li>
          </ul>
        </details>
        <details>
          <summary><span className="vr-count" aria-hidden>02</span>Réglementation locale<ChevronDown aria-hidden /></summary>
          <ul>
            <li>{rules}</li>
            <li>Distinguez une course sur réservation d’une prise en charge en station.</li>
          </ul>
        </details>
        <h3>Comment êtes-vous évalué ?</h3>
        <p>Des quiz pendant le stage permettent de vérifier vos acquis sur le territoire et les règles locales.</p>
        <h3>Un exemple en cours</h3>
        <p>{example}</p>
      </div>
    </div>
  </section>;
}

export default function MobilityContent({ sector, search = "", schedule, contact, callBack, payment }: Props) {
  const internal = (path: string) => withCampaign(path, search);
  const zone = sector && sectors[sector];
  const other = sector === "75" ? "92" : "75";
  const otherLink = internal(mobilityInfo(other).path);
  const access = <CourseAccess contact={contact} callBack={callBack} />;

  return <div className={sector ? "vtc-renew ic-course ic-bridge" : "vtc-renew ic-course br-index"}>
    <main id="contenu" tabIndex={-1}>
      <section className="vr-hero" aria-labelledby="titre-formation">
        <div className="vr-wrap">
          <div className="vr-intro">
            <p className="vr-eyebrow">{zone ? zone.name : "Changer de zone d’exercice"}</p>
            <h1 id="titre-formation">{sector ? mobilityInfo(sector).title : "Mobilité Taxi"} <span>à Montrouge</span></h1>
            <div className="vr-fee"><strong>{price} €</strong><span>En salle</span></div>
            {zone ? <>
              <p className="vr-proof"><Check size={18} aria-hidden />Carte professionnelle Taxi valide requise</p>
              <p className="vr-proof"><Check size={18} aria-hidden />Attestation remise en fin de stage</p>
              <a className="ic-online" href={otherLink}>Voir le {sectors[other].link} <ArrowRight size={16} aria-hidden /></a>
            </> : <p className="vr-proof">Vous avez une carte professionnelle Taxi en cours de validité ? Choisissez la zone où vous souhaitez exercer.</p>}
          </div>
          <Classroom />
        </div>
      </section>

      {sector && zone ? <>
        <div className="vr-wrap">
          <section id="sessions" tabIndex={-1} aria-label={"Sessions de mobilité Taxi " + sector}>
            {schedule ?? <div className="vr-book vr-status">
              <div><h2>Prochaines sessions</h2><p>Demandez une place jusqu’à la veille du stage, selon les disponibilités.</p></div>
              <a className="vr-go" href="tel:+33188750555" data-contact="call" aria-label="Appeler pour les dates">Appeler pour les dates</a>
            </div>}
          </section>
          <CourseTrust job="taxi" proofUrl={sector === "92" ? communalProof : undefined} />
          <div className="vr-pair">
            <div>
              <h2>Ce stage est-il pour vous ?</h2>
              <p>Vous êtes déjà chauffeur de taxi et vous souhaitez exercer {zone.goal}. Votre carte professionnelle Taxi doit être en cours de validité.</p>
              <p>Les deux stages ont lieu à Montrouge. Choisissez celui qui correspond au secteur dans lequel vous comptez prendre en charge vos clients.</p>
              <h3>Quand demander une place ?</h3>
              <p>Vous pouvez faire votre demande jusqu’à la veille du premier cours, selon les places disponibles. L’école vous recontacte pour confirmer votre inscription.</p>
              <p>Vous souhaitez seulement renouveler votre carte ? <a href={internal("/formations/continue-taxi")}>Voir la formation continue Taxi</a>.</p>
            </div>
            <div id="tarifs" tabIndex={-1}>
              <h2>Que couvrent les {price} € ?</h2>
              <p>Le tarif comprend les deux modules en salle et l’attestation de suivi. La demande de place est gratuite.</p>
              <h3>Paiement en 4 fois sans frais</h3>
              <p>Une fois votre place confirmée, vous pouvez régler en 4 mensualités de {price / 4} € avec Alma, sous réserve d’acceptation. Financement personnel, hors CPF.</p>
              {payment ?? <a href={internal("/paiement")} className="vr-link">Modalités de paiement</a>}
            </div>
          </div>
        </div>
        <MobilityProgram sector={sector} />
        <div className="vr-wrap">
          {access}
          <section className="vr-columns" id="questions" tabIndex={-1}>
            <div><p className="vr-eyebrow">Avant de vous inscrire</p><h2>Questions fréquentes</h2></div>
            <div>
              <details><summary>Que préparer pour ma demande ?<ChevronDown aria-hidden /></summary>
                <p>Gardez votre numéro de carte professionnelle Taxi et votre adresse postale à portée de main. L’école vous recontacte pour confirmer la date et les places disponibles.</p>
              </details>
              <details><summary>Puis-je suivre le stage à distance ?<ChevronDown aria-hidden /></summary>
                <p>Les deux modules se suivent en présentiel dans nos locaux à Montrouge.</p>
              </details>
              <details><summary>Puis-je exercer dès la fin du stage ?<ChevronDown aria-hidden /></summary>
                <p>L’école vous remet une attestation de suivi. Pour exercer dans la nouvelle zone, vous devez obtenir l’autorisation {sector === "75" ? "du préfet de police" : "du préfet des Hauts-de-Seine"}.</p>
              </details>
              <details><summary>Pourquoi l’agrément indique-t-il Drop Academy ?<ChevronDown aria-hidden /></summary>
                <p>Drop Academy est le nom qui figure sur la liste de la préfecture pour notre centre du 3 rue Corneille à Montrouge.</p>
              </details>
            </div>
          </section>
          <div className="vr-end">
            <section><h2>Autres formations Taxi</h2>
              <a href={otherLink}>Mobilité Taxi {sectors[other].link}</a>
              <a href={internal("/formations/taxi")}>Première carte Taxi</a>
            </section>
            <a className="vr-go" href="#sessions">Revoir les dates</a>
          </div>
        </div>
      </> : <div className="vr-wrap">
        <div id="sessions">
          <nav id="secteurs" className="br-links" aria-labelledby="titre-zones">
            <h2 id="titre-zones">Où souhaitez-vous exercer ?</h2>
            <div>{(["75", "92"] as const).map(target =>
              <a key={target} href={internal(mobilityInfo(target).path)}>
                {sectors[target].link}<ArrowRight size={18} aria-hidden />
              </a>)}</div>
          </nav>
        </div>
        <section className="vr-columns ic-purpose" aria-labelledby="choix">
          <div><p className="vr-eyebrow">Votre projet</p><h2 id="choix">75 ou 92 ?</h2></div>
          <div>
            <p>Le 75 correspond à la zone des taxis parisiens. Le 92 concerne les taxis communaux des Hauts-de-Seine. Les deux stages ont lieu à la même adresse à Montrouge.</p>
            <p>Vous avez un doute sur votre secteur ? Demandez à l’école de vérifier avec vous avant de réserver une date.</p>
            <p>Vous préparez votre première carte ? <a href={internal("/formations/taxi")}>Voir la formation initiale Taxi</a>.</p>
          </div>
        </section>
        {access}
      </div>}
    </main>
    <Footer home pilot />
  </div>;
}
