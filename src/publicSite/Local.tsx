import { Hero, Questions as Faq } from "./Shared";
import "./local.css";
import { activeCities, getLocalFaqs, getTestimonialForCity, type CityData, type LocalFaq } from "@/data/localSeoData";
import {
  DEPARTEMENTS_IDF, METIER_LABELS, SERVICE_PUBLIC_LINKS, getDepartementByCode,
  type DepartementInfo, type Metier,
} from "@/data/departementsIdfData";
import agreements from "@/data/agrements.json";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { schoolPhotos } from "@/data/school";
import { getCanonicalUrl, SITE_URL } from "@/lib/siteConfig";

type Props = { path: string; title: string };
const jobs: Metier[] = ["taxi", "vtc", "vmdtr"];
const centre = "3 rue Corneille, 92120 Montrouge";
const inPerson = "En salle à Montrouge, le premier examen CMA est compris. Conduite et véhicule d’examen inclus.";
const online = "La préparation en ligne sur T3P Campus comprend la théorie et les frais du premier examen. Pour le premier passage, la conduite et le véhicule sont sur devis.";
const failure = "Après un premier échec, vous pouvez revenir en cours pour l’écrit ou disposer du véhicule au deuxième passage en conduite. Ces conditions s’appliquent en salle et en ligne. Les nouveaux frais CMA restent à votre charge.";
const approval = "L’école de Montrouge dispose des agréments de la Préfecture des Hauts-de-Seine n° " + agreements.taxiVtc + " pour le Taxi et le VTC et n° " + agreements.vmdtr + " pour le moto-taxi.";
const indexPath = "/formations/villes";

function Structured({ path, title, faq = [], area }: Props & { faq?: LocalFaq[]; area?: string }) {
  const links = [["Accueil", "/"], ["Formations", "/formations"]];
  if (path !== indexPath) links.push(["Île-de-France", indexPath]);
  links.push([title, path]);
  const school = {
    "@type": ["EducationalOrganization", "LocalBusiness"], "@id": SITE_URL + "/#ecole",
    name: "École T3P", telephone: "+33188750555", email: "montrouge@ecolet3p.fr",
    url: SITE_URL, image: SITE_URL + "/images/ecole-formation-whiteboard-1024.webp",
    address: { "@type": "PostalAddress", streetAddress: "3 rue Corneille", addressLocality: "Montrouge", postalCode: "92120", addressCountry: "FR" },
  };
  const graph = [
    school,
    { "@type": "BreadcrumbList", itemListElement: links.map(([name, href], i) => ({
      "@type": "ListItem", position: i + 1, name, item: getCanonicalUrl(href),
    })) },
    area ? {
      "@type": "Service", name: title, url: getCanonicalUrl(path), provider: { "@id": school["@id"] },
      areaServed: area, offers: { "@type": "Offer", price: rates.initiale, priceCurrency: "EUR", name: "Formation initiale en salle" },
    } : {
      "@type": "ItemList", itemListElement: activeCities.map((city, i) => ({
        "@type": "ListItem", position: i + 1, name: city.name, url: getCanonicalUrl("/formations/" + city.slug),
      })),
    },
    ...(faq.length ? [{ "@type": "FAQPage", mainEntity: faq.map(({ question, answer }) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })) }] : []),
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html:
    JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
  }} />;
}

function Address() {
  return <div className="loc-address ps-panel">
    <strong>École T3P</strong>
    <p>{centre}</p>
    <p>Métro 4 · Mairie de Montrouge<br />Environ 8 minutes à pied</p>
    <a className="ps-link" href="/contact#acces">Préparer mon trajet</a>
  </div>;
}

function Questions({ faq }: { faq: LocalFaq[] }) {
  return <Faq items={faq.map(({ question, answer }) => [question, answer])} />;
}

