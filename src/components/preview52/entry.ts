import type { Job, OverviewFilter, Project } from "./types";

type Entry = { project?: Project; target?: string };

// Only replace the storefront views in the Vite editor. Every other route,
// including the admin, booking and exam portals, keeps its original router.
function routes() {
  const entries: Record<string, Entry> = {
    "/": {},
    "/formations": { target: "formules" },
    "/formations/renouvellement": { project: { job: "vtc", kind: "renew" }, target: "planning" },
    "/preparation-examen-en-ligne": {
      project: { job: "vtc", kind: "initial", format: "online" },
      target: "campus",
    },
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

function requestedRhythm(query: URLSearchParams) {
  const values = query.getAll("rythme");
  if (values.length !== 1) return;
  return values[0] === "soiree" ? "soir" : values[0];
}

const storefrontSections = new Set([
  "#rappel", "#planning", "#sessions", "#formules", "#formations", "#accueil", "#avis",
  "#ecole", "#campus", "#faq", "#engagements", "#services", "#contenu",
]);

export function planningProject({ hash, search }: Pick<Location, "hash" | "search">): Project | undefined {
  if (!storefrontSections.has(hash)) return;
  const query = new URLSearchParams(search);
  if (query.get("vue") === "ensemble") return;
  const job = query.get("metier");
  if (job !== "taxi" && job !== "vtc" && job !== "vmdtr") return;
  const kind = (Object.keys(objectives) as Project["kind"][]).find(
    (key) => objectives[key] === query.get("objectif"),
  );
  if (!kind || (kind === "mobility" && job !== "taxi")) return;
  const project: Project = { job, kind };
  if (kind === "initial" || kind === "bridge") {
    const format = (Object.keys(rhythms) as (keyof typeof rhythms)[]).find(
      (key) => rhythms[key] === requestedRhythm(query),
    );
    if (format) project.format = format;
  }
  const sector = query.getAll("departement").length === 1 ? query.get("departement") : null;
  if (job === "taxi" && kind !== "renew" && kind !== "rental" && (sector === "75" || sector === "92")) {
    project.sector = sector;
  }
  return project;
}

// Le planning général garde ses filtres, même sans métier ou objectif complet.
// "vue" distingue la liste filtrée d’une sélection de formation (avec ses créneaux).
export function overviewFromUrl({ hash, search }: Pick<Location, "hash" | "search">): OverviewFilter {
  if (!storefrontSections.has(hash)) return {};
  const query = new URLSearchParams(search);
  const target = query.get("metier");
  const job = target === "taxi" || target === "vtc" || target === "vmdtr" ? target : undefined;
  if (query.get("vue") !== "ensemble") return query.has("objectif") ? {} : { job };
  const kind = (["initial", "bridge", "renew", "mobility"] as const)
    .find(key => objectives[key] === query.get("objectif"));
  const format = kind === "initial" ? (["day", "night", "distance"] as const)
    .find(key => rhythms[key] === requestedRhythm(query)) : undefined;
  return { job: kind === "mobility" ? "taxi" : job, kind, format };
}

export function planningSearch(search: string, project?: Project, overview?: OverviewFilter) {
  const query = new URLSearchParams(search);
  for (const key of ["objectif", "metier", "rythme", "departement"]) query.delete(key);
  if (query.get("vue") === "ensemble") query.delete("vue");
  if (project) {
    query.set("objectif", objectives[project.kind]);
    query.set("metier", project.job);
    if (project.format) query.set("rythme", rhythms[project.format]);
    if (project.job === "taxi" && project.sector) query.set("departement", project.sector);
  } else if (overview) {
    if (overview.kind) {
      query.set("vue", "ensemble");
      query.set("objectif", objectives[overview.kind]);
    }
    if (overview.job) query.set("metier", overview.job);
    if (overview.format) query.set("rythme", rhythms[overview.format]);
  }
  const value = query.toString();
  return value ? "?" + value : "";
}
