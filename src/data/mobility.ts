import { mobilityInfo, type Sector } from "@/course/mobilitySchedule";
import { getCanonicalUrl, SITE_URL } from "@/lib/siteConfig";
import pages from "./seoPages.json";

export function mobilitySchema(sector?: Sector) {
  if (!sector) {
    const path = "/formations/mobilite";
    return {
      "@context": "https://schema.org", "@type": "ItemList",
      name: pages[path].h1, url: getCanonicalUrl(path),
      itemListElement: (["75", "92"] as const).map((zone, i) => ({
        "@type": "ListItem", position: i + 1, name: mobilityInfo(zone).title, url: getCanonicalUrl(mobilityInfo(zone).path),
      })),
    };
  }
  const { path, hours, price } = mobilityInfo(sector);
  const url = getCanonicalUrl(path);
  return {
    "@context": "https://schema.org", "@type": "Course", url, inLanguage: "fr",
    name: pages[path].h1, description: pages[path].description, timeRequired: "PT" + hours + "H",
    provider: { "@type": "EducationalOrganization", name: "École T3P", url: SITE_URL, telephone: "+33188750555",
      address: { "@type": "PostalAddress", streetAddress: "3 rue Corneille", addressLocality: "Montrouge", postalCode: "92120", addressCountry: "FR" } },
    offers: { "@type": "Offer", price, priceCurrency: "EUR", url },
  };
}
