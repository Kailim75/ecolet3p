import type { ElementType } from "react";
import { noteGoogle, libelleAvisGoogle, avisGoogle, urlAvisGoogle } from "@/lib/avis";
import { Star, Users, TrendingUp, CheckCircle2, Clock, Accessibility } from "lucide-react";
import { Hero } from "@/publicSite/Shared";

type Indicator = {
  icon: ElementType;
  title: string;
  value: string;
  status: "published" | "pending";
  description: string;
  source?: string;
  sourceUrl?: string;
};

const indicators: Indicator[] = [
  {
    icon: Star,
    title: "Note du centre sur Google",
    value: `${noteGoogle} / 5`,
    status: "published",
    description: `Note relevée le ${new Date(avisGoogle.releveLe + "T12:00Z").toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" })} sur la fiche du centre de Montrouge.`,
    source: libelleAvisGoogle,
    sourceUrl: urlAvisGoogle,
  },
  {
    icon: Clock,
    title: "Délai d’accès médian au 16 avril 2026",
    value: "< 15 jours ouvrés",
    status: "published",
    description: "Du premier contact à l’entrée en formation, hors délais de financement externe. Ce relevé historique ne garantit pas de place à une date précise.",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: Users,
    title: "Stagiaires formés à Montrouge",
    value: "Données en cours de consolidation",
    status: "pending",
    description: "Nombre de stagiaires ayant suivi une formation Taxi, VTC ou VMDTR au sein du centre.",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: CheckCircle2,
    title: "Réussite à l’écrit",
    value: "Taux en cours de vérification",
    status: "pending",
    description: "Sur une même période, nous divisons le nombre de candidats admissibles par le nombre de présents aux épreuves écrites. Les absents sont exclus.",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: CheckCircle2,
    title: "Réussite à la conduite",
    value: "Taux en cours de vérification",
    status: "pending",
    description: "Sur une même période, nous divisons le nombre de candidats reçus à la pratique par le nombre de présents à cette épreuve. Les absents sont exclus.",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: TrendingUp,
    title: "Taux d'insertion / prise de poste",
    value: "Données en cours de consolidation",
    status: "pending",
    description: "Proportion de stagiaires ayant démarré leur activité professionnelle (salarié ou indépendant) dans les 6 mois suivant l'obtention de la carte.",
    source: "Enquête de suivi des stagiaires",
  },
  {
    icon: Clock,
    title: "Taux d'abandon en cours de formation",
    value: "Données en cours de consolidation",
    status: "pending",
    description: "Part des stagiaires n'ayant pas terminé le parcours pour lequel ils étaient inscrits (hors cas de force majeure et reports validés).",
    source: "Suivi pédagogique du centre",
  },
  {
    icon: Accessibility,
    title: "Accessibilité aux personnes en situation de handicap",
    value: "Sur demande — étude individualisée",
    status: "pending",
    description: "Accueil et adaptation des formations aux personnes en situation de handicap. Référent handicap en cours de désignation. Les aménagements sont étudiés au cas par cas, en lien avec l'Agefiph et Cap Emploi.",
    source: "Voir notre Règlement Intérieur — Article 7",
  },
];

export default function NosChiffres() {
  return <>
    <Hero title="Les chiffres de l’école" eyebrow="École T3P · Montrouge"
      intro="Retrouvez les chiffres publiés par l’école, les dates de relevé et le détail des calculs."
      actions={[{ href: "#indicateurs", label: "Voir les indicateurs" }]}
      aside={<div className="ps-panel"><p className="vr-label">Vous avez passé l’examen ?</p>
        <h2>Mon résultat individuel</h2>
        <p>Consultez votre dossier personnel dans votre espace élève.</p>
        <a className="ps-link" href="/resultats">Accéder à mon espace examen</a></div>} />
    <section className="ps-section" id="indicateurs"><h2>Données publiées</h2>
      <div className="ps-grid">{indicators.filter(i=>i.status === "published").map(i =>
        <article className="ps-panel" key={i.title}><i.icon aria-hidden />
          <h3>{i.title}</h3><p><strong>{i.value}</strong></p><p>{i.description}</p>
          {i.sourceUrl ? <a href={i.sourceUrl} className="ps-link">{i.source}</a> : <p>{i.source}</p>}</article>)}</div>
    </section>
    <section className="ps-section ps-split"><div><h2>Indicateurs à venir</h2>
      <p>Les résultats à l’écrit et en conduite sont calculés séparément. Les données en cours de vérification ne sont pas publiées.</p></div>
      <div>{indicators.filter(i => i.status === "pending").map(i =>
        <details key={i.title} className="ps-faq"><summary>{i.title}</summary>
          <p><strong>{i.value}</strong></p><p>{i.description}</p><p>{i.source}</p></details>)}</div>
    </section>
  </>;
}