function Courses({ job, code }: { job?: Metier; code?: string }) {
  const suffix = job === "taxi" && (code === "75" || code === "92") ? "?departement=" + code : "";
  const course = "/formations/" + job + suffix;
  return <section id="sessions" tabIndex={-1} className="ps-section">
    <h2>{job ? "Préparer ma carte " + METIER_LABELS[job].short : "Choisir ma formation"}</h2>
    <div className="ps-grid">
      <article className="ps-panel">
        <h3>En salle · {rates.initiale} €</h3>
        <p>En journée ou en soirée, au même tarif. {inPerson}</p>
        {job ? <><a className="ps-btn" href={course + "#sessions"}>Voir les dates {METIER_LABELS[job].short}</a>
          <p>La demande de place à l’école est distincte de l’inscription à l’examen.</p></> :
          <ul className="ps-list">{jobs.map(id => <li key={id}><a className="ps-link" href={"/formations/" + id + "#sessions"}>
            Formation {METIER_LABELS[id].short} · Voir les dates</a></li>)}</ul>}
      </article>
      <article className="ps-panel">
        <h3>En ligne · {campus.prixFormationEnLigne} €</h3>
        <p>{online}</p>
        {(!job || job === "taxi") && <p>Pour le Taxi en ligne, la préparation porte sur le Taxi parisien. Pour le 92, vérifiez votre secteur avec l’école.</p>}
        <a className="ps-link" href={"/preparation-examen-en-ligne" + (job ? "?metier=" + job + "&objectif=premiere-carte" : "")}>Découvrir la préparation en ligne</a>
      </article>
    </div>
    <p>{failure}</p>
    <p>Après l’examen, deux services facultatifs sont facturés séparément.{" "}
      <a className="ps-link" href="/aide-administrative-creation-entreprise">L’aide aux démarches de création</a> coûte {rates.accompagnementAdmin} € en groupe ou {rates.accompagnementIndividuel} € en individuel.{" "}
      <a className="ps-link" href="/accompagnement-gestion-activite">La formation à la gestion d’activité</a> coûte {rates.gestionEntreprise} €.</p>
    <p>Vous avez déjà une carte professionnelle ? <a className="ps-link" href="/passerelle-vtc-taxi">Ajouter un métier avec une passerelle</a> ou <a className="ps-link" href="/formations#continues">renouveler ma carte</a>.</p>
  </section>;
}

function JobLinks({ dept }: { dept: DepartementInfo }) {
  return <ul className="loc-jobs">{jobs.map(id => <li key={id}>
    <a className="ps-link" href={"/formations/" + id + "/" + dept.code}>
      {METIER_LABELS[id].short} <span className="loc-code">({dept.code})</span>
    </a>
  </li>)}</ul>;
}

function Cities({ cities }: { cities: CityData[] }) {
  return <ul className="loc-links">{cities.map(city => <li key={city.slug}>
    <a href={"/formations/" + city.slug} data-city={[city.name, city.slug, ...city.postalCodes].join(" ")}>
      <strong>{city.name}</strong><span>{city.travelTime}</span>
    </a>
  </li>)}</ul>;
}

function Directory({ title, path }: Props) {
  const groups = DEPARTEMENTS_IDF.map(dept => ({
    dept, cities: activeCities.filter(city => city.departmentCode === dept.code).sort((a, b) => a.name.localeCompare(b.name, "fr")),
  })).filter(group => group.cities.length);
  return <>
    <Structured title={title} path={path} />
    <Hero title={title} eyebrow="Île-de-France" intro="Les cours ont lieu à Montrouge. Retrouvez le trajet depuis votre ville et les démarches pour votre carte professionnelle dans chacun des huit départements."
      actions={[{ href: "#villes", label: "Trouver ma ville" }, { href: "#departements", label: "Choisir mon département" }]} aside={<Address />} />
    <section id="villes" className="ps-section">
      <h2>Venir à l’école</h2>
      <p>Les temps de trajet sont indicatifs. <a className="ps-link" href="/formations/montrouge">Découvrir le centre de Montrouge</a></p>
      <div className="loc-search" hidden>
        <label htmlFor="ville">Ville ou code postal</label>
        <input id="ville" type="search" autoComplete="off" placeholder="Par exemple, Bagneux ou 92220" />
        <p role="status" />
      </div>
      {groups.map(({ dept, cities }) => <div data-city-group="" key={dept.code}>
        <h3>{dept.nom} ({dept.code})</h3><Cities cities={cities} />
      </div>)}
    </section>
    <section className="ps-section" id="departements">
      <h2>Préparer ma carte par département</h2>
      <p>Choisissez votre métier pour retrouver les coordonnées de la préfecture et la liste des médecins agréés.</p>
      <div className="loc-depts">{DEPARTEMENTS_IDF.map(dept =>
        <article className="ps-panel" key={dept.code}><h3>{dept.nom}</h3><JobLinks dept={dept} /></article>)}</div>
    </section>
    <Courses />
  </>;
}

