import { exams } from "@/components/preview52/schedule";
import { convocations, sourcesCma } from "@/data/cma2027";
import { DEPARTEMENTS_IDF } from "@/data/departementsIdfData";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { demarches } from "@/lib/cartePro";
import { Hero } from "./Shared";
import "./tools.css";

type Props = { path: string; title: string };
const dates = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const jour = (iso: string) => dates.format(new Date(iso + "T12:00:00Z"));
const external = { target: "_blank", rel: "noopener noreferrer" };
const catalogue = { href: "/formations#sessions", label: "Voir les dates de cours" };
const phone = <a href="tel:+33188750555">01 88 75 05 55</a>;

const fees = [
  ["Examen complet", rates.fraisExamenCMA, rates.cma2027.examenComplet],
  ["Passerelle", rates.fraisExamenPasserelle, rates.cma2027.passerelle],
  ["Pratique seule", rates.fraisAdmissionSeule, rates.cma2027.admissionSeule],
];

function Calendar({ title }: Pick<Props, "title">) {
  return <div data-ps-tool="calendar">
    <Hero title={title} eyebrow="Île-de-France · Taxi, VTC et moto-taxi"
      intro="Une inscription en cours ne réserve pas de place à l’examen. La CMA doit valider votre dossier et votre paiement avant midi, heure de Paris, le jour de la clôture."
      actions={[{ href: "#ecrits", label: "Dates des écrits" }, catalogue]}
      aside={<div className="pt-summary">
        <p className="pt-kicker" data-next-label>Épreuves écrites de 2027</p>
        <strong data-next-date>{exams.length} sessions</strong>
        <p data-next-written>Consultez les dates prévisionnelles et les clôtures.</p>
        <a href="#pratique">Trouver ma période de conduite</a>
      </div>} />
    <section className="ps-section" id="ecrits" tabIndex={-1}>
      <nav className="ps-nav" aria-label="Calendrier des examens">
        <a href="#pratique">Pratique par département</a>
        <a href="#frais-cma">Frais d’examen</a>
        <a href="#apres-examen">Après l’examen</a>
      </nav>
      <h2>Épreuves écrites de 2027</h2>
      <p>Les dates sont prévisionnelles. Seule votre convocation confirme le jour, l’heure et le lieu.</p>
      <ol className="pt-dates">
        {exams.map(({ written, cutoff }) => <li key={written} data-written={written} data-cutoff={cutoff}>
          <div><p>Écrit à partir du</p><h3><time dateTime={written}>{jour(written)}</time></h3></div>
          <div><p data-deadline>Clôture le</p>
            <time dateTime={cutoff}>{jour(cutoff)} à 12 h</time>
          </div>
          <p>Convocations prévues du {convocations[written.slice(0, 7)]}.</p>
        </li>)}
      </ol>
      <a className="ps-link" href={sourcesCma.ecrit} {...external}>Calendrier de l’écrit (PDF)</a>
    </section>
    <section className="ps-section ps-grid" id="pratique" tabIndex={-1}>
      <div>
        <h2>Épreuve pratique</h2>
        <p>Après la réussite de l’écrit, recherchez la période prévue pour votre département d’examen. Retrouvez votre convocation sur <a href="https://www.exament3p.fr/" {...external}>ExamenT3P</a>.</p>
        <a className="ps-link" href={sourcesCma.pratique} {...external}>Calendrier de la pratique (PDF)</a>
      </div>
      <div className="ps-panel pt-picker">
        <label htmlFor="session-ecrit">Session de l’écrit</label>
        <select id="session-ecrit" defaultValue="">
          <option value="">Choisir la session</option>
          {exams.map(({written}) => <option key={written} value={written.slice(0, 7)}>À partir du {jour(written)}</option>)}
        </select>
        <label htmlFor="departement-examen">Département d’examen</label>
        <select id="departement-examen" defaultValue="">
          <option value="">Choisir le département</option>
          {DEPARTEMENTS_IDF.map(({code, nom}) => <option key={code} value={code}>{code} · {nom}</option>)}
        </select>
        <p id="periode-conduite" role="status">Choisissez une session et un département pour afficher les dates de conduite.</p>
        <noscript>Consultez le calendrier pratique en PDF pour retrouver votre période de conduite.</noscript>
      </div>
    </section>
    <section id="frais-cma" className="ps-section ps-grid" tabIndex={-1}>
      <div><h2>Frais d’examen CMA</h2>
        <p>Le premier examen est inclus dans nos formations initiales et passerelles, en salle et en ligne. En cas de nouvel essai, les frais CMA restent à votre charge.</p>
        <p>Le montant indiqué par la CMA sur votre dossier fait foi.</p>
        <a className="ps-link" href={sourcesCma.site} {...external}>Vérifier le barème auprès de la CMA Île-de-France</a>
      </div>
      <table className="pt-table">
        <caption className="sr-only">Droits d’inscription à l’examen T3P</caption>
        <thead><tr><th scope="col">Épreuve</th><th scope="col">2026</th><th scope="col">Dès le 1<sup>er</sup> janvier 2027</th></tr></thead>
        <tbody>{fees.map(([label, old, updated]) => <tr key={label}>
          <th scope="row">{label}</th><td>{old} €</td><td>{updated} €</td>
        </tr>)}</tbody>
      </table>
    </section>
    <section id="apres-examen" className="ps-section ps-grid" tabIndex={-1}>
      <div><h2>Après l’examen</h2>
        <p>Vérifiez les conditions d’accès à la profession et les justificatifs demandés pour votre métier.</p>
        <a className="ps-link" href="/documents/cma-conditions-acces.pdf" download>Conditions d’accès de la CMA (PDF)</a>
      </div>
      <ul className="ps-list">
        <li><a href="/resultats">Consulter mes résultats</a></li>
        <li><a href="/ma-carte-professionnelle?metier=taxi">Préparer ma demande de carte Taxi</a></li>
        <li><a href="/ma-carte-professionnelle?metier=vtc">Préparer ma demande de carte VTC</a></li>
        <li><a href="https://www.demarches-simplifiees.fr/commencer/demande-de-carte-pro-de-vmdtr-examen" {...external}>Demander la carte moto-taxi (VMDTR)</a></li>
      </ul>
    </section>
  </div>;
}

