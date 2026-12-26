import { offerName } from "@/data/catalogue";
import { formationsContinues, formationRecupPoints, formationsComplementaires } from "@/data/offreCatalogueData";
import { Choice, Hero, Questions } from "./Shared";

type Info = {
  lead: string;
  program: [string, string][];
  questions: [string, string][];
};
const details: Record<string, Info> = {
  "formation-pmr": {
    lead: "Accueillir un passager à mobilité réduite, l’aider à s’installer et adapter chaque étape du trajet.",
    program: [
      ["Comprendre les besoins", "Handicaps moteurs, sensoriels, cognitifs et psychiques. Repérer les besoins sans décider à la place du passager."],
      ["Préparer le transport", "Les droits des passagers et les obligations du transporteur."],
      ["Communiquer", "Expliquer le trajet et les gestes proposés. Adapter son accueil aux situations délicates."],
      ["S’exercer en situation", "Manipulation du fauteuil, gestes et postures, montée et descente du véhicule."],
    ],
    questions: [
      ["À qui s’adresse le stage ?", "Aux chauffeurs Taxi, VTC et moto-taxi qui souhaitent mieux accueillir les passagers à mobilité réduite."],
      ["Comment se passe le cours ?", "Les exercices s’appuient sur des situations de transport et sur la manipulation de matériel en salle."],
      ["Un justificatif est-il prévu ?", "L’école remet une attestation en fin de formation."],
    ],
  },
  "formation-gestion": {
    lead: "Comparez les façons d’exercer et apprenez à estimer ce qui vous reste après chaque course.",
    program: [
      ["Créer son activité", "Comparer la micro-entreprise, la SASU et l’EURL à partir de scénarios de revenus."],
      ["Organiser ses comptes", "Facturation, impôts, cotisations et TVA selon le mode d’exercice."],
      ["Suivre sa trésorerie", "Intégrer les frais du véhicule, les assurances et les charges récurrentes à son budget."],
      ["Trouver des clients", "Comparer les plateformes, définir son offre et fidéliser sa clientèle directe."],
    ],
    questions: [
      ["Faut-il déjà exercer ?", "Vous pouvez venir pendant votre préparation à l’examen ou une fois votre activité lancée."],
      ["Puis-je préparer un exemple ?", "Oui. Notez votre rythme de travail envisagé et vos principaux frais pour les comparer en cours."],
      ["Quelle différence avec l’aide administrative ?", "Le cours vous apprend à gérer votre activité. L’accompagnement administratif est un service séparé pour préparer vos dossiers."],
    ],
  },
  "formation-anglais": {
    lead: "De la prise en charge à l’arrivée, exercez-vous à dialoguer en anglais avec vos passagers.",
    program: [
      ["Accueillir le passager", "Saluer, se présenter et confirmer une réservation ou une destination."],
      ["Expliquer un itinéraire", "Parler des trajets, des gares, des aéroports et des sites touristiques de la région parisienne."],
      ["Gérer un imprévu", "Annoncer un retard, proposer un changement de trajet ou répondre à une réclamation."],
      ["Pratiquer à l’oral", "Travailler la conversation courante et les formules de politesse à travers des jeux de rôle."],
    ],
    questions: [
      ["Comment sont organisés les cours ?", "Le programme est réparti sur cinq demi-journées."],
      ["Est-ce une préparation complète à l’examen ?", "Ce cours est consacré à l’anglais professionnel. Pour préparer toutes les épreuves, consultez la formation initiale de votre métier."],
    ],
  },
  "formation-admin": {
    lead: "Faites le point sur vos démarches avec l’école et préparez les dossiers qui correspondent à votre projet.",
    program: [
      ["Carte professionnelle", "Réunir les pièces, vérifier le dossier et préparer son suivi."],
      ["Démarches d’activité", "Repérer les inscriptions et les interlocuteurs correspondant à votre métier."],
      ["Création et plateformes", "Préparer les démarches d’entreprise et l’inscription aux plateformes choisies."],
      ["Véhicule et assurances", "Faire le point sur l’immatriculation, les assurances et les documents à prévoir."],
    ],
    questions: [
      ["Que dois-je apporter ?", "Préparez votre pièce d’identité, votre permis, un justificatif de domicile, une photo et vos résultats si vous les avez. L’école précisera la liste selon votre dossier."],
      ["Dois-je avoir suivi ma formation ici ?", "Non. L’école accompagne aussi les chauffeurs formés dans un autre centre."],
      ["Quand aurai-je une réponse des organismes ?", "Le rendez-vous sert à préparer vos démarches. Chaque organisme décide du délai de traitement de votre dossier."],
    ],
  },
  "recup-points": {
    lead: "Un stage de sensibilisation à la sécurité routière en deux jours consécutifs, à Montrouge.",
    program: [
      ["Premier jour", "Analyser des situations de conduite et les facteurs d’accident, notamment la vitesse, l’alcool et les distractions."],
      ["Deuxième jour", "Mieux repérer les situations à risque et réfléchir aux habitudes qui permettent de les éviter."],
    ],
    questions: [
      ["Combien de points puis-je récupérer ?", "Le stage peut permettre de récupérer jusqu’à quatre points selon votre situation. Faites vérifier votre dossier avant de vous déplacer."],
      ["Que dois-je préparer ?", "Munissez-vous de votre permis de conduire, de votre pièce d’identité et, si vous avez reçu un courrier, signalez-le à l’école avant le stage."],
      ["Quand recevrai-je mon attestation ?", "L’attestation est remise à la fin du stage. Conservez-la avec les documents de votre permis."],
    ],
  },
};

