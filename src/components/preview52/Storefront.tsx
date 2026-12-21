import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeftRight,
  CalendarDays,
  CarFront,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  KeyRound,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Route,
  Star,
  X,
} from "lucide-react";
import prices from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";
import { avisGoogle, noteGoogle, libelleAvisGoogle, urlAvisGoogle } from "@/lib/avis";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import lesson from "@/assets/center/formation-whiteboard.jpg";
import reception from "@/assets/center/accueil-reception.jpg";
import room from "@/assets/center/salle-formation-equipee.jpg";
import promotion from "@/assets/center/groupe-promotion-1.jpg";
import { jobs, type Project, type Job, type Inquiry, type Selection } from "./types";
import { previewEntry } from "./entry";
import { compatible, needsExam, recommend, sessionProject } from "./schedule";
import Calendar from "./Calendar";
import { Offers, Commitments, Budget } from "./Offers";
import Campus from "./Campus";
import Guide from "./Guide";
import Choices, { type Topic } from "./Choices";
import InquiryForm, { inquiryTitles, leadMode, trackInquiryOpen, type InquiryDraft } from "./InquiryForm";
import "./Storefront.css";

function Motorcycle({ size = 24 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="5" cy="16" r="3.5" />
      <circle cx="19" cy="16" r="3.5" />
      <path d="M19 16 15 5h-3m4 3h3v2h-2.3M2 9h6l2-1h6m-1 2-4 6H5l4-6" />
    </svg>
  );
}

type View = { kind: "initial" | "bridge"; job: Job };
type Panel =
  | { page: "guide" | "menu" }
  | { page: "choices"; topic: Topic; job: Job }
  | { page: "budget"; project: Project }
  | { page: "register"; selection: Selection }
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

function useSchedule() {
  const [rows, setRows] = useState<PublicSession[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    setStatus("loading");
    fetchPublicSessions()
      .then((result) => {
        if (current) {
          setRows(result);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (current) {
          setRows([]);
          setStatus("error");
        }
      });
    return () => {
      current = false;
    };
  }, [revision]);
  return { rows, status, onRetry: () => setRevision((i) => i + 1) };
}

function heading(panel: Panel) {
  switch (panel.page) {
    case "guide":
      return "Trouver ma formation";
    case "menu":
      return "Menu";
    case "choices":
      return topics[panel.topic];
    case "budget":
      return "Comparer les budgets";
    case "register":
      return "Votre dossier d’examen";
    case "request":
      return inquiryTitles[panel.request.type];
  }
}

function sameOffer(a: Project | undefined, b: Project) {
  return a && a.job === b.job && a.kind === b.kind;
}

