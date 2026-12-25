import additional from "@/data/additionalPages.json";
import { getPageSeo, type PageSeo } from "@/lib/seoPages";
import { getDepartementByCode } from "@/data/departementsIdfData";

export function pageInfo(path: string) {
  const match = /^\/formations\/(taxi|vtc|vmdtr)\/(\d{2})$/.exec(path);
  const dept = match && getDepartementByCode(match[2]);
  if (match && dept) {
    const job = match[1] === "taxi" ? "Taxi" : match[1].toUpperCase();
    return {
      title: "Formation " + job + " " + dept.nom + " (" + dept.code + ") — Préfecture & Examen",
      description: "Formation " + job + " — " + dept.nom + " (" + dept.code + ") : démarches préfecture, médecins agréés et examen T3P. 990 € en salle à Montrouge ou 596 € en ligne.",
      h1: "Formation " + (job === "VMDTR" ? "VMDTR (taxi moto)" : job) + " " + dept.dans + " (" + dept.code + ")",
    };
  }
  return getPageSeo(path) ?? (additional as Record<string, PageSeo>)[path];
}
