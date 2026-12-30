import { memo, useSyncExternalStore, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { bridgeInfo, initialInfo } from "@/data/initialCourses";
import campus from "@/data/t3pCampus.json";
import type { Job } from "../preview52/types";
import Footer from "../layout/Footer";
import BridgeProgram from "./BridgeProgram";
import { BridgeEligibility, BridgeLinks } from "./BridgeIndex";
import InitialProgram from "./InitialProgram";
import { CourseTrust, CourseAccess } from "./CourseShared";
import rates from "@/data/tarifs.json";
import programmes from "@/data/programmesInitiaux.json";
import CourseOverview, { CourseBanner } from "./CourseOverview";
import { onlinePreparation, withCampaign } from "./courseLinks";

interface Props {
  job: Job;
  bridge?: boolean;
  schedule?: ReactNode;
  callBack?: ReactNode;
  contact?: ReactNode;
  payment?: ReactNode;
  quote?: ReactNode;
  search?: string;
}

const FirstProgram = memo(InitialProgram);
const SecondProgram = memo(BridgeProgram);
const intro = {
  vtc: "Préparez les écrits et la conduite en VTC. Du devis à la facture, vous travaillez chaque étape d’une course sur réservation.",
  taxi: "Préparez les écrits et la conduite en taxi. Vous apprenez à choisir un itinéraire, à utiliser le taximètre et à facturer une course.",
  vmdtr: "Préparez les écrits et la conduite à moto. Vous apprenez à équiper un passager et à adapter votre conduite à ses bagages.",
};
const bridgeIntro = {
  taxi: "Ajoutez le taxi à votre activité. Préparez les deux écrits spécifiques et la conduite avec taximètre.",
  vtc: "Passez au VTC en préparant les deux écrits spécifiques et la prise en charge d’un client sur réservation.",
  vmdtr: "Préparez les deux écrits de la passerelle moto-taxi et entraînez-vous à conduire avec un passager et ses bagages.",
};

function watchWidth(update: () => void) {
  const breakpoint = window.matchMedia("(min-width: 768px)");
  breakpoint.addEventListener("change", update);
  return () => breakpoint.removeEventListener("change", update);
}

function useWide() {
  return useSyncExternalStore(watchWidth, () => window.innerWidth >= 768, () => false);
}

function Subjects({ name, modules, start }: { name: string; modules: typeof programmes.common; start: number }) {
  const wide = useWide();
  return <div role="group" aria-label={name}>
    {modules.map(({ title, topics }, i) => <details key={title} open={wide && start === 6}>
      <summary><span aria-hidden className="vr-count">{String(start + i).padStart(2, "0")}</span><h3>{title}</h3><ChevronDown aria-hidden /></summary>
      <ul>{topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
    </details>)}
  </div>;
}

export default function InitialContent({ job, bridge = false, schedule, callBack, contact, payment, quote, search = "" }: Props) {
  const wide = useWide();
  const { label, price, online, heading, example, articles } = bridge ? bridgeInfo(job) : initialInfo(job);
  const internal = (path: string) => withCampaign(path, search);
  const Program = bridge ? SecondProgram : FirstProgram;
  const duration = bridge ? (job === "taxi" ? rates.dureePasserelleTaxiHeures : rates.dureePasserelleHeures) + " h en salle" : "5 jours ou 10 soirées";
  const course = programmes[job];
  const questions = [
    ...(bridge ? [
      ["Ma carte professionnelle suffit-elle ?", "La CMA demande le relevé d’admissibilité aux écrits complets. Une carte obtenue par équivalence seule ne suffit pas. Si vous avez un doute, demandez à l’école de vérifier votre situation avant tout paiement."],
      ["Puis-je préparer la passerelle en ligne ?", "Oui. Vous révisez la théorie sur T3P Campus. Pour le premier passage, demandez un devis pour la conduite et le véhicule d’examen."],
    ] : []),
    ["Faut-il déjà être inscrit à l’examen ?", "Vous pouvez commencer votre demande de place avant l’inscription à l’examen. Si la clôture de la CMA est passée pour la date visée, choisissez la session uniquement si vous êtes déjà inscrit à l’écrit. Sinon, demandez les prochaines dates."],
    ["Quand ma place est-elle confirmée ?", "Votre demande est gratuite. L’école vérifie les disponibilités et vous recontacte pour confirmer la date, le rythme et les modalités de règlement."],
    ["Que se passe-t-il si je rate l’examen ?", "En salle comme en ligne, vous pouvez reprendre les cours sans repayer la formation après un premier échec à l’écrit. Après un premier échec à la conduite, l’école fournit le véhicule pour le deuxième passage. Les nouveaux frais CMA restent à votre charge."],
    ["La formation donne-t-elle directement la carte ?", "Non. Vous préparez l’écrit et la conduite. Après la réussite de l’examen, vous devez encore effectuer votre demande de carte professionnelle."],
  ];
  return <div className={bridge ? "vtc-renew co-page ic-course ic-bridge" : "vtc-renew co-page ic-course"}>
    <main id="contenu" tabIndex={-1}>
      <CourseBanner exam search={search} title={<>
        {bridge ? "Passerelle" : "Première carte"} {label}<span className="sr-only"> à Montrouge ({price} €) ou en ligne ({online} €)</span>
      </>}>
        {(bridge ? bridgeIntro : intro)[job]}
      </CourseBanner>
      <div data-consent-slot="" />
      <CourseOverview price={price} online={online} onlineUrl={onlinePreparation(job, bridge, search)}
        offerId={bridge ? "passerelle-" + job : "initiale-" + job} duration={duration} taxi={job === "taxi"} search={search}>
        {!bridge && <Subjects name="5 modules communs" modules={programmes.common} start={1} />}
        <Subjects name={"2 modules spécifiques " + course.label} modules={course.modules} start={bridge ? 1 : 6} />
        <div className="co-example">
          {bridge || wide ? <><strong>{bridge ? "En pratique" : heading}</strong><p>{example}</p></>
            : <details><summary>{heading}<ChevronDown aria-hidden /></summary><p>{example}</p></details>}
        </div>
        <a className="co-more" href="#epreuves">Objectifs et conditions d’accès <ChevronDown size={17} aria-hidden /></a>
      </CourseOverview>
      <div className="vr-wrap">
        <h2 className="co-sessions">Sessions de formation</h2>
        <section id="sessions" tabIndex={-1} aria-label={`Sessions de ${bridge ? "passerelle" : "formation initiale"} ${label}`}>
          {schedule ?? <div className="vr-book vr-status"><div><h2>Prochaines sessions</h2>
            <p>Demandez une place jusqu’à la veille de la formation, selon les disponibilités.</p></div>
            <a className="vr-go" href="tel:+33188750555" data-contact="call" aria-label="Appeler pour les dates">Appeler pour les dates</a></div>}
        </section>
        <CourseTrust job={job} />
        {bridge ? <>
          <BridgeEligibility job={job} search={search} />
          <BridgeLinks job={job} search={search} />
        </> : <section className="vr-columns ic-purpose" aria-labelledby="objectif">
          <div><p className="vr-eyebrow">Votre projet</p><h2 id="objectif">Préparer l’examen {label}</h2></div>
          <div>
            {job === "vmdtr" && <p>VMDTR signifie « véhicule motorisé à deux ou trois roues ». C’est le nom officiel du moto-taxi.</p>}
            <p>Vous préparez votre première carte. L’école vous accompagne pour le dossier d’examen, les épreuves écrites et la conduite.</p>
            <p>Vous pouvez demander une place jusqu’à la veille du premier cours, s’il reste des places. L’inscription à l’examen auprès de la Chambre de métiers et de l’artisanat (CMA) a sa propre date limite.</p>
            <p>Vous avez déjà une carte ? <a href={internal("/passerelles/" + job)}>Voir la passerelle</a> ou <a href={internal("/formations/continue-" + job)}>renouveler votre carte</a>.</p>
          </div>
        </section>}
        <section className="vr-pair ic-offers" id="tarifs" tabIndex={-1} aria-label="Tarifs et financement">
          <div>
            <p className="vr-eyebrow">À Montrouge</p><h2>En salle · {price} €</h2>
            <p>{bridge ? "Vous travaillez les deux matières du métier visé." : "Choisissez 5 journées ou 10 soirées."} Le prix comprend les cours, les révisions sur T3P Campus et le premier examen CMA.</p>
            <p><strong>Conduite et véhicule d’examen inclus</strong></p>
            <p>Les nouveaux frais d’examen CMA restent à votre charge en cas de second passage.</p>
            <h3>Paiement en 4 fois sans frais</h3>
            <p>Après confirmation de votre place, vous pouvez régler en 4 mensualités de {(price / 4).toFixed(2).replace(".", ",")} € avec Alma, sous réserve d’acceptation. Financement personnel, hors CPF.</p>
            {payment ?? <a href={internal("/paiement")} className="vr-link">Modalités de paiement</a>}
          </div>
          <div id="en-ligne" tabIndex={-1}>
            <p className="vr-eyebrow">Sur T3P Campus</p><h2>En ligne · {online} €</h2>
            <p>Préparez la théorie à votre rythme. Les cours en ligne et les frais du premier examen CMA sont compris.</p>
            <p><strong>Conduite et véhicule d’examen sur devis au premier passage.</strong> Demandez le tarif de la pratique avant de choisir cette formule.</p>
            {job === "taxi" && <p>La formule en ligne prépare au Taxi parisien. Pour les Hauts-de-Seine (92), vérifiez votre secteur avec l’école avant de vous inscrire.</p>}
            {quote ?? <a className="vr-link" href={internal("/contact")}>Demander un devis pour la pratique</a>}
            <p><a href={campus.url}>Voir la formation sur T3P Campus <ArrowUpRight aria-hidden size={16} /></a></p>
            <p><a href={campus.urlEssai}>Essayer le quiz gratuit <ArrowUpRight aria-hidden size={16} /></a></p>
          </div>
        </section>
      </div>
      <Program job={job} detailsOnly />
      <div className="vr-wrap">
        <CourseAccess contact={contact} callBack={callBack} />
        <section className="vr-columns" id="questions" tabIndex={-1}>
          <div><p className="vr-eyebrow">Avant de vous inscrire</p><h2>Questions fréquentes</h2></div>
          <div>{questions.map(([q, a]) => <details key={q}><summary>{q}<ChevronDown aria-hidden /></summary><p>{a}</p></details>)}</div>
        </section>
        <div className="vr-end">
          <section><h2>Articles utiles</h2>
            {articles.map(([text, slug]) => <a key={slug} href={internal("/blog/" + slug)}>{text}</a>)}
          </section>
          <a href="#programme">Revoir le programme</a>
          <a className="vr-go" href="#sessions">Revoir les dates</a>
        </div>
      </div>
    </main>
    <Footer home pilot />
  </div>;
}
