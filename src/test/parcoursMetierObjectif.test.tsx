import { MemoryRouter } from "react-router-dom";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import CourseActions from "@/components/formations/CourseActions";
import Header from "@/components/layout/Header";
import MobileStickyBar from "@/components/layout/MobileStickyBar";
import { activeProject, withCampaign } from "@/components/formations/courseLinks";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import { siteNav } from "@/components/layout/siteNav";

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: (enabled = true) => enabled }));
vi.mock("@/lib/publicSessions", async (original) => ({
  ...(await original<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));
const insert = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));

const jobs = { vtc: "VTC", taxi: "Taxi", vmdtr: "Moto-taxi" } as const;
type Job = keyof typeof jobs;
const all = Object.keys(jobs) as Job[];

function session(category: string, start = "2099-03-02"): PublicSession {
  return {
    id: category + start, start_date: start, end_date: start, start_time: "09:30", end_time: "17:30",
    current_participants: 0, max_participants: 15, price_override: null, location: "3 rue Corneille, 92120 Montrouge",
    web_mode: null, web_title: null, web_schedule: null,
    formations: { title: "Stage", category, price: 250 },
  } as PublicSession;
}

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const dialog = () => screen.getByRole("dialog");
async function open(props: Partial<Parameters<typeof StepPreRegistrationForm>[0]>, url = "/") {
  window.history.replaceState(null, "", url);
  await act(async () => {
    render(<MemoryRouter><StepPreRegistrationForm isOpen onClose={() => {}} {...props} /></MemoryRouter>);
  });
}
const press = (name: string | RegExp) => fireEvent.click(within(dialog()).getByRole("button", { name }));

describe("projet actif d’une page", () => {
  it.each(all)("garde le métier %s pour chaque objectif", (job) => {
    expect(activeProject("/formations/" + job, "")).toMatchObject({ kind: "initial", job });
    expect(activeProject("/formations/continue-" + job, "")).toEqual({ kind: "renew", job });
    expect(activeProject("/formations/" + job, "?objectif=renouvellement")).toEqual({ kind: "renew", job });
    expect(activeProject("/formations/continue-" + job, "?objectif=premiere-carte")).toEqual({ kind: "initial", job });
    expect(activeProject("/passerelle-vtc-taxi", "?metier=" + job)).toMatchObject({ kind: "bridge", job });
    expect(activeProject("/renouvellement-carte-professionnelle", "?metier=" + job)).toEqual({ kind: "renew", job });
    expect(activeProject("/contact", "?objectif=renouvellement&metier=" + job)).toEqual({ kind: "renew", job });
  });

  it("ne suppose jamais VTC ni première carte sans choix", () => {
    for (const path of ["/", "/contact", "/a-propos", "/renouvellement-carte-professionnelle", "/formations/renouvellement", "/passerelle-vtc-taxi"])
      expect(activeProject(path, "")).toBeUndefined();
    expect(activeProject("/contact", "?objectif=renouvellement")).toBeUndefined();
    expect(activeProject("/contact", "?metier=taxi")).toBeUndefined();
    expect(activeProject("/contact", "?objectif=inconnu&metier=avion")).toBeUndefined();
  });

  it("réserve la mobilité au Taxi", () => {
    expect(activeProject("/formations/mobilite", "?departement=92")).toEqual({ kind: "mobility", job: "taxi", sector: "92" });
    expect(activeProject("/formations/taxi", "?objectif=mobilite")).toEqual({ kind: "mobility", job: "taxi" });
    expect(activeProject("/formations/vtc", "?objectif=mobilite")).toMatchObject({ kind: "initial", job: "vtc" });
  });

  it("ne garde que la campagne dans les liens internes", () => {
    const search = "?utm_source=google&utm_campaign=hiver&email=a%40b.fr&telephone=0600000000&nom=Martin";
    expect(withCampaign("/formations/continue-taxi", search)).toBe("/formations/continue-taxi?utm_source=google&utm_campaign=hiver");
    expect(withCampaign("/formations#sessions", search)).toBe("/formations?utm_source=google&utm_campaign=hiver#sessions");
    expect(withCampaign("/contact", "")).toBe("/contact");
  });
});

