import { GoalArt } from "@/components/layout/GoalArt";
import MobileHelp from "@/components/layout/MobileHelp";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ArrowDown,
  Maximize2,
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  Phone,
  Play,
  Star,
  X,
} from "lucide-react";
import { withCampaign } from "@/components/formations/courseLinks";
import prices from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "@/lib/avis";
import { publicHours, publicPrice, type PublicSession } from "@/lib/publicSessions";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import lesson from "@/assets/center/formation-whiteboard.jpg";
import reception from "@/assets/center/accueil-reception.jpg";
import room from "@/assets/center/salle-formation-equipee.jpg";
import ClassFilm from "../school/ClassFilm";
import { jobs, type Project, type Job, type OverviewFilter, type Inquiry, type Selection } from "./types";
import { overviewFromUrl, planningProject, planningSearch, previewEntry } from "./entry";
import { canRequest, chronological, compatible, needsExam, recommend, sessionProject } from "./schedule";
import Calendar from "./Calendar";
import ContactLink from "./ContactLink";
import { useContactDisplay } from "./useContactDisplay";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePublicSchedule } from "@/hooks/usePublicSchedule";
import { isSameOffer } from "@/lib/publicSessions";
import { confirmedTerms, upcoming } from "./schedule";
import { almaOffers } from "@/lib/almaValidation";
import { Offers, Commitments, Budget } from "./Offers";
import Campus from "./Campus";
import Guide from "./Guide";
import Choices, { type Topic } from "./Choices";
import InquiryForm, { inquiryTitles, leadMode, trackInquiryOpen, type InquiryDraft } from "./InquiryForm";
import "./Storefront.css";

type View = { kind: "initial" | "bridge"; job: Job };
type Panel =
  | { page: "guide" | "tour" }
  | { page: "choices"; topic: Topic; job?: Job }
  | { page: "budget"; project: Project }
  | { page: "register"; selection: Selection; action: "place" | "callback" }
  | { page: "slots"; selection: Selection; action: "place" | "callback"; editing: boolean }
  | { page: "request"; request: Inquiry };
const topics: Record<Topic, string> = {
  comparison: "Quel budget prévoir ?",
  retry: "Votre deuxième passage",
  quote: "Devis de conduite",
  online: "Votre formation en ligne",
  renew: "Renouveler ma carte",
  rental: "Location pour l’examen",
  mobility: "Mobilité Taxi",
  bridge: "Obtenir une deuxième carte",
};
const sections = {
  formules: "Formations",
  planning: "Sessions",
  campus: "T3P Campus",
  avis: "Avis",
  ecole: "L’école",
  faq: "FAQ",
};
// Les dates et les extraits proviennent de la fiche de l’ancienne enseigne.
// Le relevé chiffré de Google est indépendant des témoignages.
const reviewPage = "https://centre.contact/f/drop-academy-montrouge-formations-taxi-vtc-vmdtr-stage-recuperation-de-points-13810764/";
const month = new Date(avisGoogle.releveLe + "T12:00Z").toLocaleDateString("fr-FR", {
  month: "long", year: "numeric", timeZone: "UTC",
});
const reviewDate = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
const reviews = [
  {
    path: "Taxi parisien", author: "Wissem B.", date: "2026-10-28", fragment: "wissem%20benyounes",
    body: "Examen conduite réussi au deuxième passage",
  },
  {
    path: "VTC", author: "Joseph M.", date: "2026-10-02", fragment: "Joseph%20MANARI",
    body: "Dès l’accueil, on se sent accompagné et considéré.",
  },
  {
    path: "Mobilité Taxi", author: "Zineddine N.", date: "2026-10-02", fragment: "zineddine%20nehlil",
    body: "Merci également à Karim pour sa disponibilité et sa gentillesse.",
  },
];
const slides = [
  { url: "/images/hero-formation-session.jpg", alt: "Cours de préparation à l’examen à Montrouge" },
  { url: lesson, alt: "Un formateur explique un exercice aux élèves en salle" },
  { url: reception, alt: "Accueil du centre de Montrouge" },
  { url: room, alt: "Salle de formation de Montrouge" },
];
const jobRates = { taxi: prices.continueTaxi, vtc: prices.continueVTC, vmdtr: prices.continueVMDTR };
const label = {
  initial: "Première carte",
  renew: "Renouvellement",
  bridge: "Passerelle",
  mobility: "Mobilité",
  rental: "Location",
};

type Family = NonNullable<OverviewFilter["kind"]>;

// Aucun métier n’est déduit de la première date du planning.
const goals: [Family, string, string, string, number][] = [
  ["initial", "Je deviens chauffeur", "Première carte", "Préparer l’examen", prices.initiale],
  ["renew", "Je renouvelle ma carte", "Formation continue", "Renouveler ma carte", Math.min(...Object.values(jobRates))],
  ["bridge", "J’ajoute un métier", "Passerelle", "Ajouter un métier", prices.passerelle],
  ["mobility", "Je change de zone", "Mobilité Taxi", "Changer de zone", prices.mobiliteGeographique],
];

const families: Array<[Family, string]> = [
  ["initial", "Formation initiale"],
  ["renew", "Formation continue"],
  ["mobility", "Mobilité Taxi"],
];

function familyLabel(kind: Family, rows: PublicSession[], status: string) {
  // Le renouvellement dépend de la carte détenue : le métier est demandé avant les dates.
  if (kind === "renew") return "Taxi, VTC ou moto-taxi";
  if (status !== "ready") return status === "error" ? "Revoir le planning" : "Chargement…";
  const now = new Date();
  const sessions = rows.filter(r => sessionProject(r)?.kind === kind && upcoming(r, now) && confirmedTerms(r)).sort(chronological);
  const first = sessions.find(r => canRequest(r, false, now));
  if (!first) return sessions.length ? "Consulter les conditions" : "Recevoir les dates";
  const p = sessionProject(first)!;
  const job = kind === "mobility" ? (p.sector === "75" ? "Paris" : p.sector === "92" ? "Hauts-de-Seine" : "Taxi") : jobs[p.job];
  const date = new Date(first.start_date + "T12:00Z").toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", timeZone: "Europe/Paris",
  });
  return job + " · " + date;
}

