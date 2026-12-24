// Catalogue complet des formations ÉCOLE T3P
// Données statiques pour les formations, packs et parrainage
import tarifs from "@/data/tarifs.json";

export interface FormationOffer {
  id: string;
  title: string;
  subtitle?: string;
  price: number;
  priceAlt?: number; // For group/individual pricing
  duration: string;
  durationHours?: number; // Une formation initiale suit les horaires de la session choisie.
  alma4x: string;
  features?: string[];
  accroche?: string;
  link: string;
  category: "initiale" | "continue" | "passerelle" | "mobilite" | "recup-points" | "complementaire";
  format?: "journee" | "soiree";
  badge?: string;
  amountCents: number;
  emoji?: string;
}

export interface PackOffer {
  id: string;
  title: string;
  emoji: string;
  description: string;
  journee: PackVariant;
  soiree: PackVariant;
}

export interface PackVariant {
  composition: string;
  prixSepares: number;
  prixPack: number;
  economie: number;
  alma4x: string;
  amountCents: number;
}

// ============ 1. FORMATIONS INITIALES ============
export const formationsInitiales: FormationOffer[] = [
  {
    id: "initiale-taxi-journee",
    title: "Formation Taxi",
    subtitle: "Formation Complète — Journée",
    price: tarifs.initiale,
    duration: "5 journées selon le planning",
    alma4x: "247,50€/mois",
    format: "journee",
    features: ["Premier examen CMA inclus", "2 h de conduite", "Véhicule pour l’examen pratique", "Accès aux quiz en ligne"],
    link: "/formations/taxi?rythme=journee",
    category: "initiale",
    badge: "Examen inclus",
    amountCents: tarifs.initiale * 100,
    emoji: "🚕",
  },
  {
    id: "initiale-taxi-soiree",
    title: "Formation Taxi",
    subtitle: "Formation Flexible — Soirée",
    price: tarifs.initiale,
    duration: "10 soirées selon le planning",
    alma4x: "247,50€/mois",
    format: "soiree",
    features: ["Premier examen CMA inclus", "2 h de conduite", "Véhicule pour l’examen pratique", "Accès aux quiz en ligne"],
    link: "/formations/taxi?rythme=soiree",
    category: "initiale",
    badge: "Examen inclus",
    amountCents: tarifs.initiale * 100,
    emoji: "🚕",
  },
  {
    id: "initiale-vtc-journee",
    title: "Formation VTC",
    subtitle: "Formation Complète — Journée",
    price: tarifs.initiale,
    duration: "5 journées selon le planning",
    alma4x: "247,50€/mois",
    format: "journee",
    features: ["Premier examen CMA inclus", "2 h de conduite", "Véhicule pour l’examen pratique", "Accès aux quiz en ligne"],
    link: "/formations/vtc?rythme=journee",
    category: "initiale",
    badge: "Examen inclus",
    amountCents: tarifs.initiale * 100,
    emoji: "🚘",
  },
  {
    id: "initiale-vtc-soiree",
    title: "Formation VTC",
    subtitle: "Formation Flexible — Soirée",
    price: tarifs.initiale,
    duration: "10 soirées selon le planning",
    alma4x: "247,50€/mois",
    format: "soiree",
    features: ["Premier examen CMA inclus", "2 h de conduite", "Véhicule pour l’examen pratique", "Accès aux quiz en ligne"],
    link: "/formations/vtc?rythme=soiree",
    category: "initiale",
    badge: "Examen inclus",
    amountCents: tarifs.initiale * 100,
    emoji: "🚘",
  },
  {
    id: "initiale-vmdtr-journee",
    title: "Formation VMDTR",
    subtitle: "Formation Complète — Journée",
    price: tarifs.initiale,
    duration: "5 journées selon le planning",
    alma4x: "247,50€/mois",
    format: "journee",
    features: ["Premier examen CMA inclus", "2 h de conduite", "Véhicule pour l’examen pratique", "Accès aux quiz en ligne"],
    link: "/formations/vmdtr?rythme=journee",
    category: "initiale",
    badge: "Examen inclus",
    amountCents: tarifs.initiale * 100,
    emoji: "🏍️",
  },
  {
    id: "initiale-vmdtr-soiree",
    title: "Formation VMDTR",
    subtitle: "Formation Flexible — Soirée",
    price: tarifs.initiale,
    duration: "10 soirées selon le planning",
    alma4x: "247,50€/mois",
    format: "soiree",
    features: ["Premier examen CMA inclus", "2 h de conduite", "Véhicule pour l’examen pratique", "Accès aux quiz en ligne"],
    link: "/formations/vmdtr?rythme=soiree",
    category: "initiale",
    badge: "Examen inclus",
    amountCents: tarifs.initiale * 100,
    emoji: "🏍️",
  },
];

