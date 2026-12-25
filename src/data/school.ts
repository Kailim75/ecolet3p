import agreements from "./agrements.json";
import pages from "./seoPages.json";
import { communalProof, renewals } from "./renewals";

export const siret = "948 564 802 00023";
export const directory = "https://annuaire-entreprises.data.gouv.fr/etablissement/" + siret.replace(/ /g, "");
export const schoolHero = "formation-whiteboard";
export const schoolPhotos = [
  ["groupe-promotion-1", "Une promotion réunie devant l’ancienne enseigne Drop Academy"],
  ["salle-formation-equipee", "La salle de cours avec les tables disposées en U"],
  ["formation-session", "Un formateur et ses élèves pendant un cours à Montrouge"],
  ["accueil-reception", "Le comptoir d’accueil et la baie vitrée sur la rue"],
  ["entree-centre", "Le couloir d’entrée qui dessert les salles"],
  ["salle-moderne", "La salle de travail avec écran mural"],
  [schoolHero, "Une séance au tableau devant les élèves"],
  ["salle-projecteur", "Le support de cours projeté en salle"],
  ["groupe-promotion-2", "Un autre groupe d’élèves devant le centre de Montrouge"],
] as const;

export const approvals = [
  {
    label: "Taxi et VTC", number: agreements.taxiVtc, expiry: agreements.taxiVtcValidite,
    lists: [["VTC", renewals.vtc.proof], ["Taxis parisiens", renewals.taxi.proof], ["Taxis communaux", communalProof]],
  },
  {
    label: "Moto-taxi (VMDTR)", number: agreements.vmdtr, expiry: agreements.vmdtrValidite,
    lists: [["Moto-taxi", renewals.vmdtr.proof]],
  },
] as const;

export function schoolSchema() {
  const home = "https://ecolet3p.fr/";
  const url = home + "a-propos";
  const page = pages["/a-propos"];
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url, name: page.h1, description: page.description,
    mainEntity: {
      "@type": "EducationalOrganization",
      name: "École T3P", legalName: agreements.raisonSocialeDeclaree,
      url: home, sameAs: directory, telephone: "+33188750555", email: "montrouge@ecolet3p.fr",
      image: home + "images/ecole-" + schoolHero + "-1024.webp",
      identifier: { "@type": "PropertyValue", propertyID: "SIRET", value: siret.replace(/ /g, "") },
      address: {
        "@type": "PostalAddress", streetAddress: "3 rue Corneille", addressLocality: "Montrouge",
        postalCode: "92120", addressCountry: "FR",
      },
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: home },
        { "@type": "ListItem", position: 2, name: "L’école", item: url },
      ],
    },
  };
}
