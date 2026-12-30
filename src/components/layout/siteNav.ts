// Menu unique du site : mêmes libellés et mêmes destinations sur toutes les pages.
export type NavLink = { name: string; path: string };
export type NavItem = NavLink | { name: string; children: NavLink[] };

const jobLinks = (prefix: string): NavLink[] => [
  { name: "VTC", path: prefix + "vtc" },
  { name: "Taxi", path: prefix + "taxi" },
  { name: "Moto-taxi", path: prefix + "vmdtr" },
];

export const firstCard = { name: "Première carte", children: jobLinks("/formations/") };
export const renewal = { name: "Renouvellement", children: jobLinks("/formations/continue-") };

// Accès directs, dans le même ordre sur ordinateur et sur téléphone.
export const directLinks: NavLink[] = [
  { name: "Passerelle", path: "/passerelle-vtc-taxi" },
  { name: "Mobilité Taxi", path: "/formations/mobilite" },
  { name: "Location examen", path: "/services/location-vehicule-examen" },
  { name: "Préparation en ligne", path: "/preparation-examen-en-ligne" },
];

export const more = {
  name: "Plus",
  children: [
    { name: "Sessions et tarifs", path: "/formations#sessions" },
    { name: "L’école", path: "/a-propos" },
    { name: "Résultats de l’école", path: "/nos-chiffres" },
    { name: "Avis des élèves", path: "/#avis" },
    { name: "Visiter le centre", path: "/#visite" },
    { name: "Stage de récupération de points", path: "/stage-recuperation-points" },
    { name: "Accessibilité TPMR", path: "/formation-accessibilite-pmr" },
    { name: "Gestion d’activité", path: "/accompagnement-gestion-activite" },
    { name: "Aide administrative", path: "/aide-administrative-creation-entreprise" },
    { name: "Blog", path: "/blog" },
    { name: "Espace élève", path: "/resultats" },
  ],
};

export const contact: NavLink = { name: "Contact", path: "/contact" };

export const siteNav: NavItem[] = [firstCard, renewal, ...directLinks, more, contact];
export const mainCta = "Être rappelé";

// Les mêmes destinations sont regroupées par objectif sur grand écran.
export const catalogue = { name: "Formations", children: [
  { name: "Toutes les formations", path: "/formations" },
  { name: firstCard.name, path: "/formations#initiales" },
  { name: "Formation continue", path: "/formations#continues" },
  { name: "Passerelle", path: "/formations#passerelles" },
  ...directLinks.slice(1),
] };
export const calendar = { name: "Calendrier", path: "/#planning" };
export const school = more.children[1];
export const desktopNav: NavItem[] = [catalogue, calendar, school, contact, more];