// ============ 2. FORMATIONS CONTINUES ============
export const formationsContinues: FormationOffer[] = [
  {
    id: "continue-vtc",
    title: "Formation Continue VTC",
    subtitle: "Renouvellement obligatoire",
    price: tarifs.continueVTC,
    duration: "14 heures",
    durationHours: 14,
    alma4x: "42,50€/mois",
    link: "/formations/continue-vtc",
    category: "continue",
    amountCents: tarifs.continueVTC * 100,
    emoji: "🔄",
  },
  {
    id: "continue-taxi",
    title: "Formation Continue Taxi",
    subtitle: "Renouvellement obligatoire",
    price: tarifs.continueTaxi,
    duration: "14 heures",
    durationHours: 14,
    alma4x: "62,50€/mois",
    link: "/formations/continue-taxi",
    category: "continue",
    amountCents: tarifs.continueTaxi * 100,
    emoji: "🔄",
  },
  {
    id: "continue-vmdtr",
    title: "Formation Continue VMDTR",
    subtitle: "Renouvellement obligatoire",
    price: tarifs.continueVMDTR,
    duration: "14 heures",
    durationHours: 14,
    alma4x: "62,50€/mois",
    link: "/formations/continue-vmdtr",
    category: "continue",
    amountCents: tarifs.continueVMDTR * 100,
    emoji: "🔄",
  },
];

// ============ 3. PASSERELLES ============
const prestationsPasserelle = [
  "Premier examen CMA inclus",
  "Conduite et véhicule d’examen inclus en salle",
  "Retour en cours sans frais de formation après un échec à l’écrit",
  "Véhicule fourni au deuxième passage après un échec à la conduite, hors nouveaux frais CMA",
];

export const formationsPasserelles: FormationOffer[] = [
  {
    id: "passerelle-taxi",
    title: "Passerelle Taxi",
    subtitle: "Pour les VTC/Moto-taxi voulant devenir Taxi",
    price: tarifs.passerelle,
    features: prestationsPasserelle,
    duration: `${tarifs.dureePasserelleTaxiHeures} heures`,
    durationHours: tarifs.dureePasserelleTaxiHeures,
    alma4x: "166,25€/mois",
    link: "/passerelle-vtc-taxi?metier=taxi",
    category: "passerelle",
    amountCents: tarifs.passerelle * 100,
    emoji: "🚕",
  },
  {
    id: "passerelle-vtc",
    title: "Passerelle VTC",
    subtitle: "Pour les Taxi/Moto-taxi voulant devenir VTC",
    price: tarifs.passerelle,
    features: prestationsPasserelle,
    duration: `${tarifs.dureePasserelleHeures} heures`,
    durationHours: tarifs.dureePasserelleHeures,
    alma4x: "166,25€/mois",
    link: "/passerelle-vtc-taxi?metier=vtc",
    category: "passerelle",
    amountCents: tarifs.passerelle * 100,
    emoji: "🚘",
  },
  {
    id: "passerelle-vmdtr",
    title: "Passerelle VMDTR",
    subtitle: "Pour les Taxi/VTC voulant devenir Moto-taxi",
    price: tarifs.passerelle,
    features: prestationsPasserelle,
    duration: `${tarifs.dureePasserelleHeures} heures`,
    durationHours: tarifs.dureePasserelleHeures,
    alma4x: "166,25€/mois",
    link: "/passerelle-vtc-taxi?metier=vmdtr",
    category: "passerelle",
    amountCents: tarifs.passerelle * 100,
    emoji: "🏍️",
  },
];

// ============ 4. RENOUVELLEMENT & MOBILITÉ ============
export const formationsMobilite: FormationOffer[] = [
  {
    id: "renouvellement-carte-pro",
    title: "Renouvellement Carte Pro Taxi",
    subtitle: "Formation obligatoire",
    price: tarifs.continueTaxi,
    duration: "14 heures",
    durationHours: 14,
    alma4x: "62,50€/mois",
    link: "/formations/continue-taxi",
    category: "mobilite",
    amountCents: tarifs.continueTaxi * 100,
    emoji: "📋",
  },
  {
    id: "mobilite-92",
    title: "Mobilité Géographique — Hauts-de-Seine (92)",
    price: tarifs.mobiliteGeographique,
    duration: `${tarifs.dureeMobilite92Heures} heures`,
    durationHours: tarifs.dureeMobilite92Heures,
    alma4x: "110€/mois",
    link: "/?objectif=mobilite&metier=taxi&departement=92#planning",
    category: "mobilite",
    amountCents: tarifs.mobiliteGeographique * 100,
    emoji: "📍",
  },
  {
    id: "mobilite-75",
    title: "Mobilité Géographique — Paris (75)",
    price: tarifs.mobiliteGeographique,
    duration: `${tarifs.dureeMobilite75Heures} heures`,
    durationHours: tarifs.dureeMobilite75Heures,
    alma4x: "110€/mois",
    link: "/?objectif=mobilite&metier=taxi&departement=75#planning",
    category: "mobilite",
    amountCents: tarifs.mobiliteGeographique * 100,
    emoji: "📍",
  },
];