function localCopy(text: string) {
  return text.replace(/,? 7h vers VTC, 14h vers Taxi/g, "")
    .replace(/(\d)€/g, "$1 €");
}

function City({ title, path, city }: Props & { city: CityData }) {
  const dept = getDepartementByCode(city.departmentCode);
  const witness = getTestimonialForCity(city);
  const faq = getLocalFaqs(city).map(({ question, answer }) => ({
    question: localCopy(question), answer: localCopy(answer),
  }));
  const distance = (other: CityData) => Math.hypot(city.latitude - other.latitude,
    (city.longitude - other.longitude) * Math.cos(city.latitude * Math.PI / 180));
  const nearest = activeCities.filter(c => c.slug !== city.slug).sort((a, b) => distance(a) - distance(b)).slice(0, 8);
  const transport = [city.metroAccess, city.busAccess, city.trainAccess, city.tramAccess].filter(Boolean);
  return <>
    <Structured path={path} title={title} area={city.name} faq={faq} />
    <Hero title={title} eyebrow={city.department + " · " + city.postalCodes.join(" / ")}
      intro={"Depuis " + city.name + ", comptez environ " + city.travelTime + " pour rejoindre l’école à Montrouge. Vous pouvez aussi préparer la théorie en ligne."}
      actions={[{ href: "#sessions", label: "Choisir ma formation" }, { href: "#trajet", label: "Voir le trajet" }]} aside={<Address />} />
    <section className="ps-section" id="trajet">
      <div className="ps-grid">
        <div><h2>Le trajet depuis {city.name}</h2><p>{city.detailedAccess || city.localContext}</p>
          <a className="ps-link" href="/contact#acces">Itinéraire et accès à l’école</a></div>
        <article className="ps-panel">
          <h3>À environ {city.distanceFromCenter} du centre</h3>
          <ul className="ps-list">{transport.map(item => <li key={item}>{item}</li>)}</ul>
          {city.nearbyLandmarks?.length ? <p>Repères à proximité de {city.name} · {city.nearbyLandmarks.join(", ")}</p> : null}
        </article>
      </div>
    </section>
    <Courses />
    <section className="ps-section">
      <div className="ps-grid">
        <div><h2>{city.introTitle || "Se former depuis " + city.name}</h2>
          {(city.introText || [city.localContext]).map(text => <p key={text}>{localCopy(text)}</p>)}</div>
        <div>{city.whyChoose?.map(({ title: reason, text }) =>
          <div className="loc-reason" key={reason}><h3>{localCopy(reason)}</h3><p>{localCopy(text)}</p></div>)}</div>
      </div>
      <figure className="loc-quote"><blockquote>{witness.content}</blockquote>
        <figcaption>{witness.name} · {witness.role} · {witness.city}</figcaption></figure>
    </section>
    <Questions faq={faq} />
    <section className="ps-section">
      <h2>Autour de {city.name}</h2>
      <Cities cities={nearest} />
      <a className="ps-link" href={indexPath}>Toutes les villes</a>
      {dept && <><h3>La carte professionnelle {dept.dans}</h3><JobLinks dept={dept} /></>}
    </section>
  </>;
}