const prices: [string, number][] = [
  ["Première carte en salle", rates.initiale],
  ["Passerelle en salle", rates.passerelle],
  ["Formation continue VTC", rates.continueVTC],
  ["Formation continue Taxi", rates.continueTaxi],
  ["Formation continue moto-taxi", rates.continueVMDTR],
  ["Mobilité Taxi", rates.mobiliteGeographique],
];
const installment = (price: number, count: number) =>
  ((price * 100) % count ? "≈ " : "") + (price / count).toFixed(2).replace(".", ",") + " €";

function Payment({title}: Pick<Props, "title">) {
  return <div data-ps-tool="payment">
    <Hero title={title} eyebrow="Financement personnel · Alma"
      intro="Comparez les échéances en 2, 3 ou 4 fois sans frais. Les options proposées dépendent de la formation et de l’accord d’Alma."
      actions={[{ href: "#echeances", label: "Comparer les échéances" }, { href: "/formations#tarifs", label: "Choisir ma formation" }]}
      aside={<div className="pt-summary">
        <section data-payment-return="" hidden role="status">
          <h2 data-payment-label="" />
          <p>Cette page ne confirme ni votre règlement ni votre inscription. Avant toute nouvelle tentative, vérifiez le statut dans votre espace Alma ou contactez l’école au {phone}.</p>
        </section>
        <div data-payment-example="">
          <p className="pt-kicker">Exemple · Première carte en salle</p>
          <strong>4 × {installment(rates.initiale, 4)}</strong>
          <p>Total de {rates.initiale} € · Conduite et véhicule d’examen inclus.</p>
          <a href="#modalites">Comment se passe le règlement ?</a>
        </div>
      </div>} />
    <section className="ps-section" id="echeances" tabIndex={-1}>
      <h2>Quel montant prévoir par échéance ?</h2>
      <p>Montants indicatifs. En cas d’arrondi, consultez l’échéancier précis proposé par Alma avant de confirmer.</p>
      <div className="pt-pay-grid">
        {prices.map(([label,price]) => <article key={label} className="ps-panel">
          <h3>{label}</h3>
          <p className="pt-total">Total de {price} €</p>
          <dl>{[2,3,4].map(count => <div key={count}>
            <dt>{count} fois</dt>
            <dd>{installment(price,count)}</dd>
          </div>)}</dl>
        </article>)}
      </div>
      <a className="ps-btn" href="/formations#tarifs">Consulter le catalogue</a>
    </section>
    <section className="ps-section ps-grid" id="modalites" tabIndex={-1}>
      <div><h2>Du choix de la formation à la confirmation</h2>
        <p>Le règlement seul ne confirme ni votre place en cours ni l’inscription à l’examen.</p></div>
      <ol className="pt-steps">
        <li>Demandez une place dans le catalogue. Le centre vérifie votre dossier et confirme la disponibilité.</li>
        <li>Signez votre contrat et vérifiez les dates et les montants avec le centre. La simulation ne vaut pas accord.</li>
        <li>Une fois le règlement autorisé, utilisez le code privé remis par l’école. Saisissez vos données bancaires uniquement chez Alma. La CMA valide séparément l’inscription aux épreuves.</li>
      </ol>
    </section>
    <section className="ps-section ps-grid" id="dossier">
      <h2>Votre dossier est confirmé ?</h2>
      <details className="ps-faq">
        <summary>J’ai un code de règlement de l’école</summary>
        <p>Utilisez ce code personnel une seule fois. Avant de payer, vérifiez l’échéancier chez Alma.</p>
        <label className="pt-code">Code de règlement
          <input type="password" autoComplete="off" spellCheck={false} maxLength={70} data-alma-code="" />
        </label>
        <button type="button" className="ps-btn" data-alma-open="">Vérifier mon code et continuer vers Alma</button>
        <p role="status" data-alma-status="" />
      </details>
    </section>
    <section className="ps-section ps-grid">
      <h2>Questions sur le paiement</h2>
      <div>
        <details className="ps-faq"><summary>Qui peut en bénéficier ?</summary>
          <p>Le paiement fractionné s’adresse aux personnes majeures résidant en France métropolitaine et titulaires d’une carte Visa ou Mastercard. Alma vérifie l’éligibilité de chaque demande.</p>
        </details>
        <details className="ps-faq"><summary>Quand auront lieu les prélèvements ?</summary>
          <p>Conservez votre échéancier et référez-vous au contrat signé avec le centre. Pour une formation financée à titre individuel, aucun règlement n’est exigé pendant les dix premiers jours. Le premier versement est ensuite limité à 30 % du prix. Le solde suit le déroulement de la formation.</p>
        </details>
        <details className="ps-faq"><summary>Que faire en cas de refus ?</summary>
          <p>Contactez l’école au {phone} pour étudier un règlement en une fois ou une autre solution.</p>
        </details>
        <details className="ps-faq"><summary>Puis-je rembourser par anticipation ?</summary>
          <p>Consultez votre échéancier ou contactez Alma pour vérifier les modalités de votre dossier.</p>
        </details>
      </div>
    </section>
  </div>;
}