// ============ 5. RÉCUPÉRATION DE POINTS ============
export const formationRecupPoints: FormationOffer = {
  id: "recup-points",
  title: "Stage de Récupération de Points",
  subtitle: "Stage agréé 2 jours",
  price: tarifs.recuperationPoints,
  duration: "2 jours (14 heures)",
  durationHours: 14,
  alma4x: "62,50€/mois",
  accroche: "Récupérez jusqu'à 4 points sur votre permis en 2 jours",
  features: ["Jusqu'à 4 points récupérés", "Attestation immédiate", "Animateurs agréés"],
  link: "/stage-recuperation-points",
  category: "recup-points",
  amountCents: tarifs.recuperationPoints * 100,
  emoji: "🛡️",
};

// ============ 6. FORMATIONS COMPLÉMENTAIRES ============
export const formationsComplementaires: FormationOffer[] = [
  {
    id: "formation-pmr",
    title: "Formation Accessibilité / Transport PMR",
    price: tarifs.pmr,
    duration: "14 heures (2 jours)",
    durationHours: 14,
    alma4x: "72,50€/mois",
    accroche: "Élargissez votre clientèle et maîtrisez le transport de personnes à mobilité réduite",
    features: [
      "Réglementation PMR",
      "Manipulation fauteuils roulants",
      "Communication adaptée",
      "Gestes et postures",
      "Sécurité embarquement/débarquement",
    ],
    link: "/formation-accessibilite-pmr",
    category: "complementaire",
    amountCents: tarifs.pmr * 100,
    emoji: "♿",
  },
  {
    id: "formation-gestion",
    title: "Formation Gestion & Création d'Entreprise",
    price: tarifs.gestionEntreprise,
    duration: "21 heures (3 jours)",
    durationHours: 21,
    alma4x: "97,50€/mois",
    accroche: "Lancez votre activité de chauffeur sur des bases solides",
    features: [
      "Choix du statut juridique",
      "Obligations comptables et fiscales",
      "Business plan simplifié",
      "Gestion de trésorerie",
      "Assurances professionnelles & URSSAF",
    ],
    link: "/accompagnement-gestion-activite",
    category: "complementaire",
    amountCents: tarifs.gestionEntreprise * 100,
    emoji: "💼",
  },
  {
    id: "formation-anglais",
    title: "Renforcement en Anglais Professionnel",
    price: tarifs.anglais,
    duration: "20 heures (5 demi-journées)",
    durationHours: 20,
    alma4x: "87,50€/mois",
    accroche: "Accueillez vos clients internationaux avec professionnalisme",
    features: [
      "Vocabulaire transport et itinéraire",
      "Accueil client en anglais",
      "Conversation courante",
      "Gestion de situations (retards, réclamations)",
      "Vocabulaire touristique Paris/IDF",
    ],
    link: "/formations/anglais-professionnel",
    category: "complementaire",
    amountCents: tarifs.anglais * 100,
    emoji: "🇬🇧",
  },
  {
    id: "formation-admin",
    title: "Accompagnement Administratif",
    price: tarifs.accompagnementAdmin,
    priceAlt: 290,
    duration: "7 heures (1 journée)",
    durationHours: 7,
    alma4x: "à partir de 47,50€/mois",
    accroche: "On s'occupe de la paperasse pour vous — concentrez-vous sur votre réussite",
    features: [
      "Création dossier carte professionnelle",
      "Inscription registre T3P",
      "Démarches préfecture",
      "Inscription plateformes VTC",
      "Aide immatriculation et assurances",
    ],
    link: "/aide-administrative-creation-entreprise",
    category: "complementaire",
    amountCents: tarifs.accompagnementAdmin * 100,
    emoji: "📋",
  },
];

