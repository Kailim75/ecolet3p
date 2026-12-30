import { planningSearch } from "@/components/preview52/entry";
import type { Job, Project } from "@/components/preview52/types";

// Conservation locale des seuls paramètres de campagne sur les liens internes.
// Le suivi reste soumis aux préférences existantes, sans nouvelle balise.
export function campaign(search: string) {
  if (!search) return "";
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
  const dept = course?.[3] ?? (params.getAll("departement").length === 1 ? params.get("departement") : null);
  const sector = dept === "75" || dept === "92" ? dept : undefined;
  if (course) {
    const profession = course[2] as Job;
    if (course[1]) return { project: { kind: "renew", job: profession } };
    const rhythm = params.getAll("rythme").length === 1 ? params.get("rythme") : null;
    return { project: {
      kind: "initial", job: profession,
      sector: profession === "taxi" ? sector : undefined,
      format: rhythm === "soiree" || rhythm === "soir" ? "night" : rhythm === "journee" ? "day" : rhythm === "distance" ? "distance" : undefined,
    } };
  }
  const mobility = /^\/formations\/mobilite(?:\/(75|92))?$/.exec(path);
  if (mobility) {
    const zone = mobility[1];
    return { project: { kind: "mobility", job: "taxi", sector: zone === "75" || zone === "92" ? zone : sector } };
  }
  const bridge = /^\/passerelles\/(vtc|taxi|vmdtr)$/.exec(path);
  if (bridge || path === "/passerelle-vtc-taxi") {
    const destination = bridge ? bridge[1] as Job : job;
    return { project: destination ? { kind: "bridge", job: destination, sector: destination === "taxi" ? sector : undefined } : undefined };
  }
  const rental = /^\/services\/location-vehicule-examen(?:\/(vtc|taxi|vmdtr))?$/.exec(path);
  if (rental) {
    const vehicle = (rental[1] as Job | undefined) ?? job;
    return { project: vehicle ? { kind: "rental", job: vehicle } : undefined };
  }
  if (path === "/renouvellement-carte-professionnelle" || path === "/formations/renouvellement")
    return { project: job ? { kind: "renew", job } : undefined };
  return undefined;
}

const objectives: Record<string, Project["kind"]> = {
  "premiere-carte": "initial",
  renouvellement: "renew",
  passerelle: "bridge",
  mobilite: "mobility",
};

// Choix publics autorisés dans l’adresse. Aucune donnée personnelle n’y figure.
export function urlChoice(search: string): { kind?: Project["kind"]; job?: Job } {
  const params = new URLSearchParams(search);
  const job = params.get("metier");
  return {
    kind: objectives[params.get("objectif") ?? ""],
    job: job === "vtc" || job === "taxi" || job === "vmdtr" ? job : undefined,
  };
}

// Projet actif d’une page. Un objectif ou un métier présent dans l’adresse
// complète ou remplace celui de la page. Sans métier connu, aucun projet
// n’est supposé : le formulaire pose la question.
export function activeProject(pathname: string, search: string): Project | undefined {
  if (pathname.replace(/\/+$/, "") === "/a-propos") return undefined;
  const page = commercialPage(pathname, search)?.project;
  // Le choix de la fiche prévaut sur une ancienne campagne.
  if (pathname.replace(/\/+$/, "") === "/services/location-vehicule-examen" || page?.kind === "rental") return page;
  if (page?.kind === "mobility" || page?.kind === "bridge" || pathname.replace(/\/+$/, "") === "/passerelle-vtc-taxi") return page;
  const choice = urlChoice(search);
  if (pathname.replace(/\/+$/, "") === "/preparation-examen-en-ligne") {
    if (!choice.job || (choice.kind !== "initial" && choice.kind !== "bridge")) return undefined;
    return { kind: choice.kind, job: choice.job, format: "online" };
  }
  const known = choice.job ?? page?.job;
  // La mobilité n’existe que pour le Taxi : elle ne change jamais le métier d’une autre page.
  const kind = choice.kind === "mobility" && known && known !== "taxi" ? page?.kind : choice.kind ?? page?.kind;
  const job = kind === "mobility" ? "taxi" : known;
  if (!kind || !job) return undefined;
  if (page && page.kind === kind && page.job === job) return page;
  return { kind, job };
}

// Sur une fiche métier, l’objectif affiché prime sur une ancienne campagne.
// Le rythme et le secteur restent ceux choisis par le candidat.
export function coursePageProject(pathname: string, search: string) {
  if (!/^\/formations\/(continue-)?(taxi|vtc|vmdtr)\/?$/.test(pathname)) return activeProject(pathname, search);
  const query = new URLSearchParams(search);
  query.delete("objectif");
  query.delete("metier");
  return activeProject(pathname, query.toString());
}

// Lien interne qui conserve uniquement les paramètres de campagne.
export function withCampaign(path: string, search: string) {
  const extra = campaign(search);
  if (!extra) return path;
  const [base, hash] = path.split("#");
  return base + (base.includes("?") ? "&" : "?") + extra + (hash ? "#" + hash : "");
}

// Les références internes et les intitulés validés par Alma restent inchangés.
export function courseLabel(title: string) {
  return title.replace(/\bVMDTR\b/g, "Moto-taxi");
}

// Anciens liens du catalogue avec département explicite. Aucun secteur par défaut.
export function legacyMobilityLink(pathname: string, search: string, hash: string) {
  if (pathname.replace(/\/+$/, "") !== "/formations/mobilite") return;
  const sector = commercialPage(pathname, search)?.project?.sector;
  if (!sector) return;
  const anchor = /^#(sessions|tarifs|programme|acces|questions)$/.test(hash) ? hash : "#sessions";
  return withCampaign("/formations/mobilite/" + sector + anchor, search);
}
/** Anciennes campagnes de location. Un métier inconnu laisse le choix ouvert. */
export function legacyRentalLink(pathname: string, search: string, hash: string) {
  const path = pathname.replace(/\/+$/, "");
  if (path !== "/services/location-vehicule-examen") return;
  const job = activeProject(path, search)?.job;
  if (!job) return;
  const anchor = /^#(sessions|tarifs|programme|acces|questions|vehicules)$/.test(hash) ? hash : "";
  return withCampaign(path + "/" + job + anchor, search);
}

export function onlinePreparation(job: Job, bridge: boolean, search: string) {
  const objective = bridge ? "passerelle" : "premiere-carte";
  return withCampaign(`/preparation-examen-en-ligne?objectif=${objective}&metier=${job}`, search);
}