const flows = {
  "/resultats": {
    id: "results", tag: "Espace élève · Accès personnel",
    intro: "Consultez vos résultats d’admissibilité Taxi, VTC ou moto-taxi et retrouvez les documents mis à disposition par l’école.",
    hint: "Avant de commencer", headline: "Votre dossier CMA",
    note: "Préparez votre numéro de dossier, votre date de naissance et votre code personnel.",
    action: "Accéder à mes résultats",
  },
  "/ma-carte-professionnelle": {
    id: "card", tag: "Après la réussite de l’examen",
    intro: "Préparez votre demande de carte professionnelle Taxi ou VTC. Retrouvez les pièces à réunir, les options de connexion et la démarche officielle.",
    hint: "Votre liste personnelle", headline: "Trois étapes",
    note: "Cochez les documents prêts. La progression reste enregistrée sur cet appareil.",
    action: "Ouvrir ma liste de documents",
  },
  "/audit-rentabilite": {
    id: "income", tag: "Projet professionnel · Taxi, VTC et moto-taxi",
    intro: "Estimez votre revenu à partir du temps de travail, du prix moyen d’une course et du nombre de courses par heure.",
    hint: "Simulation gratuite", headline: "Votre mois type",
    note: "Commencez par une estimation. Vous pourrez ensuite demander une projection sur douze mois.",
    action: "Estimer mon revenu",
  },
  "/audit-rentabilite-chauffeur": {
    id: "profit", tag: "Activité de chauffeur · Simulation gratuite",
    intro: "Comparez l’effet des commissions, des charges fixes et du statut juridique sur le revenu de votre activité.",
    hint: "Comparateur de rentabilité", headline: "Deux scénarios",
    note: "Ajustez vos hypothèses et comparez les résultats pour deux statuts.",
    action: "Comparer les statuts",
  },
};