function heading(panel: Panel) {
  switch (panel.page) {
    case "tour":
      return "Visite de l’école en photos";
    case "guide":
      return "Trouver ma formation";
    case "choices":
      return topics[panel.topic];
    case "budget":
      return "Comparer les budgets";
    case "slots":
      return "Choisir un créneau";
    case "register":
      return "Votre dossier d’examen";
    case "request":
      return inquiryTitles[panel.request.type];
  }
}

function sameOffer(a: Project | undefined, b: Project) {
  return a && a.job === b.job && a.kind === b.kind;
}

function SessionChoices({
  data,
  panel,
  onChoice,
  onPlanning,
}: {
  data: ReturnType<typeof usePublicSchedule>;
  panel: Extract<Panel, { page: "slots" }>;
  onChoice: (selection: Selection) => void;
  onPlanning: (project: Project) => void;
}) {
  const { project, row: current, registered } = panel.selection;
  const anyTime = { ...project, format: undefined };
  const rows = data.rows
    .filter((row) => compatible(row, anyTime) && canRequest(row, panel.editing && registered && row.id === current.id))
    .sort(chronological);
  return (
    <div className="v52-stack">
      <p>
        <strong>{label[project.kind]} {jobs[project.job]} {project.sector}</strong>
        {panel.editing ? " · Choisissez une date pour reprendre votre demande." : " · Inscriptions ouvertes uniquement."}
      </p>
      {data.status === "loading" ? (
        <p role="status">Vérification des dates…</p>
      ) : data.status === "error" ? (
        <p role="alert">
          Calendrier indisponible. <button className="v52-link" onClick={data.onRetry}>Réessayer</button>
        </p>
      ) : rows.length ? (
        <div className="v532-slot-options">
          {rows.map((row) => {
            const next = sessionProject(row)!;
            const rhythm = row.web_mode === "distance" ? "À distance" : next.format === "night" ? "Soir" : next.format === "day" ? "Journée" : "Stage";
            const same = panel.editing && row.id === current.id;
            return (
              <button
                key={row.id}
                aria-pressed={same}
                onClick={() => onChoice({
                  project: { ...next, sector: next.sector ?? project.sector },
                  row,
                  registered: same && registered,
                })}
              >
                <span>
                  <strong>{rhythm} · {formatSessionPeriod(row.start_date, row.end_date)}</strong>
                  <small>{publicHours(row)}{same && " · Choix actuel"}</small>
                </span>
                <strong>{publicPrice(row)}</strong>
              </button>
            );
          })}
        </div>
      ) : (
        <p>Aucun nouveau créneau disponible. Vous pouvez demander les prochaines dates sur le planning.</p>
      )}
      <button className="v52-link" onClick={() => onPlanning(anyTime)}>
        {panel.editing ? "Quitter la demande et revoir le planning" : "Voir le planning"}
      </button>
    </div>
  );
}

function PreviewNotice() {
  const mode = useContactDisplay();
  if (mode === "live") return null;
  return (
    <p className="v53-preview">
      {mode === "simulate"
        ? "Aperçu privé · Les demandes sont simulées, sans envoi."
        : "Aperçu privé · Enregistrement de demandes fictives uniquement."}
    </p>
  );
}

