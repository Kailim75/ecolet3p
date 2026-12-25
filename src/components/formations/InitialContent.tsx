import { memo, type ReactNode } from "react";
import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { bridgeInfo, initialInfo } from "@/data/initialCourses";
import campus from "@/data/t3pCampus.json";
import type { Job } from "../preview52/types";
import { useIsMobile } from "@/hooks/use-mobile";
import Footer from "../layout/Footer";
import BridgeProgram from "./BridgeProgram";
import { BridgeEligibility, BridgeLinks } from "./BridgeIndex";
import InitialProgram from "./InitialProgram";
import { Classroom, CourseTrust, CourseAccess } from "./CourseShared";
import { withCampaign } from "./courseLinks";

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
const Hero = memo(function Hero({job, bridge}: {job: Job; bridge: boolean}) {
  const { label, online, price } = bridge ? bridgeInfo(job) : initialInfo(job);
  return <section className="vr-hero" aria-labelledby="titre-formation">
    <div className="vr-wrap">
      <div className="vr-intro">
        <p className="vr-eyebrow">{bridge ? "Seconde carte professionnelle" : "Première carte professionnelle"}</p>
        <h1 id="titre-formation">{bridge ? "Passerelle" : "Formation"} {label} <span>à Montrouge</span>
          <span className="sr-only"> ({price} €) ou en ligne ({online} €)</span>
        </h1>
        <div className="vr-fee"><strong>{price} €</strong><span>En salle{!bridge && " · Jour ou soir"}</span></div>
        <p className="vr-proof"><Check size={18} aria-hidden />Premier examen CMA inclus</p>
        <p className="vr-proof"><Check size={18} aria-hidden />Conduite et véhicule d’examen inclus</p>
        <a className="ic-online" href="#en-ligne">Voir la formule en ligne à {online} € <ArrowUpRight size={16} aria-hidden /></a>
      </div>
      <Classroom />
    </div>
  </section>;
});

export default function InitialContent({ job, bridge = false, schedule, callBack, contact, payment, quote, search = "" }: Props) {
  const { label, price, online, heading, example, articles } = bridge ? bridgeInfo(job) : initialInfo(job);
  const internal = (path: string) => withCampaign(path, search);
  const mobile = useIsMobile();
  const Program = bridge ? SecondProgram : FirstProgram;
  const questions = [
    ...(bridge ? [
      ["Ma carte professionnelle suffit-elle ?", "La CMA demande le relevé d’admissibilité aux écrits complets. Une carte obtenue par équivalence seule ne suffit pas. Si vous avez un doute, demandez à l’école de vérifier votre situation avant tout paiement."],
      ["Puis-je préparer la passerelle en ligne ?", "Oui. Vous révisez la théorie sur T3P Campus. Pour le premier passage, demandez un devis pour la conduite et le véhicule d’examen."],
    ] : []),
    ["Faut-il déjà être inscrit à l’examen ?", "Vous pouvez commencer votre demande de place avant l’inscription à l’examen. Si la clôture de la CMA est passée pour la date visée, choisissez la session uniquement si vous êtes déjà inscrit à l’écrit. Sinon, demandez les prochaines dates."],
    ["Quand ma place est-elle confirmée ?", "Votre demande est gratuite. L’école vérifie les disponibilités et vous recontacte pour confirmer la date, le rythme et les modalités de règlement."],
    ["Que se passe-t-il si je rate l’examen ?", bridge
      ? "En salle comme en ligne, vous pouvez reprendre les cours sans repayer la formation après un premier échec à l’écrit. Après un premier échec à la conduite, l’école fournit le véhicule pour le deuxième passage. Les nouveaux frais CMA restent à votre charge."
      : "Avec la formation en salle, vous pouvez revenir en cours après un échec à l’écrit sans repayer les cours. En cas d’échec à la conduite, l’école fournit le véhicule pour votre deuxième passage."],
    ["La formation donne-t-elle directement la carte ?", "Non. Vous préparez l’écrit et la conduite. Après la réussite de l’examen, vous devez encore effectuer votre demande de carte professionnelle."],
  ];
  return <div className={bridge ? "vtc-renew ic-course ic-bridge" : "vtc-renew ic-course"}>
    <main id="contenu" tabIndex={-1}>
      <Hero job={job} bridge={bridge} />
      <div className="vr-wrap">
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
            {mobile ? <details><summary>{heading}<ChevronDown aria-hidden /></summary><p>{example}</p></details> :
              <><h3>{heading}</h3><p>{example}</p></>}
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
            <p><strong>Conduite et véhicule d’examen sur devis{bridge && " au premier passage"}.</strong> Demandez le tarif de la pratique avant de choisir cette formule.</p>
            {bridge && job === "taxi" && <p>La formule en ligne prépare au Taxi parisien. Pour les Hauts-de-Seine (92), vérifiez votre secteur avec l’école avant de vous inscrire.</p>}
            {quote ?? <a className="vr-link" href={internal("/contact")}>Demander un devis pour la pratique</a>}
            <p><a href={campus.url}>Voir la formation sur T3P Campus <ArrowUpRight aria-hidden size={16} /></a></p>
            <p><a href={campus.urlEssai}>Essayer le quiz gratuit <ArrowUpRight aria-hidden size={16} /></a></p>
          </div>
        </section>
      </div>
      <Program job={job} />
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
          <a className="vr-go" href="#sessions">Revoir les dates</a>
        </div>
      </div>
    </main>
    <Footer home pilot />
  </div>;
}
