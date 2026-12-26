import tarifs from "@/data/tarifs.json";

export const educationalOrganizationSchema = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "ECOLE T3P",
  alternateName: "École T3P Montrouge",
  url: "https://ecolet3p.fr",
  logo: "https://ecolet3p.fr/images/ecole-t3p-logo-color.svg",
  description:
    "Centre de formation agréé Préfecture pour les métiers Taxi, VTC et VMDTR (taxi moto) à Montrouge (92).",
  telephone: "+33188750555",
  email: "montrouge@ecolet3p.fr",
  address: {
    "@type": "PostalAddress",
    streetAddress: "3 rue Corneille",
    addressLocality: "Montrouge",
    postalCode: "92120",
    addressRegion: "Île-de-France",
    addressCountry: "FR",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 48.8155,
    longitude: 2.3137,
  },
  areaServed: [
    { "@type": "AdministrativeArea", name: "Paris" },
    { "@type": "AdministrativeArea", name: "Hauts-de-Seine" },
    { "@type": "AdministrativeArea", name: "Val-de-Marne" },
    { "@type": "AdministrativeArea", name: "Seine-Saint-Denis" },
    { "@type": "AdministrativeArea", name: "Île-de-France" },
  ],
};

export const coursesItemListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: ["Taxi", "VTC", "VMDTR"].map((job, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "Course",
      name: "Formation initiale " + job,
      description: "Préparation à l’examen " + job + " à Montrouge.",
      url: "https://ecolet3p.fr/formations/" + job.toLowerCase(),
      provider: { "@type": "EducationalOrganization", name: "École T3P", url: "https://ecolet3p.fr" },
      offers: {
        "@type": "Offer",
        price: tarifs.initiale,
        priceCurrency: "EUR",
        category: "Formation professionnelle",
      },
    },
  })),
};
