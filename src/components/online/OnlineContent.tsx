import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, GraduationCap, ListChecks, BookOpen, Timer } from "lucide-react";
import { CourseAccess } from "../formations/CourseShared";
import { urlChoice, withCampaign } from "../formations/courseLinks";
import Footer from "../layout/Footer";
import { onlineSeo } from "@/data/online";
import campus from "@/data/t3pCampus.json";
import rates from "@/data/tarifs.json";
import { practiceQuote } from "./onlineControls";

const format = (n: number) => n.toLocaleString("fr-FR");
const resources = [
  { icon: ListChecks, total: campus.questions, label: "questions corrigées", text: "Répondez aux QCM du tronc commun et de votre spécialité. Retrouvez les explications et les annales." },
  { icon: BookOpen, total: campus.fiches, label: "fiches de cours", text: "Après une erreur, ouvrez la fiche associée pour revoir la règle et son application." },
  { icon: Timer, total: campus.examensBlancs, label: "examens blancs", text: "Entraînez-vous épreuve par épreuve, avec un chronomètre pour apprendre à gérer votre temps." },
];

function Example() {
  return <section id="exemple" aria-label="Exemple de question de gestion">
    <div className="ol-heading">
      <span><GraduationCap size={21} aria-hidden />Gestion</span>
      <span>Question d’exemple</span>
    </div>
    <fieldset>
      <legend>Vous encaissez 45&nbsp;€ pour une course. Après 12&nbsp;€ de frais, combien reste-t-il&nbsp;?</legend>
      <div className="ol-options">
        {["27", "33", "57"].map((amount, index) => <label key={amount}>
          <input type="radio" name="gestion" value={amount} />
          <span><b aria-hidden>{["A", "B", "C"][index]}</b>{amount} €</span>
        </label>)}
      </div>
      <p id="correction" role="status">Choisissez une réponse pour voir le calcul.</p>
      <noscript><details><summary>Voir la correction</summary>Il reste 33 €. On retire 12 € des 45 € encaissés.</details></noscript>
    </fieldset>
  </section>;
}

type Props = { title?: string; search?: string; contact?: ReactNode; callback?: ReactNode };