function Flow({path,title}: Props) {
  const flow = flows[path as keyof typeof flows];
  const audit = flow.id === "income" || flow.id === "profit";
  return <div data-ps-tool={flow.id}>
    <Hero title={title} eyebrow={flow.tag} intro={flow.intro}
      aside={<div className="pt-summary">
        <p className="pt-kicker">{flow.hint}</p>
        <strong>{flow.headline}</strong>
        <p>{flow.note}</p>
        <button type="button" className="ps-btn" aria-controls="outil" data-tool-start="">{flow.action}</button>
        <noscript>Activez JavaScript pour ouvrir cet outil.</noscript>
      </div>} />
    <div role="status" data-tool-message="" />
    <div id="outil" className="pt-runtime" tabIndex={-1} hidden />
    {audit ? <>
      <section className="ps-section ps-grid">
        <div><h2>Comment lire votre estimation ?</h2>
          <p>Le résultat dépend des valeurs saisies. Il ne garantit pas un revenu. Faites vérifier vos hypothèses par un professionnel avant de prendre un engagement financier.</p></div>
        <ul className="ps-list">
          <li><strong>Activité.</strong> Tenez compte des jours travaillés et des périodes entre deux courses.</li>
          <li><strong>Coûts.</strong> Vérifiez les commissions, le véhicule, l’assurance, le carburant et l’entretien.</li>
          <li><strong>Comparaison.</strong> Changez une hypothèse à la fois pour mesurer son effet.</li>
        </ul>
      </section>
      <section className="ps-section ps-grid">
        <div><h2>Prévoir le coût de la formation</h2>
          <p>Première carte en salle à {rates.initiale} € avec conduite et véhicule d’examen inclus. En ligne à {campus.prixFormationEnLigne} € avec pratique sur devis. Le premier examen est inclus dans les deux formules.</p>
          <a className="ps-link" href="/paiement">Comparer les échéances</a>
        </div>
        <div><h3>Pour aller plus loin</h3>
          <ul className="ps-list">
            <li>{flow.id === "income" ? <a href="/audit-rentabilite-chauffeur">Comparer les statuts et les charges</a> : <a href="/audit-rentabilite">Estimer mes revenus à partir des courses</a>}</li>
            <li><a href={catalogue.href}>{catalogue.label}</a></li>
            <li><a href="/nos-chiffres">Consulter les indicateurs de l’école</a></li>
            <li><a href="https://wa.me/33783787663" {...external}>Échanger avec l’école sur WhatsApp</a></li>
          </ul>
        </div>
      </section>
    </> : flow.id === "card" ? <section className="ps-section ps-grid">
      <div><h2>Où déposer votre demande ?</h2><p>Le dépôt se fait sur le site officiel. La liste de l’école vous aide à préparer les justificatifs avant de commencer.</p></div>
      <ul className="ps-list">
        <li><a href={demarches.vtc.url} {...external}>Démarche officielle VTC</a></li>
        <li><a href={demarches.taxi.url} {...external}>Démarche officielle Taxi</a></li>
      </ul>
    </section> : <section className="ps-section ps-grid">
      <div><h2>Retrouver vos accès</h2><p>Le numéro de dossier figure en haut à droite de votre convocation CMA. Vous pouvez demander un nouveau code par e-mail dans le formulaire.</p>
        <a className="ps-link" href="/contact#formulaire">Contacter l’école</a>
      </div>
      <div className="ps-panel"><h3>Sur un appareil partagé</h3><p>Gardez votre code secret. Lorsque vous avez terminé, sélectionnez « Quitter mes résultats ». L’accès se ferme automatiquement après dix minutes.</p></div>
    </section>}
  </div>;
}

export default function Tools({path,title}: Props) {
  if (path === "/paiement") return <Payment title={title}/>;
  if (path === "/calendrier-examens") return <Calendar title={title}/>;
  if (path === "/unsubscribe") return <div data-ps-tool="unsubscribe">
    <Hero title={title} eyebrow="Lettre d’information" intro="Retrouvez ici le statut de votre demande de désinscription."
      actions={[{href:"/blog",label:"Retour au blog"},{href:"/",label:"Accueil"}]}
      aside={<div className="pt-summary" role="status" data-unsubscribe="">
        <strong data-unsubscribe-title="">Vérification en cours…</strong>
        <p data-unsubscribe-message="">Utilisez le lien personnel reçu par e-mail.</p>
        <noscript>Activez JavaScript pour traiter votre demande ou contactez l’école.</noscript>
      </div>} />
  </div>;
  return <Flow path={path} title={title}/>;
}