export default function Storefront({
  navigationKey,
  onSection,
  header,
}: {
  /** Inclut les liens internes du menu, même sans événement hashchange. */
  navigationKey?: string;
  onSection?: (id: string, search: string, replace: boolean) => void;
  /** Menu commun du site. Le rappel s’ouvre avec le projet en cours. */
  header?: (actions: { callback: () => void }) => ReactNode;
} = {}) {
  const ContactBlock = onSection ? "section" : "footer";
  const demo = leadMode() !== "live";
  const address = typeof window === "undefined" ? { search: "", pathname: "/", hash: "" } : window.location;
  const entry = previewEntry(address) ?? {};
  const data = usePublicSchedule();
  // Le menu public est déjà responsive. Seul l’ancien aperçu distingue deux menus.
  const mobile = useIsMobile(!header);
  const [overview, setOverview] = useState<OverviewFilter>(() => overviewFromUrl(address));
  const initialProject = planningProject(address) ?? entry.project;
  const [project, setProject] = useState<Project | undefined>(initialProject);
  // Métier et objectif filtrés dans la vue d’ensemble du planning.
  const hint: Project | undefined = overview.kind && overview.job
    ? { kind: overview.kind, job: overview.job, format: overview.format } : undefined;
  // Dernier métier choisi par le visiteur. Aucun métier n’est supposé avant ce choix.
  const [lastJob, setLastJob] = useState<Job | undefined>(initialProject?.job ?? overview.job);
  const [view, setView] = useState<View>({
    job: initialProject?.job ?? overview.job ?? "vtc",
    kind: (initialProject?.kind ?? overview.kind) === "bridge" ? "bridge" : "initial",
  });
  const [selected, setSelected] = useState<Selection>();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [slide, setSlide] = useState(0);
  const [allReviews, setAllReviews] = useState(false);
  const draft = useRef<InquiryDraft | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const dialogTitle = useRef<HTMLHeadingElement>(null);
  const activeSearch = useRef(address.search);
  const calendarProject = project ?? view;
  const job = calendarProject.job;
  // Une seule offre pilote le titre, le prix, les prestations et la prochaine date.
  const landing = project ?? hint;
  const objective = landing?.kind ?? overview.kind;
  const isRenew = objective === "renew";
  const isBridge = objective === "bridge";
  const initialContact = useRef<false | "visite" | "rappel">(false);
  const initialAnchor = useRef(address.hash.slice(1) || entry.target);
  const next = landing && data.status === "ready" && landing.format !== "online"
    ? recommend(data.rows, landing, selected?.row.id) : undefined;
  const roomPrice = isBridge ? prices.passerelle : prices.initiale;
  const canSplit = (!next || (next.price_override ?? next.formations.price) === prices.initiale)
    && almaOffers.some(offer => offer.id === "initiale-" + (landing?.job ?? "vtc") + "-journee" &&
      offer.amountCents === prices.initiale * 100);
  // L’action de la fiche garde la priorité quand le calendrier est à l’écran.
  const [datesVisible, setDatesVisible] = useState(false);
  const publicHome = !!header;
  useEffect(() => {
    if (!publicHome || typeof IntersectionObserver === "undefined") return;
    const targets = document.querySelectorAll(".school-home .v52-hero .v52-primary, .school-home #planning");
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setDatesVisible(visible.size > 0);
    }, { rootMargin: "-72px 0px -64px" });
    targets.forEach(target => observer.observe(target));
    return () => observer.disconnect();
  }, [publicHome]);

  useEffect(() => {
    const followContact = () => {
      const target = window.location.hash.slice(1) || entry.target;
      if (target !== "visite" && target !== "rappel") {
        initialContact.current = false;
        return;
      }
      if (initialContact.current === target) return;
      initialContact.current = target;
      const request: Inquiry = {
        type: target === "visite" ? "visit" : "callback",
        project: planningProject(window.location) ?? previewEntry(window.location)?.project,
      };
      trackInquiryOpen(request);
      setPanel({ page: "request", request });
    };
    followContact();
    const anchor = window.location.hash.slice(1) || entry.target;
    if (anchor && !initialContact.current) document.getElementById(anchor)?.scrollIntoView?.({ behavior: "instant" });
    window.addEventListener("hashchange", followContact);
    return () => window.removeEventListener("hashchange", followContact);
  }, [entry.target, navigationKey]);

  // Les dates chargées après le premier affichage déplacent les blocs suivants.
  // Recaler le lien d’arrivée une seule fois, sauf si le visiteur a pris la main.
  useEffect(() => {
    const id = initialAnchor.current;
    if (!id || initialContact.current || !document.getElementById(id)) return;
    const controller = new AbortController();
    const cancel = () => {
      initialAnchor.current = undefined;
      controller.abort();
    };
    for (const event of ["wheel", "pointerdown", "keydown", "touchstart", "hashchange"]) {
      window.addEventListener(event, cancel, { passive: true, signal: controller.signal });
    }
    if (data.status !== "loading") {
      void Promise.resolve(document.fonts?.ready).then(() => {
        if (!controller.signal.aborted && initialAnchor.current === id && (window.location.hash.slice(1) || entry.target) === id) {
          document.getElementById(id)?.scrollIntoView?.({ behavior: "instant" });
        }
        if (!controller.signal.aborted) cancel();
      });
    }
    return () => controller.abort();
  }, [data.status, entry.target]);

  useEffect(() => {
    if (panel) dialogTitle.current?.focus();
  }, [panel]);

  useEffect(() => {
    const restore = () => {
      // Une ancre (avis, engagements) ne remplace pas un projet déjà choisi
      // dans le calendrier par la formule que l'élève est en train de comparer.
      if (window.location.search === activeSearch.current) return;
      activeSearch.current = window.location.search;
      draft.current = null;
      setPanel(null);
      const previous = planningProject(window.location) ?? previewEntry(window.location)?.project;
      setProject(previous);
      const restored = overviewFromUrl(window.location);
      setLastJob(previous?.job ?? restored.job);
      setOverview(restored);
      setView({ job: previous?.job ?? restored.job ?? "vtc", kind: (previous?.kind ?? restored.kind) === "bridge" ? "bridge" : "initial" });
      setSelected((choice) => choice && previous && compatible(choice.row, previous) ? choice : undefined);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function open(p: Panel) {
    if (!panel && document.activeElement instanceof HTMLElement) {
      // Le lien de rappel dans le menu mobile est masqué dès l’ouverture du dialogue.
      returnTo.current = document.activeElement.closest("#menu-mobile")
        ? document.querySelector<HTMLButtonElement>('header button[aria-controls="menu-mobile"]')
        : document.activeElement;
    }
    setPanel(p);
  }
  function close() {
    initialContact.current = false;
    draft.current = null;
    setPanel(null);
  }
  function linkSection(id: string, filters?: Project | null, list = overview) {
    const search = planningSearch(window.location.search, filters === null ? undefined : filters ?? project, list);
    const replace = window.location.hash === "#" + id;
    if (replace && window.location.search === search) return;
    activeSearch.current = search;
    if (onSection) onSection(id, search, replace);
    else window.history[replace ? "replaceState" : "pushState"](window.history.state, "", window.location.pathname + search + "#" + id);
  }
  function go(id: string, keepDraft = false, filters?: Project | null, list = overview) {
    if (!keepDraft) draft.current = null;
    setPanel(null);
    returnTo.current = null;
    linkSection(id, filters, list);
    requestAnimationFrame(() => {
      const section = document.getElementById(id);
      if (section) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
        section.scrollIntoView?.({ block: "start" });
      }
    });
  }
  function showAll(kind?: Family) {
    const list: OverviewFilter = { kind, job: kind === "mobility" ? "taxi" : undefined };
    setSelected(undefined);
    setProject(undefined);
    setLastJob(list.job);
    if (kind === "initial" || kind === "bridge") setView({ ...view, kind });
    setOverview(list);
    go("planning", false, null, list);
  }
  function filterOverview(list: OverviewFilter) {
    setOverview(list);
    setLastJob(list.job);
    setView({ job: list.job ?? view.job, kind: list.kind === "bridge" ? "bridge" : "initial" });
    linkSection("planning", null, list);
  }
  function choose(topic: Topic, preferred: Job | undefined = lastJob) {
    open({ page: "choices", topic, job: preferred });
  }
  function ask(request: Inquiry) {
    trackInquiryOpen(request);
    open({ page: "request", request });
  }
  function compare(p: Project) {
    open({ page: "budget", project: p });
  }
  function compareView(job: Job, kind: View["kind"]) {
    // Un comparatif ne doit pas annuler un stage déjà choisi dans le planning.
    const comparison = { job, kind };
    setLastJob(job);
    const next = project && sameOffer(project, comparison) ? project : comparison;
    if (!project || needsExam(project)) selectProject(next);
    else setView(comparison);
    linkSection("formules", next);
  }
  function browse(p: Project) {
    const next = project && sameOffer(project, p) ? project : p;
    selectProject(next);
    go("formules", sameOffer(project, p), next);
  }
  function selectProject(p: Project) {
    setOverview({});
    setLastJob(p.job);
    if (!sameOffer(project, p) || (project?.format === "online") !== (p.format === "online") || project?.sector !== p.sector)
      draft.current = null;
    setProject(p);
    setSelected((prev) => (prev && compatible(prev.row, p) ? prev : undefined));
    if (needsExam(p)) setView({ job: p.job, kind: p.kind === "bridge" ? "bridge" : "initial" });
  }
  function pick(p: Project) {
    selectProject(p);
    if (p.kind === "rental") ask({ type: "rental", project: p });
    else if (p.format === "online") ask({ type: "online", project: p });
    else go("planning", true, p);
  }
  function select(p: Project, row: PublicSession, registered: boolean, action: "place" | "callback" = "place") {
    if (!compatible(row, p) || !canRequest(row, registered)) {
      data.onRetry();
      go("planning", false, p);
      return;
    }
    const selection = { project: p, row, registered };
    if (registered) open({ page: "register", selection, action });
    else reserve(selection, action);
  }
  function reserve(selection: Selection, action: "place" | "callback" = "place") {
    selectProject(selection.project);
    setSelected(selection);
    linkSection("planning", selection.project);
    if (action === "callback") ask({ type: "callback", project: selection.project, selection });
    else ask({ type: "place", selection });
  }
  // Une actualisation du CRM ne doit jamais transférer une demande vers un
  // autre cours, ni figer un ancien prix ou un créneau qui vient de disparaître.
  const currentSelection = selected && data.status === "ready" &&
    isSameOffer(selected.row, data.rows.find(row => row.id === selected.row.id)) &&
    canRequest(selected.row, selected.registered) ? selected : undefined;
  function callback() {
    ask({ type: "callback", project: project ?? hint, selection: currentSelection });
  }
  function guarantee() {
    choose("retry");
  }
  function changeChoice() {
    const req = panel?.page === "request" ? panel.request : undefined;
    if ((req?.type === "place" || req?.type === "callback") && req.selection) {
      open({ page: "slots", selection: req.selection, action: req.type, editing: true });
      return;
    }
    const p =
      req && ("project" in req ? req.project : "selection" in req ? req.selection?.project : undefined);
    if (p) selectProject(p);
    go(p?.format === "online" ? "formules" : "planning", true, p);
  }
  function startLanding() {
    if (!landing) return go("planning");
    if (landing.format === "online") return go("campus");
    if (next) return select({ ...landing, ...sessionProject(next) }, next, false);
    pick(landing);
  }
  const quick = [
    { title: "Devenir VTC", action: () => browse({ job: "vtc", kind: "initial" }) },
    { title: "Devenir taxi", action: () => browse({ job: "taxi", kind: "initial" }) },
    { title: "Devenir moto-taxi", action: () => browse({ job: "vmdtr", kind: "initial" }) },
    { title: "Renouveler ma carte", action: () => choose("renew") },
    { title: "Passerelle", action: () => choose("bridge") },
    { title: "Mobilité Taxi", action: () => choose("mobility", "taxi") },
    { title: "Louer un véhicule", action: () => choose("rental") },
  ];
  const shortcuts = quick.map(({ title, action }) => (
    <button key={title} onClick={action}>{title}</button>
  ));
  const menu = Object.entries(sections).map(([id, title]) => (
    <button key={id} onClick={() => go(id)}>
      {title}
    </button>
  ));
  const changeSlide = (by: number) => setSlide((i) => (i + by + slides.length) % slides.length);
  const call = () => ask({ type: "call" });
  const rdv = () => ask({ type: "visit", project: project ?? hint });

  return (
    <>
    {header?.({ callback })}
    <div className={header ? "v52-site school-home" : "v52-site"} id="accueil">
      {demo && !header && (
        <Helmet>
          <title>École T3P · Aperçu · Montrouge</title>
          <meta name="robots" content="noindex,nofollow" />
        </Helmet>
      )}
      <a className="v52-skip" href="#contenu">
        Aller au contenu
      </a>
      <main id="contenu">
        {header && !objective ? (
          <section className="v52-hero welcome" aria-labelledby="titre-formation">
            <div className="welcome-scene">
              <img src="/images/ecole-formation-session-1024.webp"
                alt="Cours de préparation à l’examen dans la salle de Montrouge"
                width="1024" height="768" {...{ fetchpriority: "high" }} />
            </div>
            <div className="welcome-copy">
              <a className="welcome-kicker" href={withCampaign("/a-propos#agrements", address.search)}
                 aria-label="Centre agréé à Montrouge (92) · Voir les agréments">
                Centre agréé · Montrouge (92)
              </a>
              <h1 id="titre-formation">Formations Taxi,<br /> VTC et moto-taxi</h1>
              <p>Préparez votre examen ou renouvelez votre carte professionnelle aux portes de Paris.</p>
              <div className="welcome-actions">
                <button className="v52-primary" type="button" onClick={() => go("choisir")}>
                  Choisir ma formation <ArrowDown aria-hidden />
                </button>
                <a className="welcome-rating" href="#avis" title={"Relevé de " + month}>
                  <span><i>{[1,2,3,4,5].map(i => <Star key={i} size={15} fill="currentColor" aria-hidden />)}</i>
                    <b>{noteGoogle}/5</b></span>
                  <span>{libelleAvisGoogle}</span>
                </a>
              </div>
              <button type="button" aria-label="Voir le centre en photos" className="welcome-visit"
                onClick={() => open({ page: "tour" })} aria-haspopup="dialog">
                <Maximize2 size={20} aria-hidden /> <span>Voir le centre</span>
              </button>
            </div>
          </section>
        ) : (
          <section className="v52-hero" aria-labelledby="titre-formation">
          <div className="v52-classroom">
            <img
              key={slide}
              className={slide === 0 ? "v52-photo v63-lesson" : "v52-photo"}
              src={slide ? slides[slide].url : "/images/hero-formation-session-1200.webp"}
              srcSet={slide ? undefined : "/images/ecole-formation-session-360.webp 360w, /images/hero-formation-session-768.webp 768w, /images/hero-formation-session-1200.webp 1200w"}
              sizes="(max-width: 900px) calc(100vw - 40px), (max-width: 1376px) 42vw, 578px"
              alt={slides[slide].alt}
              {...{ fetchpriority: slide === 0 ? "high" : "auto" }}
              width="1600"
              height="1200"
            />
            <div className="v52-slides">
              <button className="v52-tour" onClick={() => open({ page: "tour" })}>
                <Play size={16} aria-hidden fill="currentColor" />
                Visiter l’école <span>20 s</span>
              </button>
              <button aria-label="Photo précédente" onClick={() => changeSlide(-1)}>
                <ChevronLeft />
              </button>
              <span className="v52-photo-count" aria-live="polite" aria-atomic="true">
                <span className="sr-only">Photo </span>{slide + 1} / {slides.length}
              </span>
              <button aria-label="Photo suivante" onClick={() => changeSlide(1)}>
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="v52-wrap">
            <div className="v52-eyebrow">
              <MapPin size={16} aria-hidden /> 3 rue Corneille, Montrouge (92)
            </div>
            <h1 id="titre-formation">
              {isRenew
                ? "Renouvelez votre carte"
                : landing?.kind === "mobility"
                  ? "Mobilité Taxi"
                : isBridge
                  ? "Changez de métier"
                  : landing?.kind === "rental"
                    ? "Louez votre véhicule"
                    : "Devenez chauffeur"}
              <span>
                {landing?.kind === "mobility"
                  ? landing.sector === "75" ? "Paris" : landing.sector === "92" ? "Hauts-de-Seine" : "Paris ou Hauts-de-Seine"
                  : landing && landing.kind !== "rental"
                  ? jobs[landing.job]
                  : landing
                    ? "pour l’examen"
                    : "Taxi, VTC ou moto-taxi"}
              </span>
            </h1>
            {isRenew ? (
              <>
                <p className="v6-intro">Formation continue à Montrouge sur deux jours en salle.</p>
                <div className="v6-rate">
                  <strong>{next ? publicPrice(next) : landing ? jobRates[landing.job] + " €" : "Tarif selon votre carte"}</strong>
                  <span>{!header && prices.dureeContinueHeures + " h · "}Attestation en fin de stage</span>
                </div>
              </>
            ) : landing?.kind === "mobility" ? (
              <div className="v6-rate">
                <strong>{next ? publicPrice(next) : prices.mobiliteGeographique + " €"}</strong>
                <span>En salle à Montrouge</span>
              </div>
            ) : landing?.kind === "rental" ? (
              <p>Véhicule pour candidat libre sur présentation de votre convocation.</p>
            ) : landing?.format === "online" || landing?.format === "distance" ? (
              <div className="v6-rate">
                <strong>{landing.format === "online"
                  ? (landing.kind === "bridge" ? campus.prixPasserelleEnLigne : campus.prixFormationEnLigne) + " € en ligne"
                  : next ? publicPrice(next) + " à distance" : "Cours à distance"}</strong>
                {landing.format === "online" && <span>Conduite et véhicule sur devis</span>}
              </div>
            ) : (
              <>
                <p className="v6-intro">
                  {isBridge ? "Préparez les épreuves spécifiques de votre nouveau métier." :
                    "5 jours ou 10 soirées en salle, premier examen compris. Conduite et véhicule d’examen inclus."}
                </p>
                <div className="v6-rate">
                  <strong>{next ? publicPrice(next) : roomPrice + " €"} en salle</strong>
                  {!isBridge && canSplit && (
                    <span>ou 4 × {prices.almaInitiale4x} € avec Alma<small>Sous réserve d’acceptation</small></span>
                  )}
                </div>
                <p className="v6-campus-link">
                  <button onClick={() => compare({job: landing?.job ?? view.job, kind: isBridge ? "bridge" : "initial", format: "online"})}>
                    {isBridge ? campus.prixPasserelleEnLigne : campus.prixFormationEnLigne} € en ligne
                  </button>
                  {" · "}Conduite et véhicule sur devis
                </p>
              </>
            )}
            {next && (
              <p className="v52-next">
                Prochaine session · {formatSessionPeriod(next.start_date, next.end_date)} à{" "}
                {next.start_time.slice(0, 5).replace(":", " h ")}
              </p>
            )}
            <div className="v52-actions">
              <button
                className="v52-primary"
                onClick={landing?.kind === "rental" ? () => choose("rental") : startLanding}
              >
                <CalendarDays size={18} />
                {landing?.kind === "rental"
                  ? "Choisir un véhicule"
                  : landing?.format === "online"
                    ? "Essayer Campus"
                    : next
                      ? "Voir ce créneau"
                      : "Voir les sessions"}
              </button>
              {header ? (
                <button className="v63-renew" onClick={() => open({ page: "guide" })} aria-haspopup="dialog">
                  Trouver ma formation <ChevronRight size={17} aria-hidden />
                </button>
              ) : (!landing || landing.kind === "initial") && !isRenew && (
                <button className="v63-renew" onClick={() => choose("renew")} aria-haspopup="dialog">
                  <RefreshCw size={17} aria-hidden /> Je renouvelle ma carte
                </button>
              )}
              {(!header || isRenew) && (
                <button className="v6-hero-callback" onClick={callback} aria-label="Être rappelé gratuitement">Être rappelé</button>
              )}
            </div>
            <div className={header ? "home-trust" : undefined}>
              <a className="v52-rating" href="#avis">
                <span>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} size={15} fill="currentColor" aria-hidden />
                  ))}
                </span>
                <b>{noteGoogle}/5</b>
                <span className="v533-rating-source">{libelleAvisGoogle} · {month}</span>
              </a>
              {header && <a className="home-approval" href={withCampaign("/a-propos#agrements", address.search)}>
                <BadgeCheck size={21} aria-hidden />
                <strong>Centre agréé</strong>
                <span>Voir les agréments</span>
              </a>}
            </div>
          </div>
        </section>
        )}
        {header ? (
          <>
            <section className="welcome-paths" id="choisir" aria-label="Mon projet de formation">
              {goals.map(([kind, label, title, action, price], index) => (
                <button key={kind} aria-label={label + " " + title}
                  aria-haspopup={kind === "renew" ? "dialog" : undefined}
                  onClick={() => kind === "renew" ? choose("renew") : showAll(kind)}>
                  <GoalArt className="path-art" index={index} />
                  <strong className="path-kind">{title}</strong>
                  <span className="path-purpose">{action}</span>
                  <span className="path-price">
                    {kind === "renew" && "Dès "}<strong>{price} €</strong>
                    {(kind === "initial" || kind === "bridge") && " en salle"}
                  </span>
                  <ArrowRight className="path-arrow" aria-hidden />
                </button>
              ))}
            </section>
            <div className="welcome-assist">
              {!objective && <button type="button" onClick={() => go("planning")}><CalendarDays size={17} aria-hidden /> Voir les sessions</button>}
              <a href={withCampaign("/formations", address.search)}>Comparer les formules <ArrowRight size={17} aria-hidden /></a>
              {!objective && <button onClick={() => open({ page: "guide" })} aria-haspopup="dialog">
                Trouver ma formation <ChevronRight size={17} aria-hidden /></button>}
            </div>
          </>
        ) : (
          <section className="v6-agenda v52-wrap" aria-label="Dates par formation">
            <div className="v6-dates">
              {families.map(([kind, name]) => (
                <button key={kind} onClick={() => kind === "renew" ? choose("renew") : showAll(kind)}
                  aria-haspopup={kind === "renew" ? "dialog" : undefined} aria-label={"Voir les dates · " + name}>
                  <span><strong>{name}</strong>{" "}<small>{familyLabel(kind, data.rows, data.status)}</small></span>
                  <ChevronRight size={18} aria-hidden />
                </button>
              ))}
            </div>
            {!mobile && (
              <button className="v52-link" onClick={() => open({ page: "guide" })}>Trouver ma formation</button>
            )}
          </section>
        )}
        <div id="sessions" />
        <Calendar
          {...data}
          compact={!!header}
          overviewFilter={overview}
          onOverviewFilter={filterOverview}
          overview={!project}
          onOverview={() => showAll()}
          onCallback={(p, row, registered) => select(p, row, registered, "callback")}
          project={calendarProject}
          selectedId={currentSelection?.row.id}
          onFilter={(p) => {
            selectProject(p);
            linkSection("planning", p);
          }}
          onSelect={select}
          onAlert={(p, month) => ask({ type: "alert", project: p, month })}
        />
        <section className="v52-school v52-wrap" id="ecole" aria-labelledby="titre-ecole">
          <ClassFilm name="cours-montrouge" />
          <div className="v52-stack">
            <h2 id="titre-ecole">En cours à Montrouge</h2>
            <div className="v6-director">
              <strong>Karim Kati</strong>
              <span>Ancien artisan taxi · Directeur et référent pédagogique</span>
              <p>Karim vous aide à préparer votre dossier d’examen. En cours, les formateurs s’appuient sur des situations vécues au volant.</p>
            </div>
            <details className="home-lessons">
              <summary>Exemples de questions en cours</summary>
              <dl className="v532-subjects">
                <div><dt>Réglementation et sécurité</dt><dd>Quels documents présenter lors d’un contrôle ?</dd></div>
                <div><dt>Français et anglais</dt><dd>Comment confirmer une adresse avec un passager&#8239;?</dd></div>
                <div><dt>Gestion</dt><dd>Que vous reste-t-il sur une course après les frais ?</dd></div>
                <div><dt>Spécialité Taxi</dt><dd>Quel itinéraire proposer à votre client et pourquoi ?</dd></div>
              </dl>
            </details>
            <div className="v531-school-actions">
              <button className="v52-primary" onClick={rdv}>Planifier ma visite</button>
              <button className="v52-link" onClick={callback}>Demander un rappel</button>
            </div>
          </div>
        </section>
        {/* En production, les services sont déjà dans le menu commun de l’école. */}
        {header ? <nav id="services" aria-label="Explorer les formations" className="v52-wrap home-links">
            <a href={withCampaign("/formations#tarifs", address.search)}>Comparer les tarifs</a>
            <a href={withCampaign("/formations/formule-soiree", address.search)}>Cours du soir</a>
            <a href={withCampaign("/preparation-examen-en-ligne", address.search)}>Formation en ligne</a>
            <a href={withCampaign("/calendrier-examens", address.search)}>Calendrier des examens</a>
          </nav> : <nav id="services" aria-label="Accès rapides" className={mobile ? "v52-wrap v6-services" : "v52-wrap v52-quick"}>
          {mobile ? (
            <details open={(window.location.hash.slice(1) || entry.target) === "services"}>
              <summary>Formations et services <ChevronDown size={20} aria-hidden /></summary>
              <div className="v52-options">
                {shortcuts}
                <button onClick={() => open({ page: "guide" })}>Me guider en 3 questions</button>
              </div>
            </details>
          ) : shortcuts}
        </nav>}
        <div id="formations" />
        {!isRenew && <Offers
          {...view}
          rows={data.status === "ready" ? data.rows : []}
          selectedId={currentSelection?.row.id}
          sector={sameOffer(project, view) ? project?.sector : undefined}
          active={sameOffer(project, view) ? project?.format : undefined}
          onBrowse={compareView}
          onCompare={compare}
          onPick={pick}
          onGuarantee={guarantee}
        />}
        {!isRenew && <Commitments onGuarantee={guarantee} />}
        <section className="v532-stories" id="avis" aria-labelledby="titre-avis">
          <div className="v52-wrap">
            <div className="v532-stories-head">
              <h2 id="titre-avis">Les mots de nos élèves</h2>
              <div className="v53-reviews">
                <p>
                  <Star size={16} fill="currentColor" aria-hidden />
                  <strong>{noteGoogle}/5</strong> sur {libelleAvisGoogle}
                </p>
                <small>Note relevée en {month}</small>
                <a className="v52-link" href={urlAvisGoogle} target="_blank" rel="noopener noreferrer">
                  Lire les avis sur Google
                </a>
              </div>
            </div>
            <div className="v532-stories-grid" id="home-reviews" data-expanded={allReviews}>
              {reviews.map(review => (
                <figure key={review.author}>
                  <blockquote cite={reviewPage + "#:~:text=" + review.fragment}>
                    «&nbsp;{review.body}&nbsp;»
                  </blockquote>
                  <figcaption>
                    <a href={reviewPage + "#:~:text=" + review.fragment} target="_blank" rel="noopener noreferrer"
                      aria-label={"Lire l’avis original de " + review.author}>
                      <strong>{review.author}</strong><span aria-hidden> ↗</span>
                    </a>
                    <span>{review.path} · <time dateTime={review.date}>{reviewDate.format(new Date(review.date))}</time></span>
                  </figcaption>
                </figure>
              ))}
            </div>
            {header && (
              <button className="v52-link home-more-reviews" aria-controls="home-reviews"
                aria-expanded={allReviews} onClick={() => setAllReviews(!allReviews)}>
                {allReviews ? "Réduire les avis" : "Voir les autres témoignages"}
              </button>
            )}
            <p className="v532-source">Extraits d’avis Google repris par Centre.contact sous le nom Drop Academy Montrouge.</p>
            <div className="v532-results">
              <a className="v52-link" href={withCampaign("/nos-chiffres", address.search)}>Résultats de l’école</a>
              <a className="v52-link" href={withCampaign("/resultats", address.search)}>Espace élève · Mes résultats et ma conduite</a>
            </div>
          </div>
        </section>
        <Campus
          collapsible={!!header && address.hash !== "#campus"}
          job={view.job}
          onOffer={(j) => choose("online", j)}
          onQuote={(j) => choose("quote", j)}
          onGuarantee={() => isRenew ? guarantee() : go("engagements")}
          onRevision={() => ask({ type: "revision" })}
        />
        <section className="v52-faq v52-wrap" id="faq">
          <h2>Avant de vous inscrire</h2>
          <details>
            <summary>Quel est le prix total en ligne ?</summary>
            <p>
              La première carte à {campus.prixFormationEnLigne} € et la passerelle à{" "}
              {campus.prixPasserelleEnLigne} € comprennent les frais du premier passage. La conduite et le
              véhicule font l’objet d’un devis séparé pour le premier passage pratique.
            </p>
            <button className="v52-link" onClick={() => choose("comparison")}>
              Comparer les budgets
            </button>
          </details>
          <details>
            <summary>Que couvre le deuxième passage ?</summary>
            <p>
              En salle et en ligne, toutes nos formations avec examen incluent le retour en cours après un
              échec en théorie ou le véhicule pour votre deuxième passage après un échec en pratique. Les
              nouveaux frais CMA restent à votre charge.
            </p>
            <button className="v52-link" onClick={guarantee}>
              Préparer mon deuxième passage
            </button>
          </details>
          <details>
            <summary>Ma place à l’examen est-elle réservée ?</summary>
            <p>
              Non. La CMA doit valider vos pièces et votre paiement avant la clôture. Seule votre convocation
              indique le jour de votre épreuve.
            </p>
            <button className="v52-link" onClick={() => go("planning")}>
              Consulter les dates
            </button>
          </details>
          <details>
            <summary>Passerelle ou mobilité Taxi ?</summary>
            <p>
              La passerelle prépare à un autre métier, sous réserve d’admissibilité. La mobilité permet
              d’exercer le métier de taxi dans un autre département.
            </p>
            <button className="v52-link" onClick={() => open({ page: "guide" })}>
              Me guider
            </button>
          </details>
          <details>
            <summary>Comment renouveler ma carte ?</summary>
            <p>
              Choisissez votre métier pour voir les prochaines formations continues de{" "}
              {prices.dureeContinueHeures} h.
            </p>
            <button className="v52-link" onClick={() => choose("renew")}>
              Choisir mon métier
            </button>
          </details>
          <details>
            <summary>Comment payer la formation ?</summary>
            <p>
              Financement personnel, hors CPF. Paiement en quatre fois avec Alma sous réserve d’éligibilité.
              L’école peut vous aider à établir votre budget.
            </p>
          </details>
        </section>
      </main>
      <ContactBlock className="v52-footer">
        <div className="v52-wrap">
          <div>
            <h2>Une question sur votre formation ?</h2>
            {project && (
              <p>
                {label[project.kind]} {jobs[job]} {project.sector}{" "}
                {currentSelection && " · " + formatSessionPeriod(currentSelection.row.start_date, currentSelection.row.end_date)}
              </p>
            )}
          </div>
          <button className="v52-primary" onClick={callback}>
            Être rappelé
          </button>
          {!onSection ? (
            <nav aria-label="Liens utiles">
              {menu}
              <a href={withCampaign("/formations#tarifs", address.search)}>Tous les tarifs</a>
            </nav>
          ) : (
            <a href={withCampaign("/formations#tarifs", address.search)}>Tous les tarifs</a>
          )}
          <PreviewNotice />
        </div>
      </ContactBlock>
      {!panel && (
        <nav aria-label="Contact rapide" className="v52-mobile">
          <MobileHelp grouped={!!header}>
            <ContactLink channel="call" onPreview={call} />
            <ContactLink channel="whatsapp" project={project ?? hint} selected={currentSelection}
              onPreview={() => ask({ type: "whatsapp", project: project ?? hint })} />
            <button className="v63-callback" onClick={callback} aria-label="Être rappelé par l’école">
              <Phone aria-hidden />
              Être rappelé
            </button>
          </MobileHelp>
          {header && !datesVisible && <button className="home-dates" onClick={() => go("planning")}><CalendarDays size={18} aria-hidden />Sessions et tarifs</button>}
        </nav>
      )}
      <Dialog.Root
        open={!!panel}
        onOpenChange={(v) => {
          if (!v) close();
        }}
      >
        {panel && (
          <Dialog.Portal>
            <Dialog.Overlay className="v52-overlay" />
            <Dialog.Content
              className="v52-dialog"
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                const trigger = returnTo.current;
                const target = trigger?.closest(".mobile-help")
                  ? document.querySelector<HTMLElement>(".v52-mobile .mobile-help summary")
                  : trigger;
                target?.focus({ preventScroll: true });
              }}
            >
              <header>
                <Dialog.Description>
                  {leadMode() === "simulate"
                    ? "Aperçu privé · Sans envoi"
                    : leadMode() === "test"
                      ? "Essai · Coordonnées fictives uniquement"
                      : "École T3P · Montrouge"}
                </Dialog.Description>
                <Dialog.Close aria-label="Fermer la fenêtre">
                  <X />
                </Dialog.Close>
              </header>
              <div className="v52-scroll" key={panel.page}>
                <Dialog.Title ref={dialogTitle} tabIndex={-1}>
                  {heading(panel)}
                </Dialog.Title>
                {panel.page === "tour" && (
                  <div className="v52-tour-content">
                    <video
                      controls
                      playsInline
                      autoPlay
                      muted
                      width={1080}
                      height={864}
                      aria-label="Visite en photos de l’école à Montrouge, 20 secondes, sans son"
                      aria-describedby="tour-description"
                      src="/videos/montrouge.mp4"
                    />
                    <p id="tour-description">
                      L’accueil, les salles et deux moments de cours au 3 rue Corneille, 92120 Montrouge.
                    </p>
                    <a className="v52-link" href="/videos/montrouge.mp4" target="_blank" rel="noopener noreferrer">
                      Ouvrir la vidéo dans un nouvel onglet
                    </a>
                  </div>
                )}
                {panel.page === "choices" && (
                  <Choices
                    topic={panel.topic}
                    current={project}
                    preferred={panel.job}
                    pick={pick}
                    browse={browse}
                    compare={compare}
                    request={ask}
                    close={close}
                  />
                )}
                {panel.page === "budget" && (
                  <Budget
                    project={panel.project}
                    rows={data.status === "ready" ? data.rows : []}
                    selectedId={currentSelection?.row.id}
                    onPick={pick}
                    onQuote={(p) => ask({ type: "quote", project: p })}
                  />
                )}
                {panel.page === "guide" && (
                  <Guide
                    {...data}
                    project={project}
                    selectedId={currentSelection?.row.id}
                    onSelect={select}
                    onPick={pick}
                    onRequest={ask}
                  />
                )}
                {panel.page === "register" && (
                  <div className="v52-stack">
                    <p>
                      Pour cet écrit, les inscriptions sont closes. La CMA a-t-elle déjà validé votre dossier
                      et votre paiement ?
                    </p>
                    <button className="v52-primary" onClick={() => reserve(panel.selection, panel.action)}>
                      Oui, mon dossier est validé
                    </button>
                    <button
                      className="v52-link"
                      onClick={() => open({ page: "slots", selection: panel.selection, action: panel.action, editing: false })}
                    >
                      Non, voir les autres dates
                    </button>
                  </div>
                )}
                {panel.page === "slots" && (
                  <SessionChoices
                    panel={panel}
                    data={data}
                    onChoice={(selection) => reserve(selection, panel.action)}
                    onPlanning={(p) => {
                      selectProject(p);
                      go("planning", false, p);
                    }}
                  />
                )}
                {panel.page === "request" && (
                  <InquiryForm
                    request={panel.request}
                    draftRef={draft}
                    onDone={close}
                    onChangeChoice={changeChoice}
                    onRefresh={data.onRetry}
                  />
                )}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </div>
    </>
  );
}