export function Service({ path, title }: { path: string; title: string }) {
  const offer = [formationRecupPoints, ...formationsComplementaires].find(item => item.link === path)!;
  const { lead, program, questions } = details[offer.id];
  const admin = offer.id === "formation-admin";
  const points = offer.id === "recup-points";
  const action = admin ? "Demander un accompagnement" : "Demander une place";
  const schema = {
    "@context": "https://schema.org", "@type": admin ? "Service" : "Course",
    name: title, description: lead,
    provider: { "@type": "EducationalOrganization", name: "École T3P", url: "https://ecolet3p.fr" },
    offers: { "@type": "Offer", price: offer.price, priceCurrency: "EUR", url: "https://ecolet3p.fr" + path },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g,"\\u003c") }}/>
    <Hero title={title} eyebrow={points ? "Sécurité routière · Montrouge" : admin ? "Service · Montrouge" : "Formation complémentaire · Montrouge"}
      intro={lead} actions={[{ label: "Voir le programme", href: "#programme" }, { label: "Accès au centre", href: "#acces" }]}
      aside={<div id="demande" tabIndex={-1} className="ps-panel">
        <p className="vr-label">{admin ? "Accompagnement en groupe" : "Tarif du stage"}</p>
        <p className="ps-price">{offer.price} € <small>TTC</small></p>
        <p>{admin ? "Pour un accompagnement individuel à " + offer.priceAlt + " €, contactez l’école avant de régler." :
          "Vous pourrez choisir une date ou demander à être prévenu des prochaines sessions."}</p>
        <div className="ps-actions">
          <button type="button" className="ps-btn" aria-haspopup="dialog" data-register={offer.id}>{action}</button>
          {admin && <a className="ps-link" href="/contact?projet=accompagnement-individuel#formulaire">Demande individuelle</a>}
        </div>
        <p className="ps-note">Sans paiement. L’école confirme {admin ? "le rendez-vous" : "votre place"}.</p>
        <noscript><a href="/contact">Contacter l’école</a></noscript>
      </div>}/>
    <section className="ps-section ps-split" id="programme">
      <div><p className="vr-eyebrow">Programme</p><h2>{offer.duration} à Montrouge</h2>
        <p>3 rue Corneille, 92120 Montrouge</p>
        <a className="ps-link" href="#questions">Questions fréquentes</a>
      </div>
      <ol className="ps-steps">{program.map(([unit, text]) => <li key={unit}><h3>{unit}</h3><p>{text}</p></li>)}</ol>
    </section>
    <section className="ps-section ps-split" id="tarifs">
      <div><h2>Règlement</h2><p>{offer.price} € TTC {admin && "en groupe"} · Financement personnel</p></div>
      <div><p>Attendez la confirmation de l’école et vérifiez les modalités de votre contrat avant de régler.</p>
        {points ? <a href="/contact#formulaire" className="ps-link">Poser une question sur le règlement</a> : <>
          <p>Avec Alma, sous réserve d’acceptation, vous pouvez régler en quatre fois sans frais.</p>
          <div className="ps-actions"><button type="button" className="ps-btn" data-pay={offer.id} aria-haspopup="dialog">
            {admin ? "Groupe · " : ""}Simuler 4 × {(offer.price / 4).toFixed(2).replace(".", ",")} €</button>
            <a href="/paiement" className="ps-link">Comprendre le paiement</a></div>
        </>}
      </div>
    </section>
    <Questions items={questions} />
    <div className="ps-section"><a href="/formations#tarifs" className="ps-link">Retrouver toutes les formations et les tarifs</a></div>
  </>;
}