describe("boutons de rappel de chaque page", () => {
  const pages: [string, string][] = [
    ...all.map((job): [string, string] => ["/formations/continue-" + job, "?objectif=renouvellement&metier=" + job]),
    ...all.map((job): [string, string] => ["/formations/" + job, "?objectif=premiere-carte&metier=" + job]),
    ...all.map((job): [string, string] => ["/renouvellement-carte-professionnelle?metier=" + job, "?objectif=renouvellement&metier=" + job]),
    ["/formations/mobilite", "?objectif=mobilite&metier=taxi"],
    ["/passerelle-vtc-taxi?metier=vtc", "?objectif=passerelle&metier=vtc"],
    ["/blog", ""], ["/nos-chiffres", ""], ["/contact", ""],
  ];
  it.each(pages)("%s garde son métier et son objectif dans l’en-tête et la barre mobile", (url, params) => {
    render(<MemoryRouter initialEntries={[url]}><Header /><MobileStickyBar /></MemoryRouter>);
    const links = screen.getAllByRole("link", { name: "Être rappelé", hidden: true });
    expect(links.length).toBeGreaterThanOrEqual(3);
    for (const link of links) expect(link).toHaveAttribute("href", "/" + params + "#rappel");
  });

  it("propose le même menu sur toutes les pages", () => {
    const names = (url: string) => {
      cleanup();
      render(<MemoryRouter initialEntries={[url]}><Header /></MemoryRouter>);
      return screen.getAllByRole("link", { hidden: true }).map((a) => a.textContent + " " + a.getAttribute("href")).filter((x) => !x.includes("#rappel"));
    };
    const reference = names("/contact");
    for (const url of ["/formations/taxi", "/formations/continue-vtc", "/blog", "/nos-chiffres"]) expect(names(url)).toEqual(reference);
    expect(siteNav.map((item) => item.name)).toEqual([
      "Première carte", "Renouvellement", "Passerelle", "Mobilité Taxi", "Location examen", "Préparation en ligne", "Plus", "Contact",
    ]);
  });

  it.each(all)("relie la première carte %s au renouvellement du même métier", (job) => {
    render(<MemoryRouter initialEntries={["/formations/" + job + "?utm_source=google"]}><CourseActions project={{ kind: "initial", job }} onRequest={() => {}} /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Renouvellement " + jobs[job] }))
      .toHaveAttribute("href", "/formations/continue-" + job + "?utm_source=google");
  });
});

describe("fenêtre de demande", () => {
  it.each(all)("demande de dates de renouvellement %s sans session : bon métier, bon objectif, aucun créneau inventé", async (job) => {
    await open({ category: "continue-" + job, continueMode: true, defaultFormation: "Formation Continue", initialAlert: true });
    expect(dialog()).toHaveTextContent("Renouvellement " + jobs[job]);
    expect(dialog()).not.toHaveTextContent("Première carte");
    expect(dialog()).toHaveTextContent("Demande de renseignements");
    expect(dialog()).toHaveTextContent("Cette demande ne réserve pas de place");
    expect(dialog()).toHaveTextContent("Prochaine session");
    expect(dialog()).not.toHaveTextContent(/\d{1,2} (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)/);
    // Une simple demande de dates : nom, prénom, e-mail et téléphone uniquement.
    expect(within(dialog()).getAllByRole("textbox").map((input) => input.getAttribute("name"))).toEqual(["lastName", "firstName", "email", "phone"]);
    expect(insert).not.toHaveBeenCalled();
  });

  it.each(all)("page première carte %s : le visiteur qui choisit Renouvellement obtient le renouvellement %s", async (job) => {
    await open({ offerId: "initiale-" + job, defaultFormation: "Formation " + jobs[job], initialAlert: true });
    expect(dialog()).toHaveTextContent("Première carte " + jobs[job]);
    press("Modifier");
    press("Changer de formation");
    expect(dialog()).toHaveTextContent("Quel est votre objectif ?");
    press(/^Renouvellement/);
    // Le métier de la page est proposé, jamais imposé ni remplacé par VTC.
    expect(within(dialog()).getByRole("button", { name: jobs[job] })).toHaveAttribute("aria-pressed", "true");
    await act(async () => { press(jobs[job]); });
    expect(vi.mocked(fetchPublicSessions)).toHaveBeenLastCalledWith({ category: "continue-" + job });
    expect(dialog()).toHaveTextContent("Votre choix · Renouvellement · " + jobs[job]);
    expect(dialog()).not.toHaveTextContent("Formation " + jobs[job]);
    press("Recevoir les prochaines dates");
    expect(dialog()).toHaveTextContent("Renouvellement " + jobs[job]);
    expect(dialog()).not.toHaveTextContent("Première carte");
  });

  it("change aussi de métier à la demande du visiteur", async () => {
    await open({ offerId: "initiale-taxi", defaultFormation: "Formation Taxi", initialAlert: true });
    press("Modifier");
    press("Changer de formation");
    press(/^Renouvellement/);
    await act(async () => { press("Moto-taxi"); });
    press("Recevoir les prochaines dates");
    expect(dialog()).toHaveTextContent("Renouvellement Moto-taxi");
  });

  it("propose la mobilité Taxi et la passerelle depuis le choix d’objectif", async () => {
    await open({ category: "continue-taxi", continueMode: true, defaultFormation: "Formation Continue Taxi", initialAlert: true });
    press("Modifier");
    press("Changer de formation");
    await act(async () => { press(/^Mobilité Taxi/); });
    expect(vi.mocked(fetchPublicSessions)).toHaveBeenLastCalledWith({ category: "mobilite-taxi" });
    press("Recevoir les prochaines dates");
    expect(dialog()).toHaveTextContent("Mobilité Taxi");
    // Sans département choisi, les options sont déjà ouvertes.
    press("Changer de formation");
    press(/^Passerelle/);
    expect(dialog()).toHaveTextContent("Quel métier souhaitez-vous exercer ?");
    await act(async () => { press("VTC"); });
    press("Recevoir les prochaines dates");
    expect(dialog()).toHaveTextContent("Passerelle VTC");
  });

  it.each(all)("page générale de renouvellement : demande le métier, puis garde %s", async (job) => {
    await open({ defaultFormation: "Formation Continue" });
    expect(dialog()).toHaveTextContent("Quelle carte souhaitez-vous renouveler ?");
    expect(dialog()).not.toHaveTextContent(/Première carte|Renouvellement VTC/);
    await act(async () => { press(jobs[job]); });
    press("Recevoir les prochaines dates");
    expect(dialog()).toHaveTextContent("Renouvellement " + jobs[job]);
  });

  it.each(all)("suit le métier %s transmis dans l’adresse par la page d’origine", async (job) => {
    await open({ defaultFormation: "Formation Continue" }, "/renouvellement-carte-professionnelle?metier=" + job + "&utm_source=google");
    expect(dialog()).not.toHaveTextContent("Quelle carte souhaitez-vous renouveler ?");
    press("Recevoir les prochaines dates");
    expect(dialog()).toHaveTextContent("Renouvellement " + jobs[job]);
    expect(window.location.search).toBe("?metier=" + job + "&utm_source=google");
  });

  it("applique l’objectif de l’adresse sur une page métier, sans changer de métier", async () => {
    await open({ offerId: "initiale-taxi", defaultFormation: "Formation Taxi", initialAlert: true }, "/formations/taxi?objectif=renouvellement");
    expect(dialog()).toHaveTextContent("Renouvellement Taxi");
    cleanup();
    await open({ offerId: "initiale-vtc", defaultFormation: "Formation VTC", initialAlert: true }, "/formations/vtc?objectif=mobilite");
    expect(dialog()).toHaveTextContent("Première carte VTC");
  });

  it("distingue l’inscription à une session ouverte de la demande de renseignements", async () => {
    const row = session("continue-taxi");
    vi.mocked(fetchPublicSessions).mockResolvedValue([row]);
    await open({ category: "continue-taxi", continueMode: true, defaultFormation: "Formation Continue Taxi", initialSession: row, initialSessionId: row.id });
    expect(dialog()).toHaveTextContent("Demande d’inscription");
    expect(dialog()).toHaveTextContent("Place à confirmer par l’école");
    expect(dialog()).toHaveTextContent("Renouvellement Taxi");
    expect(dialog()).toHaveTextContent("Étape 1 sur 2");
    const contact = { Nom: "Essai", Prénom: "Camille", Téléphone: "0639980001", "Adresse e-mail": "test@example.com" };
    for (const [name, value] of Object.entries(contact)) {
      fireEvent.change(within(dialog()).getByRole("textbox", { name }), { target: { value } });
    }
    press("Continuer");
    expect(dialog()).toHaveTextContent("Étape 2 sur 2");
    expect(within(dialog()).getByLabelText("Numéro de carte professionnelle")).toBeRequired();
    expect(insert).not.toHaveBeenCalled();
  });
});