// ============ 7. PACKS ============
export const packs: PackOffer[] = [
  {
    id: "pack-double-activite",
    title: "Pack Double Activité",
    emoji: "🔥",
    description: "Pour les chauffeurs qui veulent cumuler deux cartes professionnelles.",
    journee: {
      composition: "Initiale journée + Passerelle au choix",
      prixSepares: 1655,
      prixPack: 1490,
      economie: 165,
      alma4x: "372,50€/mois",
      amountCents: 149000,
    },
    soiree: {
      composition: "Initiale soirée + Passerelle au choix",
      prixSepares: 1655,
      prixPack: 1490,
      economie: 165,
      alma4x: "372,50€/mois",
      amountCents: 149000,
    },
  },
  {
    id: "pack-reconversion",
    title: "Pack Reconversion Complète",
    emoji: "🚀",
    description: "Pour ceux qui repartent de zéro avec un permis fragilisé.",
    journee: {
      composition: "Initiale journée + Stage récupération de points (14h)",
      prixSepares: 1240,
      prixPack: 1090,
      economie: 150,
      alma4x: "272,50€/mois",
      amountCents: 109000,
    },
    soiree: {
      composition: "Initiale soirée + Stage récupération de points (14h)",
      prixSepares: 1240,
      prixPack: 1090,
      economie: 150,
      alma4x: "272,50€/mois",
      amountCents: 109000,
    },
  },
  {
    id: "pack-entrepreneur",
    title: "Pack Entrepreneur",
    emoji: "💼",
    description: "Pour les primo-accédants qui veulent se lancer avec toutes les clés en main.",
    journee: {
      composition: "Initiale journée + Gestion & Création d'entreprise (21h)",
      prixSepares: 1380,
      prixPack: 1190,
      economie: 190,
      alma4x: "297,50€/mois",
      amountCents: 119000,
    },
    soiree: {
      composition: "Initiale soirée + Gestion & Création d'entreprise (21h)",
      prixSepares: 1380,
      prixPack: 1190,
      economie: 190,
      alma4x: "297,50€/mois",
      amountCents: 119000,
    },
  },
  {
    id: "pack-serenite",
    title: "Pack Sérénité Administrative",
    emoji: "📋",
    description: "Pour ne pas s'embêter avec les démarches après la formation.",
    journee: {
      composition: "Initiale journée + Accompagnement administratif (7h groupe)",
      prixSepares: 1180,
      prixPack: 1090,
      economie: 90,
      alma4x: "272,50€/mois",
      amountCents: 109000,
    },
    soiree: {
      composition: "Initiale soirée + Accompagnement administratif (7h groupe)",
      prixSepares: 1180,
      prixPack: 1090,
      economie: 90,
      alma4x: "272,50€/mois",
      amountCents: 109000,
    },
  },
  {
    id: "pack-international",
    title: "Pack International",
    emoji: "🇬🇧",
    description: "Pour les chauffeurs visant une clientèle internationale (aéroports, gares, zones touristiques).",
    journee: {
      composition: "Initiale journée + Anglais professionnel (20h)",
      prixSepares: 1340,
      prixPack: 1190,
      economie: 150,
      alma4x: "297,50€/mois",
      amountCents: 119000,
    },
    soiree: {
      composition: "Initiale soirée + Anglais professionnel (20h)",
      prixSepares: 1340,
      prixPack: 1190,
      economie: 150,
      alma4x: "297,50€/mois",
      amountCents: 119000,
    },
  },
  {
    id: "pack-accessibilite",
    title: "Pack Accessibilité",
    emoji: "♿",
    description: "Pour élargir sa clientèle aux personnes à mobilité réduite.",
    journee: {
      composition: "Initiale journée + Formation PMR (14h)",
      prixSepares: 1280,
      prixPack: 1150,
      economie: 130,
      alma4x: "287,50€/mois",
      amountCents: 115000,
    },
    soiree: {
      composition: "Initiale soirée + Formation PMR (14h)",
      prixSepares: 1280,
      prixPack: 1150,
      economie: 130,
      alma4x: "287,50€/mois",
      amountCents: 115000,
    },
  },
];

// ============ 8. PROGRAMME PARRAINAGE ============
export const parrainage = {
  title: "Parrainez, Économisez",
  subtitle: "Gagnez jusqu'à 100€ par filleul",
  avantages: {
    parrain: "100€ de réduction sur sa prochaine formation",
    filleul: "50€ de réduction sur sa première formation",
    illimite: "Parrainage illimité : cumulez les réductions",
  },
  etapes: [
    "L'ancien élève recommande ÉCOLE T3P à un proche",
    "Le filleul s'inscrit en mentionnant le nom de son parrain",
    "Les deux reçoivent automatiquement leur réduction",
  ],
  whatsappUrl: "https://wa.me/33783787663?text=Bonjour%2C%20je%20souhaite%20parrainer%20un%20proche%20pour%20une%20formation.",
};

// ============ BADGES DE CONFIANCE ============
export const trustBadges = [
  { label: "Deuxième passage accompagné, hors frais CMA", emoji: "✅" },
  { label: "Taxi, VTC et moto-taxi", emoji: "✅" },
  { label: "Petits groupes personnalisés", emoji: "✅" },
  { label: "Paiement 4× sans frais Alma", emoji: "✅" },
];
