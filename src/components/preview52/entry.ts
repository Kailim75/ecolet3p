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
