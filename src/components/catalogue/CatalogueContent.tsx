import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Calculator, CalendarDays, Check, ChevronDown, ChevronRight, CircleCheck, Star } from "lucide-react";
import { CourseAccess } from "../formations/CourseShared";
import { withCampaign } from "../formations/courseLinks";
import Footer from "../layout/Footer";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "@/lib/avis";
import type { FormationOffer } from "@/data/offreCatalogueData";
import { catalogueSeo, groups, coursesOnline, offerName, programPath } from "@/data/catalogue";
import { onlinePath } from "@/data/online";
import rates from "@/data/tarifs.json";
import { GoalArt } from "@/components/layout/GoalArt";

const reviewDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date(avisGoogle.releveLe));
const monthly = (price: number) => (price / 4).toFixed(2).replace(".", ",");

function Picker({ top = false }: { top?: boolean }) {
  const id = top ? "choix-formation" : "filtre-formation";
  return <div className="cat-picker">
    <label htmlFor={id}>{top ? "Quelle formation cherchez-vous ?" : "Filtrer par formation"}</label>
    <select id={id} defaultValue="">
      <option value="">Toutes les formations</option>
      {groups.map(group => <optgroup key={group.id} label={group.name}>
        {group.offers.filter(f => f.id !== "formation-admin").map(f =>
          <option key={f.id} value={f.id}>{group.id === "continues" ? "Continue " : group.id === "passerelles" ? "Passerelle vers " : group.id === "mobilite" ? "Mobilité " : ""}{offerName(f).replace(/^Vers /, "")}</option>
        )}
      </optgroup>)}
    </select>
  </div>;
}

function Offer({ item, group, terms, search }: { item: FormationOffer; group: string; terms: string; search: string }) {
  const pay = item.category !== "recup-points";
  const assistance = item.id === "formation-admin";
  const label = offerName(item);
  const title = group + " · " + label;
  const simulation = item.priceAlt ? "Simuler les échéances du groupe" : "Simuler les échéances Alma";
  return <li data-offer={item.id}>
    <div className="cat-line">
      <div>
        <a className="cat-program" href={withCampaign(programPath(item), search)}
          aria-label={"Voir la fiche · " + title}>{label} <ArrowRight size={16} aria-hidden /></a>
        <span className="cat-duration">{item.duration}</span>
      </div>
      <div className="cat-price">
        <strong>{item.price} €</strong>{item.priceAlt && " en groupe"}
        {pay && <button type="button" className="cat-payment cat-dynamic" aria-haspopup="dialog"
          data-pay={item.id} title={simulation} aria-describedby={terms}>
          <Calculator size={15} aria-hidden /> 4 × {monthly(item.price)} €<span className="sr-only"> · {simulation} · {title}</span>
        </button>}
        {pay && <noscript><span>4 × {monthly(item.price)} €</span></noscript>}
      </div>
    </div>
    <div className="cat-actions">
      {assistance
        ? <a href={withCampaign("/contact?projet=accompagnement-individuel#formulaire", search)}>Demande individuelle · {item.priceAlt} €</a>
        : <a className="cat-dynamic" href="#sessions" data-calendar={item.id}>
          <Check className="cat-check" size={16} aria-hidden />Voir les dates<span className="sr-only"> · {title}</span>
        </a>}
      <button type="button" className="vr-go cat-dynamic" aria-haspopup="dialog" data-register={item.id}>
        {assistance ? "Demander un accompagnement en groupe" : "Demander une place"}
        <span className="sr-only"> · {title}</span>
      </button>
    </div>
  </li>;
}

// Les six familles tarifaires gardent leurs propres identifiants. Le menu
// rassemble simplement le permis à points et les autres services.
const projects = groups.filter(group => group.id !== "recup-points").map(group => {
  if (group.id === "complementaires") return {
    ...group, name: "Autres services", goal: "Stages et accompagnement",
    offers: groups.filter(g => g.id === "recup-points" || g.id === group.id).flatMap(g => g.offers),
  };
  return group.id === "mobilite" ? { ...group, name: "Mobilité taxi", goal: "Changer de zone" } : group;
});
type Project = typeof projects[number];

function Icon({ index }: { index: number }) {
  return index === 4 ? <BookOpen strokeWidth={1.6} aria-hidden /> : <GoalArt index={index} />;
}