function Centre({ title, path }: Props) {
  const towns = activeCities.filter(city => ["bagneux", "chatillon", "malakoff", "vanves", "clamart", "issy-les-moulineaux", "fontenay-aux-roses", "meudon"].includes(city.slug));
  const faq = [
    { question: "Où se trouve l’école ?", answer: centre + ". Depuis le métro Mairie de Montrouge, empruntez la rue Gabriel Péri puis la rue Corneille. Comptez environ huit minutes de marche." },
    { question: "Quels sont les horaires d’accueil ?", answer: "Du lundi au vendredi de 9 h 30 à 12 h 30 et de 13 h 30 à 18 h. Les cours du soir ont lieu de 18 h à 21 h 30." },
    { question: "Comment demander une place ?", answer: "Choisissez votre métier, consultez les dates et faites une demande en ligne. Vous pouvez aussi contacter le centre au 01 88 75 05 55 ou venir à l’accueil." },
    { question: "Quels sont les agréments du centre ?", answer: approval },
    { question: "Puis-je venir des villes voisines ?", answer: "La ligne 4 et les bus desservent le quartier depuis le sud de Paris et les Hauts-de-Seine. Consultez le trajet depuis votre commune ci-dessous." },
    { question: "Puis-je visiter avant de m’inscrire ?", answer: "Oui, demandez un rendez-vous pour découvrir les locaux et rencontrer l’équipe. La visite est gratuite et sans engagement." },
    { question: "Que se passe-t-il après un premier échec ?", answer: failure },
  ];
  return <>
    <Structured title={title} path={path} area="Montrouge" faq={faq} />
    <Hero title={title} eyebrow="Le centre · Hauts-de-Seine" intro="Venez rencontrer l’équipe, découvrir les salles et comparer les cours en journée et en soirée."
      actions={[{ href: "#sessions", label: "Voir les formations" }, { href: "/a-propos#visite", label: "Planifier une visite" }]} aside={<Address />} />
    <section className="ps-section">
      <h2>Au 3 rue Corneille</h2>
      <div className="loc-photos">{[3, 1, 0].map(i => {
        const [id, label] = schoolPhotos[i];
        return <img key={id} width="360" height="270" loading="lazy" decoding="async" src={"/images/ecole-" + id + "-360.webp"} alt={label} />;
      })}</div>
      <div className="ps-grid">
        <div><h3>Accès et accueil</h3><p>Le quartier est desservi par le métro 4 et les lignes de bus 68, 128, 323 et 126. Un parking public se trouve à proximité.</p>
          <a className="ps-link" href="/contact#acces">Voir l’itinéraire et préparer ma venue</a></div>
        <div><h3>Les cours à Montrouge</h3><p>Les salles sont équipées de vidéoprojecteurs et du Wi-Fi. Vous bénéficiez d’un espace de pause et pouvez réviser entre les séances sur T3P Campus.</p>
          <a className="ps-link" href="/a-propos">Découvrir l’équipe et les agréments</a></div>
      </div>
    </section>
    <Courses />
    <section className="ps-section"><h2>Financement et pratique</h2>
      <p>Consultez la <a className="ps-link" href="/paiement">simulation Alma et les conditions de règlement</a> avant de vous engager.</p>
      <a className="ps-link" href="/services/location-vehicule-examen">Candidat libre · Louer un véhicule d’examen</a>
    </section>
    <Questions faq={faq} />
    <section className="ps-section"><h2>Villes voisines</h2><Cities cities={towns} />
      <a className="ps-link" href={indexPath}>Toutes les villes et tous les départements</a></section>
  </>;
}

