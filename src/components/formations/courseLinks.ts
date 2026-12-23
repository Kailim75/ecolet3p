import { planningSearch } from "@/components/preview52/entry";
import type { Job, Project } from "@/components/preview52/types";

// Conservation locale des seuls paramètres de campagne sur les liens internes.
// Le suivi reste soumis aux préférences existantes, sans nouvelle balise.
export function campaign(search: string) {
  const input = new URLSearchParams(search);
  const output = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_content", "utm_term", "gclid"]) {
    const value = input.get(key);
    if (value && /^[a-z0-9._~ -]{1,180}$/i.test(value)) output.set(key, value);
  }
  return output.toString();
}

export function courseHome(search: string, project?: Project) {
  return "/" + planningSearch(campaign(search), project);
}

// undefined désigne une autre page. Sans métier choisi, un lien de rappel
// général évite d’attribuer un dossier VTC à un candidat Taxi ou moto-taxi.
export function commercialPage(pathname: string, search: string): { project?: Project } | undefined {
  const path = pathname.replace(/\/+$/, "");
  const params = new URLSearchParams(search);
  const target = params.get("metier");
  const job = target === "vtc" || target === "taxi" || target === "vmdtr" ? target : undefined;
  const course = /^\/formations\/(continue-)?(vtc|taxi|vmdtr)(?:\/(75|77|78|91|92|93|94|95))?$/.exec(path);
  const dept = course?.[3] ?? params.get("departement");
  const sector = dept === "75" || dept === "92" ? dept : undefined;
  if (course) {
    const profession = course[2] as Job;
    if (course[1]) return { project: { kind: "renew", job: profession } };
    const rhythm = params.get("rythme");
    return { project: {
      kind: "initial", job: profession,
      sector: profession === "taxi" ? sector : undefined,
      format: rhythm === "soiree" || rhythm === "soir" ? "night" : rhythm === "journee" ? "day" : undefined,
    } };
  }
  if (path === "/formations/mobilite") return { project: { kind: "mobility", job: "taxi", sector } };
  if (path === "/passerelle-vtc-taxi") return { project: job ? { kind: "bridge", job, sector: job === "taxi" ? sector : undefined } : undefined };
  if (path === "/services/location-vehicule-examen") return { project: job ? { kind: "rental", job } : undefined };
  return undefined;
}
