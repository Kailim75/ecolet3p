import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Star } from "lucide-react";
import { CourseAccess } from "../formations/CourseShared";
import { withCampaign } from "../formations/courseLinks";
import Footer from "../layout/Footer";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "@/lib/avis";
import type { FormationOffer } from "@/data/offreCatalogueData";
import { catalogueSeo, groups, coursesOnline, offerName, programPath } from "@/data/catalogue";
import { onlinePath } from "@/data/online";
import rates from "@/data/tarifs.json";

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

function Offer({ item, group, search }: { item: FormationOffer; group: string; search: string }) {
  const pay = item.category !== "recup-points";
  const label = offerName(item);
  const title = group + " · " + label;
  return <li data-offer={item.id}>
    <div className="cat-line">
      <a className="cat-program" href={withCampaign(programPath(item), search)}
        aria-label={"Voir la fiche · " + title}>{label} <ArrowRight size={16} aria-hidden /></a>
      <div className="cat-price">
        <strong>{item.price} €{item.priceAlt && " en groupe"}</strong>
        {pay && <span>4 × {monthly(item.price)} €</span>}
        {item.priceAlt && <span>{item.priceAlt} € en individuel</span>}
      </div>
    </div>
    <details>
      <summary>Choisir<span className="sr-only"> · {title}</span> <ChevronDown size={16} aria-hidden /></summary>
      <div className="cat-actions">
        {item.id !== "formation-admin" && <a href="#sessions" data-calendar={item.id}>Voir les dates</a>}
        <button type="button" className="vr-go" aria-haspopup="dialog" data-register={item.id}>
          {item.id === "formation-admin" ? "Demander un accompagnement" : "Demander une place"}
        </button>
        {item.id === "formation-admin" && <a href={withCampaign("/contact?projet=accompagnement-individuel#formulaire", search)}>Demande individuelle · {item.priceAlt} €</a>}
        {pay && <button type="button" className="cat-payment" aria-haspopup="dialog" data-pay={item.id}>
          {item.priceAlt ? "Simuler les échéances du groupe" : "Simuler les échéances Alma"}
        </button>}
        {pay && <small>Simulation sans engagement. Règlement après validation du dossier et du contrat par l’école, sous réserve d’acceptation par Alma.</small>}
      </div>
    </details>
  </li>;
}

type Props = { title?: string; search?: string; contact?: ReactNode; callback?: ReactNode };

export default function CatalogueContent({ title = catalogueSeo.h1, search = "", contact, callback }: Props) {
  const link = (path: string) => withCampaign(path, search);
  const split = title.indexOf("Taxi");
  return <div className="vtc-renew catalogue">
    <main id="contenu" tabIndex={-1}>
      <section className="vr-hero" aria-labelledby="titre-catalogue">
        <div className="vr-wrap">
          <div className="vr-intro">
            <p className="vr-eyebrow">École T3P · Montrouge</p>
            <h1 id="titre-catalogue">{split <= 0 ? title : <>{title.slice(0, split)}<span>{title.slice(split)}</span></>}</h1>
            <p className="vr-proof">Comparez les tarifs en salle et en ligne, puis choisissez votre session.</p>
            <div className="cat-links">
              <a href="#tarifs">Tous les tarifs <ArrowDown size={16} aria-hidden /></a>
              <a href="#en-ligne">Formation en ligne <ArrowRight size={16} aria-hidden /></a>
            </div>
          </div>
          <div data-consent-slot="" />
          <nav className="cat-guide" aria-label="Choisir par objectif">
            <p className="vr-label">En salle · Quel est votre projet ?</p>
            {groups.slice(0, 4).map(g => <a key={g.id} href={"#" + g.id}>
              <span>{g.goal}</span><strong>{g.id === "continues" && "dès "}{g.price} €</strong><ArrowRight size={18} aria-hidden />
            </a>)}
          </nav>
        </div>
      </section>

      <div className="vr-wrap">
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

        <div id="packs" tabIndex={-1}><section id="tarifs" tabIndex={-1} aria-labelledby="prix-catalogue">
          <div className="cat-heading">
            <h2 id="prix-catalogue">Les tarifs en salle</h2>
            <p>Prix TTC. Paiement personnel, hors CPF. Le règlement en 4 fois sans frais est soumis à l’acceptation d’Alma.</p>
          </div>
          <nav className="vr-nav" aria-label="Accès aux tarifs">
            {groups.map(g => <a key={g.id} href={"#" + g.id}>
              {g.id === "complementaires" ? "Autres services" : g.id === "recup-points" ? "Permis à points" : g.name}
            </a>)}
          </nav>
          {groups.map(g => <section key={g.id} id={g.id} tabIndex={-1} className="cat-group" aria-labelledby={"titre-" + g.id}>
            <div>
              <h3 id={"titre-" + g.id}>{g.name}</h3>
              <p>{g.intro}</p>
              {(g.id === "initiales" || g.id === "passerelles") && <p><strong>Conduite et véhicule d’examen inclus.</strong></p>}
              {g.id === "mobilite" && <p><a href={link("/formations/mobilite")}>Comparer les deux zones</a></p>}
            </div>
            <ul>{g.offers.map(f => <Offer key={f.id} item={f} group={g.name} search={search} />)}</ul>
          </section>)}
        </section></div>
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
          <p>La demande ne réserve pas de place. L’école vous confirme la disponibilité. L’inscription à l’examen reste une démarche distincte.</p>
          <div className="cat-results">
            <p role="status" id="etat-dates" />
            <div data-dates="" />
            <button type="button" hidden data-more="">Afficher toutes les dates</button>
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
