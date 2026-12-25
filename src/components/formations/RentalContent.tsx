import type { ReactNode } from "react";
import { ArrowRight, CalendarDays, Check, ChevronDown, MapPin } from "lucide-react";
import { jobs, type Job } from "../preview52/types";
import { rentalJobs, rentalPath, rentalPrice, rentalQuestions, rentalVehicles } from "@/data/rentals";
import pages from "@/data/seoPages.json";
import Footer from "../layout/Footer";
import { CourseAccess, CourseTrust } from "./CourseShared";
import { withCampaign } from "./courseLinks";

interface Props {
  job?: Job;
  search?: string;
  contact?: ReactNode;
  callBack?: ReactNode;
  onRequest?: (job: Job) => void;
}

function StudentInfo({ search, job }: { search: string; job?: Job }) {
  return <div>
    <h2>Déjà élève de l’École T3P ?</h2>
    <p><strong>En salle</strong>, votre première carte ou votre passerelle comprend déjà la conduite et le véhicule d’examen. Contactez l’école pour organiser votre rendez-vous.</p>
    <p><strong>En ligne</strong>, la conduite et le véhicule du premier passage sont sur devis. Le tarif candidat libre ne s’applique pas.</p>
    <a className="vr-link" href={withCampaign("/contact?projet=pratique-en-ligne" + (job ? "&metier=" + job : "") + "#formulaire", search)}>Demander un devis pour la pratique <ArrowRight size={16} aria-hidden /></a>
  </div>;
}

