import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Index from "@/pages/Index";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import Storefront from "./Storefront";
import { planningProject, planningSearch } from "./entry";

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));
vi.mock("@/lib/publicSessions", async (original) => ({
  ...(await original<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

const evening: PublicSession = {
  id: "evening", start_date: "2027-02-08", end_date: "2027-02-19",
  start_time: "18:00", end_time: "21:30", web_mode: null,
  max_participants: 12, current_participants: 2, price_override: null,
  web_title: null, web_schedule: null, location: "Montrouge",
  formations: { title: "Formation VTC", category: "vtc", price: 990 },
};
const morning = { ...evening, id: "morning", start_date: "2027-02-15", start_time: "09:30", end_time: "16:30" };
const closed = { ...evening, id: "closed", start_date: "2027-01-11", end_date: "2027-01-22" };
const dialog = () => within(screen.getByRole("dialog"));
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const field = (name: string) => dialog().getByRole("textbox", { name });
const values = {
  Nom: "Essai", Prénom: "Camille", "Adresse e-mail": "test@example.com", Téléphone: "0639980012",
  "Adresse postale": "3 rue Test", "Code postal": "92120", Ville: "Montrouge",
  "Numéro de carte professionnelle": "075TEST1234",
};
function fill() {
  for (const [name, value] of Object.entries(values)) {
    const input = dialog().queryByRole("textbox", { name });
    if (input) fireEvent.change(input, { target: { value } });
  }
}
async function load(path = "/", rows: PublicSession[] = [morning, evening, closed]) {
  window.history.replaceState(null, "", path);
  vi.mocked(fetchPublicSessions).mockImplementation(async ({ id } = {}) => id ? rows.filter((s) => s.id === id) : rows);
  await act(async () => { render(<HelmetProvider><Storefront /></HelmetProvider>); });
}
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-21T11:00Z"));
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  insert.mockResolvedValue({ error: null });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  window.history.replaceState(null, "", "/");
});

it("change du soir à la journée sans perdre les coordonnées et vérifie uniquement le nouveau créneau", async () => {
  await load("/?objectif=premiere-carte&metier=vtc&rythme=soir#planning");
  click(/Demander une place · Soir · 8/);
  fill();
  click("Modifier");
  expect(screen.queryByRole("textbox")).toBeNull();
  click(/Journée · du 15 au 19 février/);
  expect(field("Nom")).toHaveValue("Essai");
  expect(field("Prénom")).toHaveValue("Camille");
  expect(field("Adresse postale")).toHaveValue("3 rue Test");
  expect(field("Adresse e-mail")).toHaveValue("test@example.com");
  expect(window.location.search).toBe("?objectif=premiere-carte&metier=vtc&rythme=journee");
  click("Demander une place");
  await screen.findByText("Demande enregistrée");
  expect(fetchPublicSessions).toHaveBeenLastCalledWith({ id: morning.id });
  expect(insert).toHaveBeenCalledOnce();
  expect(insert.mock.calls[0][0].session_id).toBe(morning.id);
});

it("oublie les coordonnées si le candidat quitte le sélecteur", async () => {
  await load();
  click(/Demander une place · Soir · 8/);
  fill();
  click("Modifier");
  click("Fermer la fenêtre");
  click(/Demander une place · Soir · 8/);
  for (const input of dialog().getAllByRole("textbox")) expect(input).toHaveValue("");
  expect(insert).not.toHaveBeenCalled();
});

it("un refus de dossier clos ouvre les choix admissibles, sans choisir ni saisir à la place du candidat", async () => {
  await load();
  fireEvent.click(screen.getByText("Janvier 2027"));
  click(/11 au 22 janvier · Soir/);
  click("Non, voir les autres dates");
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(dialog().getByRole("button", { name: /Soir · du 8 au 19 février/ })).toBeVisible();
  expect(dialog().queryByText(/11 au 22 janvier/)).toBeNull();
  click(/Journée · du 15 au 19 février/);
  expect(field("Nom")).toHaveValue("");
  expect(insert).not.toHaveBeenCalled();
});

it("un lien partagé conserve projet, métier, rythme et campagne à la réouverture", async () => {
  const taxiMoto = { ...evening, id: "moto", formations: { ...evening.formations, category: "vmdtr" } };
  await load("/?utm_source=exemple", [morning, taxiMoto]);
  click("Devenir moto-taxi");
  click("Voir les dates du soir · Première carte Moto-taxi");
  const path = window.location.href;
  expect(path).toContain("?utm_source=exemple&objectif=premiere-carte&metier=vmdtr&rythme=soir#planning");
  cleanup();
  await load(path, [morning, taxiMoto]);
  const agenda = within(screen.getByRole("region", { name: "Prochaines sessions" }));
  expect(agenda.getByRole("button", { name: "Moto-taxi" })).toHaveAttribute("aria-pressed", "true");
  expect(agenda.getByText("Première carte · Soir")).toBeVisible();
  expect(agenda.getByText(/Soir · 8 au 19 février/)).toBeVisible();
});

it("affiche le prix de renouvellement, le métier et la durée même sans session publiée", async () => {
  await load("/?objectif=renouvellement&metier=taxi#planning");
  const agenda = screen.getByRole("region", { name: "Prochaines sessions" });
  expect(agenda).toHaveTextContent("Renouvellement · Taxi");
  expect(agenda).toHaveTextContent("250 € · 14 h");
  expect(agenda).not.toHaveTextContent("990 €");
});

it.each(["75", "92"])("conserve le département %s dans la demande de dates de mobilité", async (sector) => {
  await load("/?objectif=mobilite&metier=taxi&departement=" + sector + "#planning", []);
  expect(within(screen.getByRole("region", { name: "Prochaines sessions" })).getByRole("link", { name: "Voir le programme" })).toHaveAttribute("href", "/formations/mobilite/" + sector + "#programme");
  expect(document.querySelector("#planning .calendar-project")).not.toHaveTextContent(/(35|14) h/);
  click(/Recevoir les dates · Mobilité Taxi/);
  fill();
  click("Recevoir les dates");
  await screen.findByText("Demande enregistrée");
  expect(insert.mock.calls[0][0].message).toContain("Secteur Taxi " + sector);
});

it("filtre la mobilité sur le département choisi et le conserve dans la préinscription", async () => {
  const destination = (number: string) => ({
    ...morning, id: "departement-" + number,
    formations: { title: "Mobilité Taxi " + number, category: "mobilite-taxi", price: 440 },
  });
  await load("/?objectif=mobilite&metier=taxi&departement=92#planning", [destination("75"), destination("92")]);
  click(/Demander une place · Mobilité 92/);
  fill();
  click("Demander une place");
  await screen.findByText("Demande enregistrée");
  expect(insert.mock.calls[0][0].session_id).toBe("departement-92");
  expect(insert.mock.calls[0][0].message).toContain("Secteur Taxi 92");
});

it("évite le choix implicite de Paris pour une demande de mobilité sans département", async () => {
  await load("/?objectif=mobilite&metier=taxi#planning", []);
  click(/Recevoir les dates · Mobilité Taxi/);
  fill();
  expect(screen.getByLabelText("Secteur Taxi")).toHaveValue("");
  click("Recevoir les dates");
  expect(screen.getByRole("alert")).toHaveTextContent("Choisissez le département");
  expect(insert).not.toHaveBeenCalled();
});

it("n'accepte que les combinaisons prévues par le planning", () => {
  const read = (search: string) => planningProject({ hash: "#planning", search });
  expect(read("?objectif=mobilite&metier=vtc")).toBeUndefined();
  expect(read("?objectif=premiere-carte&metier=vtc&rythme=soiree")).toEqual({ job: "vtc", kind: "initial", format: "night" });
  expect(read("?objectif=premiere-carte&metier=taxi&departement=92&departement=75")).toEqual({ job: "taxi", kind: "initial" });
  expect(read("?objectif=passerelle&metier=taxi&rythme=XX&departement=99")).toEqual({ job: "taxi", kind: "bridge" });
  expect(read("?objectif=mobilite&metier=taxi&rythme=soir&departement=75")).toEqual({ job: "taxi", kind: "mobility", sector: "75" });
  expect(planningSearch("?utm_id=A&rythme=soir&departement=75", { kind: "renew", job: "vtc" }))
    .toBe("?utm_id=A&objectif=renouvellement&metier=vtc");
});


it("rend le focus au bouton visible quand le rappel vient du menu mobile", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  await act(async () => { render(<BrowserRouter><HelmetProvider><Index /></HelmetProvider></BrowserRouter>); });
  const button = screen.getByRole("button", { name: "Ouvrir le menu" });
  fireEvent.click(button);
  const cta = within(document.getElementById("menu-mobile")!).getByRole("button", { name: "Être rappelé" });
  cta.focus();
  fireEvent.click(cta);
  expect(button).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(dialog().getByRole("button", { name: "Fermer la fenêtre" }));
  await waitFor(() => expect(button).toHaveFocus());
  expect(insert).not.toHaveBeenCalled();
});

it("synchronise le lien et le choix d’horaire avec la navigation réelle de l’accueil", async () => {
  window.history.replaceState(null, "", "/?utm_source=exemple");
  vi.mocked(fetchPublicSessions).mockResolvedValue([morning, evening]);
  await act(async () => {
    render(<BrowserRouter><HelmetProvider><Index /></HelmetProvider></BrowserRouter>);
  });
  click("Voir les dates du soir · Première carte VTC");
  expect(window.location.search).toContain("metier=vtc&rythme=soir");
  click(/Demander une place · Soir · 8/);
  fill();
  click("Modifier");
  click(/Journée · du 15 au 19 février/);
  expect(window.location.search).toBe("?utm_source=exemple&objectif=premiere-carte&metier=vtc&rythme=journee");
  expect(field("Nom")).toHaveValue("Essai");
  expect(insert).not.toHaveBeenCalled();
});

it("conserve le raccourci moto-taxi avant même le choix d’un horaire", async () => {
  await load("/?utm_source=exemple");
  click("Devenir moto-taxi");
  const path = window.location.href;
  expect(path).toContain("?utm_source=exemple&objectif=premiere-carte&metier=vmdtr#formules");
  cleanup();
  await load(path);
  expect(screen.getByRole("heading", { name: /première carte Moto-taxi/ })).toBeVisible();
  click("Demander un rappel");
  expect(screen.getByRole("dialog")).toHaveTextContent("Première carte Moto-taxi");
});

it("suit le métier comparé jusqu’au rappel pédagogique, sans coordonnées dans le lien", async () => {
  await load("/?utm_source=exemple");
  const jobs = within(screen.getByRole("group", { name: "Métier à comparer" }));
  fireEvent.click(jobs.getByRole("button", { name: "Taxi" }));
  const nav = within(screen.getByRole("navigation", { name: "Liens utiles" }));
  fireEvent.click(nav.getByRole("button", { name: "L’école" }));
  const path = window.location.href;
  expect(path).toContain("?utm_source=exemple&objectif=premiere-carte&metier=taxi#ecole");
  cleanup();
  await load(path);
  click("Demander un rappel");
  expect(screen.getByRole("dialog")).toHaveTextContent("Première carte Taxi");
  fill();
  fireEvent.click(dialog().getByRole("button", { name: "Être rappelé" }));
  await screen.findByText("Demande enregistrée");
  expect(insert.mock.calls[0][0]).toMatchObject({ formation_title: "TAXI", session_id: null });
  expect(window.location.href).toBe(path);
});

it("garde le tarif de session de la carte au comparatif, au devis et à la demande", async () => {
  await load("/", [morning, { ...evening, price_override: 950 }]);
  const cards = within(document.getElementById("formules")!).getAllByRole("article");
  expect(cards[0]).toHaveTextContent("4 × 247,50 € avec Alma");
  expect(cards[1]).toHaveTextContent("950 €");
  expect(cards[1]).not.toHaveTextContent(/990|Alma/);
  expect(cards[2]).not.toHaveTextContent("Alma");
  for (const card of cards) expect(card).toHaveTextContent("2ᵉ passage · Retour en cours ou véhicule, hors nouveaux frais CMA");
  click("Comparer les prix · Première carte VTC · Le soir");
  expect(screen.getByRole("dialog")).toHaveTextContent("354 € de pratique");
  expect(dialog().getByRole("button", { name: /Garder · Le soir · 950\s€/ })).toBeVisible();
  expect(dialog().getByRole("button", { name: /Choisir · En journée · 990\s€/ })).toBeVisible();
  fireEvent.click(dialog().getByText("J’ai déjà un devis"));
  fireEvent.change(dialog().getByLabelText(/Votre devis/), { target: { value: "354" } });
  expect(screen.getByRole("dialog")).toHaveTextContent("Même prix pour les deux formules.");
  click(/Garder · Le soir · 950\s€/);
  click(/Demander une place · Soir · 8/);
  expect(screen.getByRole("dialog")).toHaveTextContent("950 €");
  fill();
  click("Demander une place");
  await screen.findByText("Demande enregistrée");
  expect(insert.mock.calls[0][0].message).toMatch(/Prix affiché 950\s€/);
});

it("n’invente aucun échéancier pour un tarif à confirmer", async () => {
  await load("/", [{ ...evening, formations: { ...evening.formations, price: null } }]);
  const card = within(document.getElementById("formules")!).getAllByRole("article")[1];
  expect(card).toHaveTextContent("Tarif sur demande");
  expect(card).not.toHaveTextContent(/990|Alma/);
  click("Comparer les prix · Première carte VTC · Le soir");
  expect(screen.getByRole("dialog")).toHaveTextContent("Demandez le tarif");
  expect(dialog().queryByText("J’ai déjà un devis")).toBeNull();
});

describe("V6.3 · parcours et tarifs de la vitrine", () => {
  const renewal = (job: string, price: number): PublicSession => ({
    ...morning, id: "stage-" + job,
    start_date: "2027-01-21", end_date: "2027-01-22", end_time: "17:30",
    formations: { title: "Formation continue", category: "continue-" + job, price },
  });
  const calendar = () => within(screen.getByRole("region", { name: "Prochaines sessions" }));
  const hero = () => document.querySelector(".v52-hero")!;

  it.each([["taxi", "Taxi", 250], ["vtc", "VTC", 170], ["vmdtr", "Moto-taxi", 250]] as const)(
    "utilise le même métier et le même tarif dans le bandeau, la session et la demande %s",
    async (job, label, price) => {
      const rows = [evening, renewal(job, price)];
      await load("/", rows);
      click("Je renouvelle ma carte");
      fireEvent.click(dialog().getByRole("button", { name: label }));
      click("Voir les sessions · " + label);
      const path = window.location.href;
      for (const reload of [false, true]) {
        if (reload) { cleanup(); await load(path, rows); }
        expect(hero()).toHaveTextContent("Renouvelez votre carte");
        expect(hero().querySelector("h1 span")).toHaveTextContent(label);
        expect(hero()).toHaveTextContent(price + " €");
        expect(hero()).toHaveTextContent("14 h");
        expect(hero()).not.toHaveTextContent(/990|596|examen|conduite|Alma/i);
        expect(document.getElementById("formules")).toBeNull();
        expect(document.getElementById("planning")).toHaveTextContent(price + " €");
        fireEvent.click(calendar().getByRole("button", { name: /Demander une place · Stage/ }));
        expect(screen.getByRole("dialog")).toHaveTextContent("Renouvellement " + label);
        expect(screen.getByRole("dialog")).toHaveTextContent(price + " €");
        click("Fermer la fenêtre");
      }
    },
  );

  it("ferme la FC Taxi à minuit à Paris, y compris si le formulaire de l’accueil est ouvert", async () => {
    const path = "/?objectif=renouvellement&metier=taxi#planning";
    const row = renewal("taxi", 250);
    vi.setSystemTime(new Date("2027-01-20T22:59:59Z"));
    await load(path, [row]);
    fireEvent.click(calendar().getByRole("button", { name: /Demander une place · Stage/ }));
    fill();
    vi.setSystemTime(new Date("2027-01-20T23:00:00Z"));
    click("Demander une place");
    expect(await dialog().findByRole("alert")).toHaveTextContent("n’est plus disponible");
    expect(insert).not.toHaveBeenCalled();
    cleanup();
    await load(path, [row]);
    expect(calendar().queryByRole("button", { name: /Demander une place/ })).toBeNull();
    expect(calendar().getByRole("button", { name: /Recevoir les dates/ })).toBeVisible();
  });

  it("rouvre le choix sans confirmer si la base refuse la session à la dernière étape", async () => {
    await load("/?objectif=renouvellement&metier=taxi#planning", [renewal("taxi", 250)]);
    fireEvent.click(calendar().getByRole("button", { name: /Demander une place · Stage/ }));
    fill();
    insert.mockResolvedValueOnce({ error: { code: "23514" } });
    click("Demander une place");
    expect(await dialog().findByRole("alert")).toHaveTextContent("n’est plus disponible");
    expect(dialog().getByRole("button", { name: "Revoir les dates" })).toBeVisible();
    expect(screen.queryByText("Demande enregistrée")).toBeNull();
    expect(insert).toHaveBeenCalledOnce();
  });

  it("renvoie les stages au tarif spécial vers l’école puis revient à la formation initiale", async () => {
    await load("/?objectif=renouvellement&metier=taxi#planning", [{ ...renewal("taxi", 250), price_override: 215 }]);
    expect(hero()).not.toHaveTextContent("215 €");
    expect(hero()).toHaveTextContent("250 €");
    expect(calendar().getByRole("link", { name: "Contacter l’école" })).toHaveAttribute("href", "/contact#joindre");
    expect(calendar().queryByRole("button", { name: /Demander une place/ })).toBeNull();
    fireEvent.click(calendar().getByRole("button", { name: "Toutes les formations" }));
    expect(window.location.search).toBe("");
    expect(hero()).toHaveTextContent("990 € en salle");
    expect(document.getElementById("formules")).toBeVisible();
  });

  it("conserve un métier seul, la famille puis le rythme en vue générale après rechargement", async () => {
    await load("/?utm_source=exemple#planning");
    const reload = async () => {
      const path = window.location.href;
      cleanup();
      await load(path);
      expect(window.location.search).toContain("utm_source=exemple");
    };
    fireEvent.click(calendar().getByRole("button", { name: "Taxi" }));
    await reload();
    expect(calendar().getByRole("button", { name: "Taxi" })).toHaveAttribute("aria-pressed", "true");
    expect(calendar().getByRole("button", { name: "Tous" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(calendar().getByText("Modifier"));
    fireEvent.click(calendar().getByRole("button", { name: "Soir" }));
    await reload();
    expect(calendar().getByText("Formation initiale · Soir")).toBeVisible();
    expect(calendar().getByRole("button", { name: "Taxi" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(calendar().getByRole("button", { name: "Toutes les formations" }));
    expect(window.location.search).toBe("?utm_source=exemple");
    click("Voir les dates · Mobilité Taxi");
    await reload();
    expect(calendar().getByRole("group", { name: "Département de mobilité" })).toBeVisible();
    expect(hero()).toHaveTextContent("440 €");
  });

  it("conserve le menu commun et une seule rangée de raccourcis sur la page publique", async () => {
    window.history.replaceState(null, "", "/");
    vi.mocked(fetchPublicSessions).mockResolvedValue([renewal("taxi", 250)]);
    await act(async () => { render(<BrowserRouter><HelmetProvider><Index /></HelmetProvider></BrowserRouter>); });
    expect(screen.queryByRole("navigation", { name: "Accès rapides" })).toBeNull();
    expect(document.body).not.toHaveTextContent(/2014|Qualiopi|1\s?190\s?€/i);
    expect(screen.getByRole("button", { name: "Trouver ma formation" })).toBeVisible();
    click("Voir les sessions");
    fireEvent.click(calendar().getByRole("button", { name: "Taxi" }));
    expect(window.location.search).toBe("?metier=taxi");
    click("Je renouvelle ma carte Formation continue");
    click("Voir les sessions · Taxi");
    expect(hero()).toHaveTextContent("250 €");
    expect(window.location.search).toBe("?objectif=renouvellement&metier=taxi");
    expect(insert).not.toHaveBeenCalled();
  });
});

describe("Accueil public · accès par projet", () => {
  async function home() {
    window.history.replaceState(null, "", "/?utm_source=exemple");
    vi.mocked(fetchPublicSessions).mockResolvedValue([morning, evening]);
    await act(async () => { render(<BrowserRouter><HelmetProvider><Index /></HelmetProvider></BrowserRouter>); });
    return within(screen.getByRole("region", { name: "Mon projet de formation" }));
  }

  it("relie le cours à l’équipe et la promotion aux photos sans confondre le groupe et les auteurs des avis", async () => {
    await home();
    const school = within(screen.getByRole("region", { name: "En cours à Montrouge" }));
    expect(school.getByRole("link", { name: /Découvrir l’équipe/ }))
      .toHaveAttribute("href", "/a-propos?utm_source=exemple#equipe");
    const gallery = screen.getByRole("link", { name: /Nos promotions à Montrouge/ });
    expect(gallery).toHaveAttribute("href", "/a-propos?utm_source=exemple#photos");
    const group = within(gallery).getByRole("img", { name: /Une promotion réunie/ });
    expect(group).toHaveAttribute("loading", "lazy");
    expect(group.closest("figure")).toBeNull();
    expect(screen.getAllByRole("link", { name: /Lire l’avis original/ })).toHaveLength(3);
  });

  it("affiche les preuves de l’école et garde la demande de rappel dans l’aide mobile", async () => {
    await home();
    const hero = within(document.querySelector<HTMLElement>(".school-home .v52-hero")!);
    expect(hero.getByRole("link", { name: /Voir les agréments/ }))
      .toHaveAttribute("href", "/a-propos?utm_source=exemple#agrements");
    expect(hero.getByRole("link", { name: /avis Google/ })).toHaveAttribute("href", "#avis");
    const dock = within(screen.getByRole("navigation", { name: "Contact rapide" }));
    const help = dock.getByText("Besoin d’aide ?");
    const panel = help.closest("details")!;
    expect(panel.open).toBe(false);
    fireEvent.click(help);
    expect(panel.open).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(panel.open).toBe(false);
    expect(help).toHaveFocus();
    fireEvent.click(help);
    fireEvent.pointerDown(document.body);
    expect(panel.open).toBe(false);
    fireEvent.click(help);
    fireEvent.click(dock.getByRole("button", { name: "Être rappelé par l’école" }));
    expect(dialog().getByRole("heading", { name: "Être rappelé" })).toBeVisible();
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([
    ["Je deviens chauffeur", "premiere-carte", null],
    ["J’ajoute un métier", "passerelle", null],
    ["Je change de zone", "mobilite", "taxi"],
  ])("accède au planning de « %s » en conservant la campagne", async (label, objective, job) => {
    const goals = await home();
    expect(goals.getAllByRole("button")).toHaveLength(4);
    fireEvent.click(goals.getByRole("button", { name: new RegExp("^" + label) }));
    const query = new URLSearchParams(location.search);
    expect(query.get("utm_source")).toBe("exemple");
    expect(query.get("objectif")).toBe(objective);
    expect(query.get("metier")).toBe(job);
    expect(query.has("departement")).toBe(false);
    expect(location.hash).toBe("#planning");
    if (objective === "passerelle") {
      expect(document.querySelector("h1")).toHaveTextContent("Changez de métier");
      expect(document.querySelector("#formules h2")).toHaveTextContent("Votre passerelle");
    }
    expect(insert).not.toHaveBeenCalled();
  });

  it("laisse choisir la carte à renouveler et ouvre le guide sans transmettre de demande", async () => {
    const goals = await home();
    fireEvent.click(goals.getByRole("button", { name: "Je renouvelle ma carte Formation continue" }));
    expect(dialog().getByText("Quelle carte souhaitez-vous renouveler ?")).toBeVisible();
    expect(dialog().getByRole("button", { name: "Voir les sessions" })).toBeDisabled();
    click("Fermer la fenêtre");
    click("Trouver ma formation");
    expect(dialog().getByRole("heading", { name: "Trouver ma formation" })).toBeVisible();
    expect(insert).not.toHaveBeenCalled();
  });
});
