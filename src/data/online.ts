import pages from "./seoPages.json";
import { schoolSchema } from "./school";

export const onlinePath = "/preparation-examen-en-ligne";
export const onlineSeo = pages[onlinePath];

export function onlineSchema() {
  const { mainEntity } = schoolSchema();
  const url = "https://ecolet3p.fr" + onlinePath;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage", url, name: onlineSeo.h1, description: onlineSeo.description,
    inLanguage: "fr-FR",
    mainEntity: {
      "@type": "Course", name: onlineSeo.h1, description: onlineSeo.description,
      provider: mainEntity, inLanguage: "fr-FR",
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: "https://ecolet3p.fr/" },
        { "@type": "ListItem", position: 2, name: "Préparation en ligne", item: url },
      ],
    },
  };
}
