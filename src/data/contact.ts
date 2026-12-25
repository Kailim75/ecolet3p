import { schoolSchema } from "./school";
import pages from "./seoPages.json";

export function contactSchema() {
  const centre = schoolSchema();
  const url = "https://ecolet3p.fr/contact";
  const page = pages["/contact"];
  return {
    ...centre, "@type": "ContactPage", url, name: page.h1, description: page.description,
    mainEntity: {
      ...centre.mainEntity, image: "https://ecolet3p.fr/images/ecole-accueil-reception-1024.webp",
      openingHoursSpecification: [["09:30", "12:30"], ["13:30", "18:00"]].map(([opens, closes]) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens, closes,
      })),
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: "https://ecolet3p.fr/" },
        { "@type": "ListItem", position: 2, name: "Contact", item: url },
      ],
    },
  };
}