export default function Storefront({ onSection }: { onSection?: (id: string) => void } = {}) {
  const ContactBlock = onSection ? "section" : "footer";
  const demo = leadMode() !== "live";
  const entry = previewEntry(window.location) ?? {};
  const data = useSchedule();
  const [project, setProject] = useState<Project | undefined>(entry.project);
  const [view, setView] = useState<View>({
    job: entry.project?.job ?? "vtc",
    kind: entry.project?.kind === "bridge" ? "bridge" : "initial",
  });
  const [selected, setSelected] = useState<Selection>();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [slide, setSlide] = useState(0);
  const draft = useRef<InquiryDraft | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const dialogTitle = useRef<HTMLHeadingElement>(null);
  const calendarProject = project ?? view;
  const job = calendarProject.job;
  const isRenew = entry.project?.kind === "renew";
  const landing = entry.project;
  const next =
    landing && data.status === "ready" && landing.format !== "online"
      ? recommend(data.rows, landing, selected?.row.id)
      : undefined;
  const month = new Date(avisGoogle.releveLe + "T12:00Z").toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  useEffect(() => {
    const target = window.location.hash.slice(1) || entry.target;
    if (target === "visite") {
      setPanel({ page: "request", request: { type: "visit" } });
    } else if (target) document.getElementById(target)?.scrollIntoView?.({ behavior: "instant" });
  }, [entry.target]);
  useEffect(() => {
    if (panel) dialogTitle.current?.focus();
  }, [panel]);

  function open(p: Panel) {
    if (!panel && document.activeElement instanceof HTMLElement) returnTo.current = document.activeElement;
    setPanel(p);
  }
  function close() {
    draft.current = null;
    setPanel(null);
  }
  function go(id: string, keepDraft = false) {
    if (!keepDraft) draft.current = null;
    setPanel(null);
    returnTo.current = null;
    if (window.location.hash !== "#" + id) {
      if (onSection) onSection(id);
      else window.history.pushState(window.history.state, "", "#" + id);
    }
    requestAnimationFrame(() => {
      const section = document.getElementById(id);
      if (section) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
        section.scrollIntoView?.({ block: "start" });
      }
    });
  }
  function choose(topic: Topic, preferred: Job = view.job) {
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
    setView({ job, kind });
    // Preserve a separate renewal/mobility project while comparing initial offers.
    if (project && needsExam(project) && !sameOffer(project, { job, kind })) {
      selectProject({ job, kind });
    }
  }
  function browse(p: Project) {
    selectProject(p);
    go("formules", sameOffer(project, p));
  }
  function selectProject(p: Project) {
    if (!sameOffer(project, p) || project?.format !== p.format || project?.sector !== p.sector)
      draft.current = null;
    setProject(p);
    setSelected((prev) => (prev && compatible(prev.row, p) ? prev : undefined));
    if (needsExam(p)) setView({ job: p.job, kind: p.kind === "bridge" ? "bridge" : "initial" });
  }
  function pick(p: Project) {
    selectProject(p);
    if (p.kind === "rental") ask({ type: "rental", project: p });
    else if (p.format === "online") ask({ type: "online", project: p });
    else go("planning", true);
  }
  function select(p: Project, row: PublicSession, registered: boolean) {
    const selection = { project: p, row, registered };
    if (registered) open({ page: "register", selection });
    else reserve(selection);
  }
  function reserve(selection: Selection) {
    selectProject(selection.project);
    setSelected(selection);
    ask({ type: "place", selection });
  }
  function callback() {
    ask({ type: "callback", project, selection: selected });
  }
  function guarantee() {
    choose("retry", view.job);
  }
  function changeChoice() {
    const req = panel?.page === "request" ? panel.request : undefined;
    const p =
      req && ("project" in req ? req.project : "selection" in req ? req.selection?.project : undefined);
    if (p) selectProject(p);
    go(p?.format === "online" ? "formules" : "planning", true);
  }
  function startLanding() {
    if (!landing) return go("planning");
    if (landing.format === "online") return go("campus");
    if (next) return select(sessionProject(next) ?? landing, next, false);
    pick(landing);
  }
  const services = [
    { title: "Renouveler ma carte", icon: CreditCard, action: () => choose("renew", job) },
    { title: "Passerelle", icon: ArrowLeftRight, action: () => choose("bridge", job) },
    { title: "Mobilité Taxi", icon: Route, action: () => choose("mobility", "taxi") },
    { title: "Louer un véhicule", icon: KeyRound, action: () => choose("rental", job) },
  ];
  const quick = [
    { title: "Devenir VTC", icon: CarFront, action: () => browse({ job: "vtc", kind: "initial" }) },
    { title: "Devenir taxi", icon: CarFront, action: () => browse({ job: "taxi", kind: "initial" }) },
    { title: "Devenir taxi moto", icon: Motorcycle, action: () => browse({ job: "vmdtr", kind: "initial" }) },
    ...services,
  ];
  const menu = Object.entries(sections).map(([id, title]) => (
    <button key={id} onClick={() => go(id)}>
      {title}
    </button>
  ));
  const changeSlide = (by: number) => setSlide((i) => (i + by + slides.length) % slides.length);
  const call = () => ask({ type: "call" });
  const rdv = () => ask({ type: "visit" });

  return (
    <div className="v52-site" id="accueil">
      {demo && (
        <Helmet>
          <title>École T3P · Aperçu V5.3.1 · Montrouge</title>
          <meta name="robots" content="noindex,nofollow" />
        </Helmet>
      )}
      <a className="v52-skip" href="#contenu">
        Aller au contenu
      </a>
      <header className="v52-header">
        <div className="v52-wrap">
          <button onClick={() => go("accueil")} aria-label="Accueil">
            <img width="187" height="56" src="/images/ecole-t3p-logo-white.svg" alt="École T3P" />
          </button>
          <nav aria-label="Navigation principale">{menu}</nav>
          <button onClick={call} aria-label="Appeler l’école">
            <Phone size={20} />
            <span>01 88 75 05 55</span>
          </button>
          <button className="v52-primary" onClick={rdv}>
            Prendre RDV
          </button>
          <button
            className="v52-nav-toggle"
            aria-label="Ouvrir le menu"
            onClick={() => open({ page: "menu" })}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main id="contenu">
        <section className="v52-hero" aria-labelledby="titre-formation">
          <img
            key={slide}
            className="v52-photo"
            src={slides[slide].url}
            alt={slides[slide].alt}
            fetchPriority={slide === 0 ? "high" : "auto"}
            width="1600"
            height="1200"
          />
          <div className="v52-wrap">
            <div className="v52-slides">
              <button aria-label="Photo précédente" onClick={() => changeSlide(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label="Photo suivante" onClick={() => changeSlide(1)}>
                <ChevronRight />
              </button>
            </div>
            <div className="v52-eyebrow">
              <MapPin size={16} /> Montrouge (92) <span>•</span> Centre agréé
            </div>
            <h1 id="titre-formation">
              {isRenew
                ? "Renouvelez votre carte"
                : landing?.kind === "bridge"
                  ? "Changez de métier"
                  : landing?.kind === "rental"
                    ? "Louez votre véhicule"
                    : "Devenez chauffeur"}
              <span>
                {landing && landing.kind !== "rental"
                  ? jobs[landing.job]
                  : landing
                    ? "pour l’examen"
                    : "Taxi, VTC ou moto-taxi"}
              </span>
            </h1>
            {isRenew && landing ? (
              <p>
                <b>{jobRates[landing.job]} €</b> · {prices.dureeContinueHeures} h à Montrouge · Deux jours en
                salle
              </p>
            ) : landing?.kind === "rental" ? (
              <p>Véhicule pour candidat libre sur présentation de votre convocation.</p>
            ) : (
              <>
                <p>
                  <b>{landing?.kind === "bridge" ? prices.passerelle : prices.initiale} € en salle</b> ·{" "}
                  {landing?.kind === "bridge"
                    ? "Préparation aux épreuves spécifiques"
                    : "5 jours ou 10 soirées, pratique incluse"}
                </p>
                <p>
                  <b>
                    {landing?.kind === "bridge" ? campus.prixPasserelleEnLigne : campus.prixFormationEnLigne}{" "}
                    € en ligne
                  </b>{" "}
                  · Conduite et véhicule sur devis
                </p>
                <p className="v52-hero-note">
                  Premier examen inclus · <a href="#engagements">Aide au 2ᵉ passage</a>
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
              <button onClick={() => open({ page: "guide" })}>Trouver ma formation</button>
            </div>
            <a className="v52-rating" href="#avis">
              <span>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} size={15} fill="currentColor" aria-hidden />
                ))}
              </span>
              <b>{noteGoogle}/5</b> {libelleAvisGoogle} · {month}
            </a>
          </div>
        </section>
        <nav id="services" aria-label="Accès rapides" className="v52-wrap v52-quick">
          {quick.map(({ title, action, icon: Icon }) => (
            <button key={title} onClick={action}>
              <Icon size={28} />
              {title}
            </button>
          ))}
        </nav>
        <div id="formations" />
        <Offers
          {...view}
          active={sameOffer(project, view) ? project?.format : undefined}
          onBrowse={compareView}
          onCompare={compare}
          onPick={pick}
          onGuarantee={guarantee}
        />
        <div id="sessions" />
        <Calendar
          {...data}
          project={calendarProject}
          selectedId={selected?.row.id}
          onFilter={selectProject}
          onSelect={select}
          onAlert={(p, month) => ask({ type: "alert", project: p, month })}
        />
        <Commitments onGuarantee={guarantee} />
        <section className="v52-school v52-wrap" id="ecole" aria-labelledby="titre-ecole">
          <figure>
            <img
              width={1600}
              height={1200}
              src={promotion}
              alt="Élèves et formateurs réunis devant le centre de Montrouge"
              loading="lazy"
            />
            <figcaption>Une promotion à Montrouge, à l’époque de Drop Academy</figcaption>
          </figure>
          <div className="v52-stack" id="avis">
            <p className="v52-eyebrow">L’école à Montrouge</p>
            <h2 id="titre-ecole">Rencontrez nos formateurs</h2>
            <p>
              Venez visiter les salles et poser vos questions sur l’examen au{" "}
              <strong>3 rue Corneille, 92120 Montrouge</strong>.
            </p>
            <div className="v53-reviews">
              <p>
                <Star size={19} fill="currentColor" aria-hidden />
                <strong>{noteGoogle}/5</strong> sur {libelleAvisGoogle}
              </p>
              <small>Note relevée en {month}</small>
              <div>
                <a className="v52-link" href={urlAvisGoogle} target="_blank" rel="noopener noreferrer">
                  Lire les avis sur Google
                </a>
                <a className="v52-link" href="/nos-chiffres">
                  Résultats de l’école
                </a>
              </div>
            </div>
            <div className="v531-school-actions">
              <button className="v52-primary" onClick={rdv}>Planifier ma visite</button>
              <button className="v52-link" onClick={callback}>Demander un rappel</button>
            </div>
          </div>
        </section>
        <Campus
          job={view.job}
          onOffer={(j) => choose("online", j)}
          onQuote={(j) => choose("quote", j)}
          onGuarantee={() => go("engagements")}
          onRevision={() => ask({ type: "revision" })}
        />
        <section className="v52-faq v52-wrap" id="faq">
          <h2>Avant de vous inscrire</h2>
          <details>
            <summary>Comment connaître le prix complet en ligne ?</summary>
            <p>
              La première carte à {campus.prixFormationEnLigne} € et la passerelle à{" "}
              {campus.prixPasserelleEnLigne} € comprennent les frais du premier passage. La conduite et le
              véhicule sont sur devis pour cette première présentation.
            </p>
            <button className="v52-link" onClick={() => choose("comparison")}>
              Comparer les budgets
            </button>
          </details>
          <details>
            <summary>Que couvre le deuxième passage en cas d’échec ?</summary>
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
            <summary>Mon inscription au cours réserve-t-elle l’examen ?</summary>
            <p>
              Non. La CMA doit valider vos pièces et votre paiement avant la clôture. Seule votre convocation
              indique le jour de votre épreuve.
            </p>
            <button className="v52-link" onClick={() => go("planning")}>
              Consulter les dates
            </button>
          </details>
          <details>
            <summary>Passerelle ou mobilité Taxi, que choisir ?</summary>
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
            <button className="v52-link" onClick={() => choose("renew", job)}>
              Choisir mon métier
            </button>
          </details>
          <details>
            <summary>Quelles sont les possibilités de paiement ?</summary>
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
            <h2>Parlons de votre projet</h2>
            {project && (
              <p>
                {label[project.kind]} {jobs[job]} {project.sector}{" "}
                {selected && " · " + formatSessionPeriod(selected.row.start_date, selected.row.end_date)}
              </p>
            )}
          </div>
          <button className="v52-primary" onClick={callback}>
            Être rappelé
          </button>
          {!onSection ? (
            <nav aria-label="Liens utiles">
              {menu}
              <a href="/formations#tarifs">Tous les tarifs</a>
            </nav>
          ) : (
            <a href="/formations#tarifs">Tous les tarifs</a>
          )}
          {demo && (
            <p className="v53-preview">
              {leadMode() === "simulate"
                ? "Aperçu V5.3.1 · Les demandes sont simulées, sans envoi."
                : "Aperçu V5.3.1 · Enregistrement de demandes fictives uniquement."}
            </p>
          )}
        </div>
      </ContactBlock>
      {!panel && (
        <nav aria-label="Contact rapide" className="v52-mobile">
          <button onClick={call}>
            <Phone />
            Appeler
          </button>
          <button onClick={() => ask({ type: "whatsapp" })}>
            <MessageCircle />
            WhatsApp
          </button>
          <button className="v52-primary" onClick={rdv}>
            <CalendarDays />
            Prendre RDV
          </button>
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
                returnTo.current?.focus({ preventScroll: true });
              }}
            >
              <header>
                <Dialog.Description>
                  {leadMode() === "simulate"
                    ? "Aperçu V5.3.1 · Sans envoi"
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
                {panel.page === "menu" && (
                  <nav className="v52-stack">
                    {menu}
                    <button onClick={callback}>Être rappelé</button>
                    <a href="/formations#tarifs">Tous les tarifs</a>
                  </nav>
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
                    onPick={pick}
                    onQuote={(p) => ask({ type: "quote", project: p })}
                  />
                )}
                {panel.page === "guide" && (
                  <Guide
                    {...data}
                    project={project}
                    selectedId={selected?.row.id}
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
                    <button className="v52-primary" onClick={() => reserve(panel.selection)}>
                      Oui, mon dossier est validé
                    </button>
                    <button
                      className="v52-link"
                      onClick={() => {
                        const row = recommend(data.rows, panel.selection.project);
                        if (row) select(panel.selection.project, row, false);
                        else go("planning");
                      }}
                    >
                      Non, voir les autres dates
                    </button>
                  </div>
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
  );
}
