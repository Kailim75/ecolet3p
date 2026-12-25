import program from "@/data/programmesInitiaux.json";
import rates from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { Hero, Choice } from "./Shared";

const jobs = ["vtc","taxi","vmdtr"] as const;
export default function Guide({title, path}: {title:string; path:string}) {
  const pdf = path.endsWith("/pdf");
  return <>
    <Hero title={title} eyebrow="École T3P · Première carte"
      intro="Choisissez votre métier, préparez les épreuves avec votre centre et retrouvez les étapes qui suivent l’examen."
      actions={[{href:"#programme",label:"Les matières"}, {href:"#apres",label:"Après les cours"}]}
      aside={<Choice label="Dans le guide" items={[["Choisir la formule", "#choisir"],["Préparer l’examen", "#programme"],["Passer la conduite", "#apres"],["Demander sa carte", "#carte"]]} />} />
    <section id="choisir" className="ps-section ps-split">
      <div><p className="vr-eyebrow">Avant de commencer</p><h2>Vérifiez votre projet</h2>
        <p>Le permis, l’aptitude médicale et les justificatifs dépendent du métier. Consultez la fiche correspondant à votre projet avant de choisir vos dates.</p>
        <div className="ps-toolbar"><button type="button" className="ps-btn" data-print="">Imprimer ou enregistrer en PDF</button>
        <a className="ps-link" href={pdf ? "/guide-formation" : "/guide-formation/pdf"}>{pdf ? "Retour au guide" : "Version imprimable"}</a></div>
      </div>
      <div><h3>En salle · {rates.initiale} €</h3><p>En journée ou le soir à Montrouge. Conduite et véhicule d’examen inclus.</p>
        <h3>En ligne · {campus.prixFormationEnLigne} €</h3><p>Révisez la théorie sur T3P Campus. La conduite et le véhicule du premier passage sont sur devis.</p>
        <p>Les deux formules comprennent les frais du premier examen. L’inscription à l’école et la validation du dossier par la CMA sont deux étapes distinctes.</p>
        <p>Pour le Taxi en ligne, la préparation porte sur le Taxi parisien. Pour le 92, vérifiez votre secteur avec l’école.</p>
        <a className="ps-link" href="/calendrier-examens">Voir les dates limites de la CMA</a>
      </div>
    </section>
    <section id="programme" className="ps-section ps-split">
      <div><p className="vr-eyebrow">L’écrit</p><h2>Cinq matières communes</h2>
        <p>Révisez les thèmes du tronc commun, puis travaillez les deux matières de votre métier. Les quiz vous aident à repérer les sujets à revoir.</p>
        <a className="ps-link" href="/preparation-examen-en-ligne#essai">Essayer un quiz</a></div>
      <ol className="ps-steps">{program.common.map(m=><li key={m.title}><h3>{m.title}</h3>
        <ul className="ps-list">{m.topics.map(t=><li key={t}>{t}</li>)}</ul></li>)}</ol>
    </section>
    {jobs.map(job => <section key={job} id={job} className="ps-section ps-split">
      <div><p className="vr-eyebrow">Deux spécialités</p><h2>{job === "vmdtr" ? "Moto-taxi (VMDTR)" : program[job].label}</h2>
      <p>{program[job].objectif}</p><a className="ps-link" href={"/formations/" + job}>Voir la formation</a></div>
      <div>{program[job].modules.map(m=><div key={m.title}><h3>{m.title}</h3>
        <ul className="ps-list">{m.topics.map(t=><li key={t}>{t}</li>)}</ul></div>)}</div>
    </section>)}
    <section id="apres" className="ps-section ps-split">
      <div><p className="vr-eyebrow">La pratique</p><h2>Préparez votre conduite</h2>
        <p>Travaillez l’accueil du passager, le choix du trajet, la conduite et la fin de la course. Vérifiez le lieu et l’heure indiqués sur votre convocation.</p>
        <h3>Après un premier échec</h3>
        <p>En salle comme en ligne, vous pouvez reprendre les cours sans les repayer après un échec à l’écrit. Après un premier échec à la conduite, l’école fournit le véhicule du deuxième passage. Les nouveaux frais CMA restent à votre charge.</p>
        <a className="ps-link" href="/resultats">Accéder à mon espace examen</a></div>
      <div id="carte"><h2>Après la réussite</h2><p>Conservez vos résultats, rassemblez vos pièces et retrouvez les démarches de votre métier.</p>
        <a className="ps-link" href="/ma-carte-professionnelle">Préparer ma carte professionnelle</a>
        <h3>Préparer son activité</h3><p>Estimez vos recettes et vos frais de véhicule pour évaluer votre budget de départ.</p>
        <a className="ps-link" href="/audit-rentabilite">Essayer le simulateur</a></div>
    </section>
  </>;
}