function Department({ path, title, job, dept }: Props & { job: Metier; dept: DepartementInfo }) {
  const label = METIER_LABELS[job].short;
  const office = dept.prefecture;
  const steps = [
    "Vérifiez les conditions d’accès au métier et les justificatifs à prévoir pour votre permis.",
    "Consultez la liste des médecins agréés pour organiser votre visite médicale.",
    "Choisissez votre préparation et vérifiez les dates de dépôt de votre dossier d’examen.",
    "Passez les épreuves de l’examen T3P organisé par la Chambre de métiers et de l’artisanat.",
    "Consultez la procédure de dépôt de votre demande de carte professionnelle.",
    "Suivez votre demande auprès du service compétent et préparez le démarrage de votre activité.",
  ];
  const faq = [
    { question: "Puis-je étudier à Montrouge si je vis " + dept.dans + " ?", answer: "Oui, vous pouvez suivre les cours en journée ou en soirée à Montrouge. La préparation en ligne est aussi accessible depuis chez vous." },
    { question: "Où déposer mon dossier ?", answer: "Consultez les modalités indiquées par la " + dept.prefectureCourte + " pour identifier le service compétent et les démarches en ligne avant tout déplacement." },
    { question: "Quel délai prévoir pour la carte ?", answer: "Les délais varient selon les dossiers et les départements. Vérifiez le délai annoncé par le service qui traite votre demande." },
    { question: "Quel est le prix de la formation " + label + " ?", answer: rates.initiale + " € en salle ou " + campus.prixFormationEnLigne + " € en ligne. " + online },
  ];
  return <>
    <Structured path={path} title={title} faq={faq} area={dept.nom} />
    <Hero title={title} eyebrow={"Première carte · " + dept.nom}
      intro={"Vous habitez " + dept.dans + " ? Préparez votre carte " + label + " à Montrouge ou en ligne. Retrouvez les contacts utiles pour vos démarches dans le " + dept.code + "."}
      actions={[{ href: "/formations/" + job + (job === "taxi" && ["75", "92"].includes(dept.code) ? "?departement=" + dept.code : "") + "#sessions", label: "Voir les dates " + label }, { href: "#demarches", label: "Mes démarches" }]}
      aside={<Address />} />
    <Courses job={job} code={dept.code} />
    <section className="ps-section" id="demarches">
      <h2>Vos démarches {dept.dans}</h2>
      <div className="ps-grid">
        <article className="ps-panel">
          <h3>{office.nom}</h3>
          <p>{office.adresse}<br />{office.codePostal} {office.ville}</p>
          {office.email && <p><a className="ps-link" href={"mailto:" + office.email}>{office.email}</a></p>}
          {office.telephone && <p>{office.telephone}</p>}
          {office.notes && <p>{office.notes}</p>}
          {job === "vmdtr"
            ? <a className="ps-link" href={agreements.sourceListes}>Centres agréés moto-taxi dans les Hauts-de-Seine</a>
            : <a className="ps-link" href={job === "taxi" ? office.urlTaxi : office.urlVtc}>Démarches {label} de la préfecture</a>}
        </article>
        <article className="ps-panel">
          <h3>Visite médicale et carte professionnelle</h3>
          <p>Pour la visite médicale, consultez la liste publiée par la préfecture. Vérifiez les justificatifs et le formulaire à jour avant le rendez-vous.</p>
          <p><a className="ps-link" href={dept.medecinsAgreesUrl}>Médecins agréés du {dept.code}</a></p>
          {job === "vmdtr"
            ? <a className="ps-link" href="/formations/vmdtr#programme">Prérequis de la formation moto-taxi</a>
            : <a className="ps-link" href={SERVICE_PUBLIC_LINKS[job].fiche}>{SERVICE_PUBLIC_LINKS[job].titre} sur Service Public</a>}
        </article>
      </div>
    </section>
    <section className="ps-section">
      <div className="ps-grid">
        <div><h2>La carte {label} en six étapes</h2>
          <ol className="loc-steps">{steps.map(step => <li key={step}>{step}</li>)}</ol>
          <a className="ps-link" href="/calendrier-examens">Calendrier des examens CMA</a>
        </div>
        <div><h2>Rejoindre Montrouge</h2>
          <p>{centre}. Prenez le métro 4 jusqu’à Mairie de Montrouge. Comptez environ huit minutes à pied par la rue Gabriel Péri puis la rue Corneille.</p>
          <a className="ps-link" href="/contact#acces">Préparer mon trajet</a>
          <h3>Communes du département</h3><p>{dept.communesPrincipales.join(", ")}.</p>
          <a className="ps-link" href="/formations/montrouge">Découvrir le centre</a></div>
      </div>
    </section>
    <Questions faq={faq} />
    <section className="ps-section"><h2>Les cartes professionnelles {dept.dans}</h2>
      <JobLinks dept={dept} /><a className="ps-link" href={indexPath}>Changer de département</a></section>
  </>;
}

export default function Local({ path, title }: Props) {
  if (path === "/formations/montrouge") return <Centre title={title} path={path} />;
  const city = activeCities.find(c => "/formations/" + c.slug === path);
  if (city) return <City path={path} title={title} city={city} />;
  const [, job, code] = /^\/formations\/(taxi|vtc|vmdtr)\/(\d{2})$/.exec(path) || [];
  const dept = getDepartementByCode(code);
  if (dept) return <Department path={path} title={title} dept={dept} job={job as Metier} />;
  return <Directory title={title} path={indexPath} />;
}
