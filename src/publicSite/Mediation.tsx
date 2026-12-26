import mediation from "@/data/mediation.json";

// L'adhésion du centre doit être vérifiée avant de nommer un organisme.
export default function Mediation() {
  const { nom, adresse, site, adhesionConfirmee } = mediation;
  if (!adhesionConfirmee || !nom.trim() || !adresse.trim() || !/^https:\/\//.test(site)) {
    return <>Les coordonnées du médiateur de la consommation de l’école restent à confirmer.</>;
  }
  return <>{nom} — {adresse}. <a href={site}>{site}</a></>;
}