export default function RentalContent({ job, search = "", contact, callBack, onRequest }: Props) {
  const internal = (path: string) => withCampaign(path, search);
  const vehicle = job && rentalVehicles[job];
  const [title, subtitle] = pages[rentalPath(job)].h1.split(" pour ");
  const request = (target: Job, quick = false) => <button
    type="button" className={quick ? "vr-link" : "vr-go"} data-rental={target} aria-haspopup="dialog"
    aria-label={quick ? `Demander une réservation · Examen ${target === "vmdtr" ? "Moto-taxi (VMDTR)" : target.toUpperCase()} · ${rentalPrice[target]} €` : undefined}
    onClick={() => onRequest?.(target)}>
    {quick ? jobs[target] + " · " + rentalPrice[target] + " €" : "Vérifier la disponibilité"} <ArrowRight size={18} aria-hidden />
  </button>;
  return <div className={"vtc-renew ic-course ic-bridge rental" + (job ? "" : " br-index")}>
    <main id="contenu" tabIndex={-1}>
      <section className="vr-hero" aria-labelledby="titre-location">
        <div className="vr-wrap">
          <div className="vr-intro">
            <p className="vr-eyebrow">{job ? jobs[job] + " · Candidat libre" : "Location · Candidat libre"}</p>
            <h1 id="titre-location">{title} <span>pour {subtitle}</span></h1>
            {job && vehicle ? <>
              <div className="vr-fee"><strong>{rentalPrice[job]} €</strong><span>2 h de conduite incluses</span></div>
              <p className="vr-proof"><Check size={18} aria-hidden />{vehicle.feature}</p>
              <p className="vr-proof"><Check size={18} aria-hidden />Accompagnement le jour de l’examen</p>
              <a className="ic-online" href={internal(rentalPath() + "#vehicules")}>Changer de véhicule <ArrowRight size={16} aria-hidden /></a>
            </> : <>
              <p className="vr-proof">Vous passez l’épreuve pratique en Île-de-France ? Chaque location comprend 2 h de conduite et un accompagnement le jour de l’examen.</p>
              <a className="ic-online" href="#eleves">Déjà élève de l’école ? <ArrowRight size={16} aria-hidden /></a>
            </>}
          </div>
          <figure data-vehicle={job}>
            <picture>
              <source media="(max-width: 880px)" srcSet={`/images/location-${job ?? "examen"}-640.webp`} />
              <img src={`/images/location-${job ?? "examen"}-1024.webp`} width="1024" height="576"
                alt={vehicle?.alt ?? "Un taxi et une berline dans une rue parisienne"} />
            </picture>
            <figcaption>Photo d’illustration</figcaption>
          </figure>
        </div>
      </section>
      {job && vehicle ? <>
        <div className="vr-wrap">
          <section id="sessions" tabIndex={-1} aria-labelledby="disponibilite">
            <div className="vr-book">
              <div className="vr-date"><span className="vr-label">Convocation CMA</span><h2 id="disponibilite">Vous avez votre date ?</h2></div>
              <div className="vr-time">
                <p><CalendarDays size={18} aria-hidden />Date et heure de convocation</p>
                <p><MapPin size={18} aria-hidden />Nom du centre d’examen</p>
              </div>
              <div className="vr-action">{request(job)}<p>Sans paiement · L’école vous confirme la disponibilité</p></div>
            </div>
          </section>
          <CourseTrust job={job} rental />
          <section className="vr-pair" id="tarifs" tabIndex={-1}>
            <div>
              <h2>Que couvrent les {rentalPrice[job]} € ?</h2>
              <p>{vehicle.intro}</p>
              <p>{vehicle.detail}</p>
              <p>Cette location s’adresse aux candidats libres. L’inscription à l’examen reste à votre charge.</p>
            </div>
            <StudentInfo search={search} job={job} />
          </section>
        </div>
        <section className="vr-band" id="programme" tabIndex={-1}>
          <div className="vr-wrap vr-columns">
            <div>
              <p className="vr-eyebrow">Examen pratique</p>
              <h2>De la convocation au jour de l’épreuve</h2>
              <p>Vous attendez encore votre convocation ? Vous pouvez déjà poser vos questions à l’équipe.</p>
              <a href="#acces">Contacter l’école <ArrowRight size={16} aria-hidden /></a>
            </div>
            <ol className="rental-steps">
              <li><h3>Envoyez votre demande</h3><p>Recopiez les informations de votre convocation. L’école vérifie la disponibilité du véhicule pour votre centre et votre horaire.</p></li>
              <li><h3>Fixez le rendez-vous</h3><p>Attendez la confirmation de l’école. Vous convenez ensemble du lieu de rendez-vous et des 2 h de conduite, généralement la veille ou le matin de l’épreuve.</p></li>
              <li><h3>Retrouvez votre accompagnateur</h3><p>Apportez votre convocation, votre permis, une pièce d’identité et les autres documents indiqués par la CMA. Le lieu de l’épreuve figure sur votre convocation.</p></li>
            </ol>
          </div>
        </section>
      </> : <div className="vr-wrap">
        <div id="sessions">
          <nav id="vehicules" className="br-links" aria-labelledby="choix-location" tabIndex={-1}>
            <h2 id="choix-location">Quel examen passez-vous ?</h2>
            <div>{rentalJobs.map(target => <a key={target} href={internal(rentalPath(target))}>
              {jobs[target]} · {rentalPrice[target]} € <ArrowRight size={18} aria-hidden />
            </a>)}</div>
          </nav>
        </div>
        <section className="vr-pair" id="eleves" tabIndex={-1}>
          <StudentInfo search={search} />
          <div>
            <h2>Vous avez votre convocation ?</h2>
            <p>Demandez directement la disponibilité pour votre date. Indiquez l’heure et le centre d’examen. L’école vous recontacte pour confirmer, sans paiement à cette étape.</p>
            <div className="rental-quick">{rentalJobs.map(target => <div key={target}>{request(target, true)}</div>)}</div>
          </div>
        </section>
      </div>}
      <div className="vr-wrap">
        <CourseAccess contact={contact} callBack={callBack} />
        {job && <>
          <section className="vr-columns" id="questions" tabIndex={-1}>
            <div><p className="vr-eyebrow">Location {jobs[job]}</p><h2>Questions fréquentes</h2></div>
            <div>{rentalQuestions(job).map(({ question, answer }) => <details key={question}>
              <summary>{question}<ChevronDown aria-hidden /></summary><p>{answer}</p>
            </details>)}</div>
          </section>
          <div className="vr-end" id="vehicules" tabIndex={-1}>
            <section><h2>Autres véhicules d’examen</h2>
              {rentalJobs.filter(other => other !== job).map(other =>
                <a key={other} href={internal(rentalPath(other))}>{jobs[other]} · {rentalPrice[other]} €</a>)}
            </section>
            <a className="vr-go" href="#sessions">Revenir à la disponibilité</a>
          </div>
        </>}
      </div>
    </main>
    <Footer home pilot />
  </div>;
}
