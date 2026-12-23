import type { Job, Project } from "./types";

type Entry = { project?: Project; target?: string };

// Only replace the storefront views in the Vite editor. Every other route,
// including the admin, booking and exam portals, keeps its original router.
function routes() {
  const entries: Record<string, Entry> = {
    "/": {},
    "/formations": { target: "formules" },
    "/formations/renouvellement": { project: { job: "vtc", kind: "renew" }, target: "planning" },
    "/passerelle-vtc-taxi": { project: { job: "taxi", kind: "bridge" }, target: "formules" },
    "/preparation-examen-en-ligne": {
      project: { job: "vtc", kind: "initial", format: "online" },
      target: "campus",
    },
    "/services/location-vehicule-examen": { project: { job: "vtc", kind: "rental" }, target: "services" },
    "/formations/formule-soiree": {
      project: { job: "vtc", kind: "initial", format: "night" },
      target: "planning",
    },
    "/formation-vtc": { project: { job: "vtc", kind: "initial" } },
    "/formation-taxi": { project: { job: "taxi", kind: "initial" } },
  };
  for (const job of ["vtc", "taxi", "vmdtr"] as Job[]) {
    entries["/formations/" + job] = { project: { job, kind: "initial" } };
    entries["/formations/continue-" + job] = { project: { job, kind: "renew" } };
  }

  return entries;
}

export function previewEntry(location: Pick<Location, "search" | "pathname">) {
  if (new URLSearchParams(location.search).get("site") === "actuel") return;
  return routes()[location.pathname.replace(/\/+$/, "") || "/"];
}

// Seuls les choix publics de la vitrine sont partageables. Les champs du formulaire
// et les identifiants de dossier ne font jamais partie du lien.
const objectives = {
  initial: "premiere-carte",
  bridge: "passerelle",
  mobility: "mobilite",
  renew: "renouvellement",
  rental: "location",
} as const;
const rhythms = { night: "soir", day: "journee", distance: "distance", online: "en-ligne" } as const;

const storefrontSections = new Set([
  "#rappel", "#planning", "#sessions", "#formules", "#formations", "#accueil", "#avis",
  "#ecole", "#campus", "#faq", "#engagements", "#services", "#contenu",
]);

export function planningProject({ hash, search }: Pick<Location, "hash" | "search">): Project | undefined {
  if (!storefrontSections.has(hash)) return;
  const query = new URLSearchParams(search);
  const job = query.get("metier");
  if (job !== "taxi" && job !== "vtc" && job !== "vmdtr") return;
  const kind = (Object.keys(objectives) as Project["kind"][]).find(
    (key) => objectives[key] === query.get("objectif"),
  );
  if (!kind || (kind === "mobility" && job !== "taxi")) return;
  const project: Project = { job, kind };
  if (kind === "initial" || kind === "bridge") {
    const format = (Object.keys(rhythms) as (keyof typeof rhythms)[]).find(
      (key) => rhythms[key] === query.get("rythme"),
    );
    if (format) project.format = format;
  }
  const sector = query.get("departement");
  if (job === "taxi" && kind !== "renew" && kind !== "rental" && (sector === "75" || sector === "92")) {
    project.sector = sector;
  }
  return project;
}

export function planningSearch(search: string, project?: Project) {
  const query = new URLSearchParams(search);
  for (const key of ["objectif", "metier", "rythme", "departement"]) query.delete(key);
  if (project) {
    query.set("objectif", objectives[project.kind]);
    query.set("metier", project.job);
    if (project.format) query.set("rythme", rhythms[project.format]);
    if (project.job === "taxi" && project.sector) query.set("departement", project.sector);
  }
  const value = query.toString();
  return value ? "?" + value : "";
}