export function Renewal({ path, title }: { path: string; title: string }) {
  const guide = path === "/renouvellement-carte-professionnelle";
  return <>
    <Hero title={title} eyebrow={guide ? "Guide du conducteur" : "Formation continue · Montrouge"}
      intro={guide ? "Retrouvez les étapes à prévoir entre le stage et la demande de renouvellement de votre carte." :
        "Vous exercez déjà. Choisissez la carte à renouveler pour consulter les dates et le programme de votre métier."}
      actions={[{ label: guide ? "Préparer ma demande" : "Comparer les stages", href: "#programme" }, { label: "Contacter l’école", href: "/contact" }]}
      aside={<div id="metiers"><Choice label="Quelle carte renouvelez-vous ?" items={formationsContinues.map(item =>
        [offerName(item), item.link + "#sessions", item.price + " €"])} /></div>} />
    <section className="ps-section ps-split" id="programme">
      <div><p className="vr-eyebrow">Programme · 14 heures en salle</p><h2>{guide ? "Du stage à la demande" : "Deux jours pour actualiser vos connaissances"}</h2>
        <p>À Montrouge, avec évaluation des acquis par quiz.</p></div>
      <ol className="ps-steps">
        <li><h3>Choisissez votre métier</h3><p>Regardez les dates et vérifiez votre disponibilité pour les deux jours. Préparez votre carte professionnelle.</p></li>
        <li><h3>Suivez la formation continue</h3><p>Réglementation du transport, règles du métier, sécurité routière, gestion et développement commercial.</p></li>
        <li><h3>Conservez votre attestation</h3><p>Elle sert à compléter votre dossier. La délivrance de la carte relève de l’administration.</p>
          <a className="ps-link" href="/ma-carte-professionnelle">Préparer mes démarches</a></li>
      </ol>
    </section>
    <Questions items={[
      ["Jusqu’à quand demander ma place ?", "Jusqu’à la veille du stage, dans la limite des places disponibles. Attendez la confirmation de l’école."],
      ["Puis-je suivre ce stage en ligne ?", "Les formations continues de l’école ont lieu en salle à Montrouge."],
      ["Je souhaite ajouter un métier, quelle formation choisir ?", "Si vous souhaitez préparer une autre carte, renseignez-vous auprès de l’école sur les conditions de la passerelle."],
    ]} />
    <div className="ps-section"><a href="/passerelle-vtc-taxi" className="ps-link">Découvrir les passerelles</a></div>
  </>;
}
