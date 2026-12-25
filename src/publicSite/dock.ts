export const privatePage = (path: string) => ["/404", "/resultats", "/ma-carte-professionnelle", "/unsubscribe", "/guide-formation/pdf"].includes(path);

export function publicDock(path: string) {
  if (path === "/formations/formule-soiree") return { dockLabel: "Les dates", target: "#dates-du-soir" };
  if (path === "/calendrier-examens") return { dockLabel: "Examens", target: "#ecrits" };
  if (path.startsWith("/guide-formation")) return { dockLabel: "Programme", target: "#programme" };
  if (path.startsWith("/audit-") || path === "/ma-carte-professionnelle" || path === "/resultats") return { dockLabel: "Accéder", target: "#outil" };
  if (path === "/formations/renouvellement" || path === "/renouvellement-carte-professionnelle") return { dockLabel: "Mon métier", target: "#metiers" };
  if (["/formation-accessibilite-pmr", "/accompagnement-gestion-activite", "/aide-administrative-creation-entreprise", "/formations/anglais-professionnel", "/stage-recuperation-points"].includes(path))
    return { dockLabel: "Demande", target: "#demande" };
  const course = /^\/formations\/(vtc|taxi|vmdtr)\/\d+$/.exec(path);
  if (course) return { dockLabel: "Les dates", target: "/formations/" + course[1] + "#sessions" };
  return { dockLabel: "Formations", target: "/formations" };
}