function ProjectMenu() {
  return <aside className="cat-menu">
    <h2 className="cat-minor">Votre projet</h2>
    <nav aria-label="Choisir un projet">
      {projects.map(({ id, name }, index) => <a key={id} href={"#" + id} data-project-link={id}
        aria-current={id === "initiales" ? "true" : undefined}>
        <Icon index={index} /><span>{name}</span><ChevronRight size={18} aria-hidden />
      </a>)}
    </nav>
    <label className="cat-mobile cat-dynamic">
      <span className="cat-minor">Votre projet</span>
      <span className="cat-select">
        {projects.map(({ id }, index) => <span key={id} data-project-icon={id} hidden={id !== "initiales"}><Icon index={index} /></span>)}
        <select id="projet-catalogue" defaultValue="initiales">
          {projects.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        <ChevronDown size={22} aria-hidden />
      </span>
    </label>
  </aside>;
}

function FormatComparison({ project, online }: { project: Project; online: typeof coursesOnline[number] }) {
  return <>
    <div className="cat-compare" role="group" aria-label="Choisir la formule">
      {[false, true].map(web => <button key={String(web)} type="button" className="cat-choice"
        data-format={web ? "online" : "room"} aria-pressed={!web}>
        <span className="cat-choice-name">{web ? "En ligne" : "En salle"}
          <span className="cat-mark"><Check size={15} strokeWidth={3} aria-hidden /></span>
        </span>
        <span className="cat-choice-price">{web ? online.price : project.price} €</span>
        <span className="cat-choice-info">Conduite et véhicule {web ? "sur devis" : "inclus"}</span>
      </button>)}
    </div>
    <p className="cat-both"><CircleCheck size={19} aria-hidden /> Frais du premier examen inclus dans les deux formules.</p>
    <h3 className="cat-minor">{project.id === "passerelles" ? "Métier visé" : "Choisissez votre métier"}</h3>
  </>;
}

// Une fiche initiale par métier sans présélectionner un rythme. Les deux
// offres distinctes restent accessibles dans les actions et le calendrier.
function CourseRows({ project, selectable, web = false, search }: {
  project: Project; selectable: boolean; web?: boolean; search: string;
}) {
  const paths = new Map<string, FormationOffer[]>();
  for (const offer of project.offers) {
    const path = offer.format ? programPath(offer).split("?")[0] : programPath(offer);
    const variants = paths.get(path) ?? [];
    variants.push(offer);
    paths.set(path, variants);
  }
  return <ul className="cat-list" data-mode={web ? "online" : "room"} hidden={web}>
    {Array.from(paths, ([path, variants]) => {
      const offer = variants[0];
      const name = offerName(offer).replace(/^Vers /, "").split(" · ")[0];
      const duration = web ? (name === "Taxi" ? "Taxis parisiens · 92 à confirmer" : "À votre rythme sur T3P Campus")
        : variants.map(f => f.duration.replace(" selon le planning", "").replace("journées", "jours")).join(" ou ");
      return <li key={path} id={offer.category === "recup-points" ? offer.id : undefined}>
        <a className="cat-course" href={withCampaign(path + (web ? "?formule=en-ligne" : ""), search)}>
          <span className="cat-name"><strong>{name}</strong><small>{duration}{offer.priceAlt && " · en groupe"}</small></span>
          {selectable ? <>
            <span className="cat-see">Voir la fiche</span><span className="sr-only"> {project.name} {web ? "en ligne" : "en salle"}</span>
          </> : <strong>{offer.price} €</strong>}
          <ArrowRight size={22} aria-hidden />
        </a>
      </li>;
    })}
  </ul>;
}

function ProjectPanel({ project, search }: { project: Project; search: string }) {
  const { id, offers, name, goal } = project;
  const objective = id === "initiales" ? "premiere-carte" : id === "passerelles" ? "passerelle" :
    id === "continues" ? "renouvellement" : id === "mobilite" ? "mobilite" : undefined;
  const online = coursesOnline.find(course => course.goal === objective);
  const assistance = offers.find(offer => offer.priceAlt);
  return <section id={id} className="cat-panel" data-objective={objective} tabIndex={-1} aria-labelledby={"titre-" + id}>
    <h2 id={"titre-" + id}>{goal}</h2>
    {online ? <FormatComparison project={project} online={online} /> : <>
      <p className="cat-deck">{id === "continues" ? "Deux jours en salle avec remise d’une attestation à la fin du stage." : project.intro}</p>
      <div className="cat-head cat-minor" aria-hidden="true">
        <span>{id === "mobilite" ? "Secteur" : assistance ? "Prestation" : "Métier"}</span>
        <span>{assistance ? "Tarif" : "En salle"}</span>
      </div>
    </>}
    <div aria-live="polite">
      <CourseRows project={project} selectable={!!online} search={search} />
      {online && <CourseRows project={project} selectable web search={search} />}
    </div>
    {assistance && <p className="cat-note">L’accompagnement administratif coûte {assistance.price} € en groupe ou {assistance.priceAlt} € en individuel.</p>}
    <p className="cat-note">Tarifs TTC · Financement personnel, hors CPF.</p>
    {id === "mobilite" && <a className="cat-more" href={withCampaign("/formations/mobilite", search)}>Comparer les deux zones <ArrowRight size={16} aria-hidden /></a>}
    {assistance && <a className="cat-more" href={withCampaign("/services/location-vehicule-examen", search)}>Location de véhicule d’examen <ArrowRight size={16} aria-hidden /></a>}
    {online && <a className="cat-more" data-mode="online" hidden href={withCampaign("/contact?projet=pratique-en-ligne#formulaire", search)}>Demander le devis pratique <ArrowRight size={16} aria-hidden /></a>}
    <details className="cat-group cat-quick" data-mode="room">
      <summary>Dates, demandes de place et paiement en 4 fois <ChevronDown size={18} aria-hidden /></summary>
      {id === "continues" && <p>Supports de cours, quiz et attestation inclus.</p>}
      <p id={"conditions-alma-" + id}>Cliquez sur les 4 mensualités pour une simulation sans engagement. Paiement sans frais après validation du dossier et du contrat par l’école, sous réserve d’acceptation par Alma.</p>
      <ul>{offers.map(f => <Offer key={f.id} item={f} group={name} terms={"conditions-alma-" + id} search={search} />)}</ul>
    </details>
  </section>;
}

type Props = { title?: string; search?: string; contact?: ReactNode; callback?: ReactNode };

export default function CatalogueContent({ title = catalogueSeo.h1, search = "", contact, callback }: Props) {
  const link = (path: string) => withCampaign(path, search);
  const shortTitle = "Nos formations";
  return <div className="vtc-renew catalogue">
    <main id="contenu" tabIndex={-1}>
      <section className="cat-banner" aria-labelledby="titre-catalogue">
        <div className="cat-photo"><img src="/images/ecole-salle-formation-equipee-1024.webp" alt="" /></div>
        <div className="vr-wrap">
          <div className="vr-eyebrow">École T3P · Montrouge</div>
          <h1 id="titre-catalogue">{title.startsWith(shortTitle + " ") ? <>{shortTitle}<span className="sr-only">{title.slice(shortTitle.length)}</span></> : title}</h1>
          <a href="#sessions"><CalendarDays size={19} aria-hidden /> Calendrier des sessions <ArrowRight size={19} aria-hidden /></a>
        </div>
      </section>
      <div data-consent-slot="" />
      <div className="vr-wrap" id="packs" tabIndex={-1}>
        <div className="cat-layout" id="tarifs" tabIndex={-1}>
          <ProjectMenu />
          <div>{projects.map(project => <ProjectPanel key={project.id} project={project} search={search} />)}</div>
        </div>
        <div className="vr-book cat-search">
          <div className="vr-date">
            <p className="vr-label"><CalendarDays size={18} aria-hidden /> Calendrier</p>
            <h2>Trouver une session</h2>
          </div>
          <Picker top />
          <div className="vr-action"><a href="#sessions" className="vr-go">Voir les dates <ArrowDown size={18} aria-hidden /></a></div>
        </div>
        <div className="vr-trust">
          <a href={urlAvisGoogle} className="vr-rating" rel="noreferrer">
            <Star size={18} fill="currentColor" aria-hidden /><strong>{noteGoogle}/5</strong>
            <span>{libelleAvisGoogle}</span><ArrowUpRight size={15} aria-hidden />
          </a>
          <span>Relevé du {reviewDate}</span>
          <a href={link("/a-propos")}>Découvrir l’école <ArrowRight size={16} aria-hidden /></a>
        </div>

      </div>

      <div className="vr-band">
        <section className="vr-wrap cat-group" id="en-ligne" tabIndex={-1}>
          <div>
            <p className="vr-eyebrow">T3P Campus</p>
            <h2>Se préparer en ligne</h2>
            <p>Suivez les cours à votre rythme. Les tarifs comprennent la théorie et les frais du premier examen.</p>
            <p><a href={link(onlinePath + "#tarifs")}>Comparer les formules <ArrowRight size={16} aria-hidden /></a></p>
          </div>
          <div>
            {coursesOnline.map(offer => <div key={offer.goal} className="cat-line">
              <a className="cat-program" href={link(offer.goal === "premiere-carte" ? onlinePath : onlinePath + "?objectif=passerelle#tarifs")}>{offer.title} <ArrowRight size={16} aria-hidden /></a>
              <strong>{offer.price} €</strong>
            </div>)}
            <p><strong>Conduite et véhicule du premier passage sur devis.</strong> Pour une première carte, si ce devis dépasse {rates.initiale - coursesOnline[0].price} €, la formation en salle revient moins cher.</p>
            <p><a href={link("/contact?projet=pratique-en-ligne#formulaire")}>Demander le devis pratique</a></p>
          </div>
        </section>
      </div>

      <div className="vr-wrap">
        <section id="sessions" tabIndex={-1} aria-labelledby="titre-sessions">
          <div className="cat-heading">
            <div><p className="vr-eyebrow">Calendrier de l’école</p><h2 id="titre-sessions">Prochaines sessions</h2></div>
            <Picker />
          </div>
          <p>La demande ne réserve pas de place. L’inscription à l’examen reste une démarche distincte.</p>
          <div className="cat-results">
            <div className="cat-count">
              <p role="status" id="etat-dates" />
              <button type="button" data-clear="" hidden>Effacer le filtre</button>
            </div>
            <div data-dates="" />
            <button type="button" hidden data-more="">Afficher toutes les dates</button>
            <button type="button" hidden data-remind="" className="cat-alternate" aria-haspopup="dialog">
              Être rappelé pour d’autres dates <ArrowRight size={16} aria-hidden />
            </button>
            <noscript>Pour les dates, appelez le 01 88 75 05 55 ou contactez l’école.</noscript>
          </div>
          <div className="cat-help">
            <a href={link("/contact#formulaire")}>Écrire à l’école</a>
            <a href={link("/calendrier-examens#frais-cma")}>Consulter le barème CMA</a>
          </div>
        </section>
        <section className="vr-columns" id="questions" tabIndex={-1}>
          <h2>Avant de vous inscrire</h2>
          <div>
            <details><summary>Et si j’échoue au premier passage ? <ChevronDown size={18} aria-hidden /></summary>
              <p>En salle et en ligne, pour les formations avec examen, vous pouvez reprendre les cours sans repayer la formation en cas d’échec à l’écrit.</p>
              <p>Après un échec à la conduite, l’école fournit le véhicule pour le deuxième passage. Les nouveaux frais d’examen CMA restent à votre charge.</p></details>
            <details><summary>Puis-je louer un véhicule pour l’examen ? <ChevronDown size={18} aria-hidden /></summary>
              <p>Vous préparez l’examen en candidat libre ? Consultez les <a href={link("/services/location-vehicule-examen")}>locations de véhicules d’examen</a>. Pour les cours en ligne, demandez le devis pratique associé à votre formation.</p></details>
            <details><summary>Comment choisir ma formation ? <ChevronDown size={18} aria-hidden /></summary>
              <p>Indiquez à l’équipe le métier visé, si vous avez déjà une carte et vos disponibilités. <a href={link("/contact")}>Demander conseil</a></p></details>
          </div>
        </section>
      </div>
      <div className="vr-band"><div className="vr-wrap"><CourseAccess contact={contact} callBack={callback} /></div></div>
      <div className="vr-wrap"><div className="vr-end">
        <section><h2>Besoin d’un devis ?</h2>
          <a href={link("/contact#formulaire")}>Contacter l’école</a><a href={link("/nos-chiffres")}>Consulter nos indicateurs</a>
        </section>
        <a href="#sessions" className="vr-go">Voir les sessions <ArrowRight size={17} aria-hidden /></a>
      </div></div>
    </main>
    <Footer home pilot />
  </div>;
}
