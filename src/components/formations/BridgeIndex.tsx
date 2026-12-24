import { ArrowRight, ArrowUpRight } from "lucide-react";
import { bridgeInfo } from "@/data/initialCourses";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import Footer from "../layout/Footer";
import CallbackLink from "../layout/CallbackLink";
import { jobs, type Job } from "../preview52/types";
import { withCampaign } from "./courseLinks";
import { Classroom, CourseAccess } from "./CourseShared";

const destinations = Object.keys(jobs) as Job[];
type Options = { job?: Job; search: string };

export function BridgeLinks({ job, search }: Options) {
  return <nav id="metiers" aria-labelledby="destinations" className="br-links">
    <h2 id="destinations">{job ? "Métier visé" : "Quel métier visez-vous ?"}</h2>
    <div>{destinations.map(target =>
      <a key={target} aria-current={job === target ? "page" : undefined} href={withCampaign(bridgeInfo(target).path, search)}>
        {jobs[target]}<ArrowRight size={18} aria-hidden />
      </a>)}</div>
  </nav>;
}

const from = { vtc: "Taxi ou moto-taxi", taxi: "VTC ou moto-taxi", vmdtr: "Taxi ou VTC" };
export function BridgeEligibility({ job, search }: Options) {
  return <section className="vr-columns ic-purpose" aria-labelledby="objectif">
    <div><p className="vr-eyebrow">Votre admissibilité</p><h2 id="objectif">Puis-je faire cette passerelle ?</h2></div>
    <div>
      <p>Vous devez avoir réussi les écrits complets {job ? from[job] : "d’un autre métier T3P"}. Munissez-vous de votre relevé de résultats.</p>
      <p>Vous avez <strong>3 ans à compter de la notification de votre admissibilité</strong> pour passer les deux écrits spécifiques{job && " " + bridgeInfo(job).label}. C’est la date de ces épreuves qui compte. Si l’échéance approche, faites vérifier la date par la CMA.</p>
      <p><a href="https://www.cma-idf.fr/sites/default/files/2024-12/R%C3%A8glement%20taxiVTCVMDTR_decembre2024.pdf#page=5">Règlement de la CMA, article III.4 <ArrowUpRight size={15} aria-hidden /></a></p>
      {job === "vmdtr" && <p>La carte moto-taxi correspond à la catégorie VMDTR, pour le transport de personnes à deux ou trois roues motorisées.</p>}
      <h3>Quand demander une place ?</h3>
      <p>Vous pouvez faire votre demande jusqu’à la veille du premier cours, selon les places disponibles. L’inscription à l’examen auprès de la Chambre de métiers et de l’artisanat (CMA) a sa propre date limite.</p>
      {job && <p>Vous n’avez pas validé les écrits complets ou le délai est dépassé ? <a href={withCampaign("/formations/" + job, search)}>Voir la formation initiale {bridgeInfo(job).label}</a>.</p>}
    </div>
  </section>;
}

export default function BridgeIndex({ search = "" }: { search?: string }) {
  return <div className="vtc-renew ic-course br-index">
    <main id="contenu" tabIndex={-1}>
      <section className="vr-hero" aria-labelledby="titre-formation">
        <div className="vr-wrap">
          <div className="vr-intro">
            <p className="vr-eyebrow">Seconde carte professionnelle</p>
            <h1 id="titre-formation">Passerelles <span>VTC, Taxi et moto-taxi</span></h1>
            <div className="vr-fee"><strong>{rates.passerelle} €</strong><span>En salle à Montrouge</span></div>
            <p className="vr-proof">Premier examen CMA inclus. Conduite et véhicule d’examen inclus.</p>
            <p className="vr-proof">En ligne à {campus.prixPasserelleEnLigne} € avec le premier examen. Pratique sur devis.</p>
          </div>
          <Classroom />
        </div>
      </section>
      <div className="vr-wrap">
        <div id="sessions"><BridgeLinks search={search} /></div>
        <BridgeEligibility search={search} />
        <CourseAccess callBack={<CallbackLink className="vr-link">Être rappelé</CallbackLink>} />
      </div>
    </main>
    <Footer home pilot />
  </div>;
}