export default function OnlineContent({ title = onlineSeo.h1, search = "", contact, callback }: Props) {
  const internal = (path: string) => withCampaign(path, search);
  const job = urlChoice(search).job ?? "";
  const split = title.lastIndexOf(" en ligne");
  return <div className="vtc-renew ic-course online-page">
    <main id="contenu" tabIndex={-1}>
      <section className="vr-hero" aria-labelledby="titre-preparation">
        <div className="vr-wrap">
          <div className="vr-intro">
            <p className="vr-eyebrow">École T3P · T3P Campus</p>
            <h1 id="titre-preparation">{split < 0 ? title : <>{title.slice(0, split)} <span>{title.slice(split + 1)}</span></>}</h1>
            <p className="vr-proof">Taxi parisien, VTC ou moto-taxi. Révisez à votre rythme avec les formateurs de Montrouge.</p>
            <p className="ol-price">Première carte · <strong>{campus.prixFormationEnLigne} €</strong> <a href="#tarifs">+ pratique sur devis</a></p>
            <a className="ic-online" href={campus.url} rel="noreferrer">Déjà élève ? Ouvrir T3P Campus <ArrowUpRight size={17} aria-hidden /></a>
          </div>
          <Example />
        </div>
      </section>
      <div className="vr-wrap">
        <section id="essai" className="vr-book" aria-label="Essai gratuit">
          <div className="vr-date">
            <p className="vr-label">Essai gratuit · T3P Campus</p>
            <h2>{campus.questionsEssai} questions corrigées</h2>
          </div>
          <div className="vr-time">
            <p><ListChecks size={18} aria-hidden />Choisissez votre métier sur T3P Campus.</p>
            <p>Sans compte ni carte bancaire.</p>
          </div>
          <div className="vr-action"><a className="vr-go" href={campus.urlEssai} rel="noreferrer">
            Commencer l’essai <ArrowUpRight aria-hidden size={19} />
          </a></div>
        </section>
        <nav className="vr-nav" aria-label="Sur cette page">
          <a href="#tarifs">Tarifs</a><a href="#revisions">Révisions seules</a><a href="#programme">Contenu</a>
          <a href="#inscription">Inscription</a><a href="#questions">Questions</a>
        </nav>

        <section id="tarifs" className="vr-columns" tabIndex={-1}>
          <div>
            <p className="vr-eyebrow">Votre budget</p>
            <h2>En ligne ou en salle ?</h2>
            <p>En ligne comme en salle, le prix comprend les cours, le suivi pédagogique et <strong>les frais du premier examen CMA</strong>.</p>
            <p>En ligne, vous étudiez à distance. En salle, un formateur vous accompagne à Montrouge, en journée ou en soirée.</p>
            <a href={internal("/formations#sessions")}>Voir les formations en salle <ArrowRight size={16} aria-hidden /></a>
          </div>
          <div>
            <table>
              <caption className="sr-only">Tarifs des formations et conditions du premier passage</caption>
              <thead><tr><th scope="col">Formation</th><th scope="col">En ligne</th><th scope="col">En salle</th></tr></thead>
              <tbody>
                <tr><th scope="row">Première carte</th><td>{campus.prixFormationEnLigne} €</td><td>{rates.initiale} €</td></tr>
                <tr><th scope="row">Passerelle</th><td>{campus.prixPasserelleEnLigne} €</td><td>{rates.passerelle} €</td></tr>
                <tr><th scope="row">Conduite et véhicule d’examen</th><td>Sur devis</td><td>Inclus</td></tr>
              </tbody>
            </table>
            <p>Pour la première carte en ligne, réglez en une fois ou en <strong>4 × {campus.mensualiteFormationEnLigne} € sans frais</strong>, sous réserve d’acceptation par Alma.</p>
          </div>
        </section>

        <section id="devis" className="vr-pair" tabIndex={-1}>
          <div>
            <p className="vr-eyebrow">Formation en ligne</p>
            <h2>Combien prévoir pour la pratique&nbsp;?</h2>
            <p>Ajoutez au prix en ligne le devis pour la conduite et le véhicule du premier passage. Demandez-le avant de signer. Le tarif de location des candidats libres ne s’applique pas.</p>
            <p><strong>En salle</strong> · Conduite et véhicule d’examen inclus.</p>
          </div>
          <div>
            <div className="ol-select">
              <label htmlFor="metier">Métier préparé <span>(facultatif)</span></label>
              <select id="metier" defaultValue={job}>
                <option value="">À préciser avec l’école</option>
                <option value="taxi">Taxi</option><option value="vtc">VTC</option><option value="vmdtr">Moto-taxi</option>
              </select>
            </div>
            <a className="vr-go" data-quote="" href={practiceQuote(search, job)}>Demander un devis pour la pratique <ArrowRight size={18} aria-hidden /></a>
            <p>Votre demande s’ouvre sur la page Contact. Vous pouvez modifier le message avant de l’envoyer.</p>
          </div>
        </section>

        <section id="revisions" className="vr-columns" tabIndex={-1}>
          <div><p className="vr-eyebrow">Accès seul</p><h2>Vous voulez seulement réviser&nbsp;?</h2></div>
          <div>
            <h3>{campus.prixAcces} € au total pour {campus.dureeAccesMois} mois</h3>
            <p>Cet accès donne droit aux exercices, aux fiches et aux examens blancs. L’inscription à l’examen, la conduite et le véhicule sont exclus.</p>
            <p>Déjà en formation à Montrouge ? Votre accès à T3P Campus est compris pendant votre formation.</p>
            <a href={campus.url} rel="noreferrer">Accéder aux révisions sur T3P Campus <ArrowUpRight size={16} aria-hidden /></a>
          </div>
        </section>
      </div>

      <div className="vr-band">
        <section id="programme" className="vr-wrap" tabIndex={-1}>
          <p className="vr-eyebrow">T3P Campus</p>
          <h2>Une séance de révision</h2>
          <div className="ol-stages">{resources.map(({ icon: Icon, label, total, text }) =>
            <div key={label}>
              <Icon size={25} aria-hidden />
              <h3>{format(total)} {label}</h3>
              <p>{text}</p>
            </div>)}
          </div>
          <a className="vr-link" href={campus.urlEssai} rel="noreferrer">Essayer gratuitement les {campus.questionsEssai} questions <ArrowUpRight size={16} aria-hidden /></a>
        </section>
      </div>

      <div className="vr-wrap">
        <section className="vr-columns" id="inscription" tabIndex={-1}>
          <div>
            <p className="vr-eyebrow">Votre inscription</p>
            <h2>De l’essai au premier cours</h2>
            <a className="vr-go" href={campus.url} rel="noreferrer">S’inscrire sur T3P Campus <ArrowUpRight size={17} aria-hidden /></a>
          </div>
          <div>
            <ol>
              <li><strong>Choisissez votre parcours.</strong> Après l’essai gratuit, créez votre compte ou connectez-vous. Choisissez la première carte ou la passerelle et le métier visé.</li>
              <li><strong>Vérifiez votre budget avec l’école.</strong> Le centre vous appelle. Demandez le devis pratique et, pour le Taxi, la confirmation du secteur préparé.</li>
              <li><strong>Relisez le contrat avant de signer.</strong> Il précise le début des cours, le délai de rétractation et la date du premier règlement. Aucun prélèvement à la création du compte.</li>
            </ol>
          </div>
        </section>
        <section className="vr-columns" id="questions" tabIndex={-1}>
          <div><p className="vr-eyebrow">Avant de choisir</p><h2>Questions fréquentes</h2></div>
          <div>
            <details><summary>Quel secteur est couvert pour le Taxi ? <ChevronDown aria-hidden /></summary>
              <p>L’offre en ligne prépare au Taxi parisien. Pour les Hauts-de-Seine (92), demandez à l’école de confirmer par écrit le secteur préparé avant de signer.</p>
            </details>
            <details><summary>Peut-on suivre les cours loin de Montrouge ? <ChevronDown aria-hidden /></summary>
              <p>Oui, la théorie se prépare à distance avec le suivi de l’école. Pour la conduite et l’examen, vérifiez les lieux et les dates avec l’équipe.</p>
            </details>
            <details><summary>Qui prépare les questions ? <ChevronDown aria-hidden /></summary>
              <p>Les formateurs de Montrouge complètent les annales par des questions qu’ils rédigent et relisent. La correction renvoie à la fiche de cours.</p>
            </details>
            <details><summary>Que se passe-t-il après un premier échec ? <ChevronDown aria-hidden /></summary>
              <p>En salle et en ligne, pour les formations avec examen, vous pouvez reprendre les cours sans repayer la formation en cas d’échec à l’écrit.</p>
              <p>En cas d’échec à la conduite, l’école fournit le véhicule pour le deuxième passage. Les nouveaux frais d’examen CMA restent à votre charge.</p>
            </details>
          </div>
        </section>
      </div>
      <div className="vr-band"><div className="vr-wrap"><CourseAccess contact={contact} callBack={callback} /></div></div>
      <div className="vr-wrap">
        <div className="vr-end">
          <section><h2>Une question sur votre parcours ?</h2>
            <a href={internal("/contact#formulaire")}>Écrire à l’école</a>
            <a href={internal("/a-propos")}>Découvrir l’école</a>
          </section>
          <a className="vr-go" href={campus.urlEssai} rel="noreferrer">Commencer l’essai gratuit <ArrowUpRight size={17} aria-hidden /></a>
        </div>
      </div>
    </main>
    <Footer home pilot />
  </div>;
}
