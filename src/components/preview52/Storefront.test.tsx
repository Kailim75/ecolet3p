import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import Storefront from "./Storefront";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/publicSessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

function session(id: string, date: string, category = "vtc"): PublicSession {
  return {
    id,
    start_date: date,
    end_date: date,
    start_time: "18:00",
    end_time: "21:30",
    current_participants: 1,
    max_participants: 10,
    price_override: null,
    location: "Montrouge",
    web_mode: null,
    web_title: null,
    web_schedule: null,
    formations: {
      title: "Test",
      category,
      price: category === "continue-taxi" ? 250 : category.startsWith("continue-") ? 170 : 990,
    },
  };
}

const february = session("fev-soir", "2027-02-08");
const march = session("mars-soir", "2027-03-15");
const dialog = () => screen.getByRole("dialog");
const inDialog = () => within(dialog());
const press = (name: string | RegExp) => fireEvent.click(inDialog().getByRole("button", { name }));
const close = () => press("Fermer la fenêtre");
const contact = {
  Nom: "Dupont",
  Prénom: "Camille",
  "Adresse e-mail": "camille.dupont@example.test",
  Téléphone: "0639980001",
};

function fillContact(extra: Record<string, string> = {}) {
  for (const [name, value] of Object.entries({ ...contact, ...extra })) {
    const field = inDialog().getByRole("textbox", { name });
    expect(field).toHaveValue("");
    expect(field).toBeRequired();
    fireEvent.change(field, { target: { value } });
  }
}

function expectConfirmation() {
  expect(inDialog().getByRole("status")).toHaveTextContent("Demande simulée");
  expect(inDialog().queryByRole("textbox")).not.toBeInTheDocument();
  for (const value of Object.values(contact)) expect(dialog()).not.toHaveTextContent(value);
}

async function visit(path = "/", rows: PublicSession[] = []) {
  window.history.replaceState(null, "", path);
  vi.mocked(fetchPublicSessions).mockImplementation(async ({ id } = {}) =>
    id ? rows.filter((s) => s.id === id) : rows,
  );
  await act(async () => {
    render(
      <HelmetProvider>
        <Storefront />
      </HelmetProvider>,
    );
  });
  // Un lien de rappel ouvre immédiatement la fenêtre modale, qui place
  // volontairement le reste de la page hors de l'arbre d'accessibilité.
  expect(screen.getAllByRole("heading", { level: 1, hidden: window.location.hash === "#rappel" })).toHaveLength(1);
}

function chooseMobility() {
  const links = within(screen.getByRole("navigation", { name: "Accès rapides" }));
  fireEvent.click(links.getByRole("button", { name: "Mobilité Taxi" }));
  press(/Hauts-de-Seine · 92/);
}

function expectSavedMobility() {
  expect(screen.getByRole("contentinfo")).toHaveTextContent("Mobilité Taxi 92");
  expect(screen.getByRole("button", { name: "Hauts-de-Seine · 92" })).toHaveAttribute("aria-pressed", "true");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T13:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("Parcours de la vitrine dans l’éditeur", () => {
  it("charge la visite du centre uniquement à la demande et ferme le lecteur", async () => {
    await visit();
    expect(document.querySelector("video")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Visiter l’école/ }));
    const film = inDialog().getByLabelText(/Visite en photos/);
    expect(film).toHaveAttribute("controls");
    expect(film).toHaveAttribute("playsinline");
    expect(film).toHaveAttribute("src", "/videos/montrouge.mp4");
    expect(inDialog().getByRole("link", { name: /Ouvrir la vidéo/ })).toHaveAttribute("href", film.getAttribute("src"));
    close();
    expect(document.querySelector("video")).toBeNull();
  });

  it("présente le référent et les spécialités, avec trois avis datés et reliés à leur source", async () => {
    await visit();
    const school = screen.getByRole("region", { name: "En cours à Montrouge" });
    expect(school).toHaveTextContent("Karim Kati");
    expect([...school.querySelectorAll("dt")].map((e) => e.textContent)).toEqual([
      "Réglementation et sécurité", "Français et anglais", "Gestion", "Spécialité Taxi",
    ]);
    const stories = screen.getByRole("region", { name: "Les mots de nos élèves" });
    const figures = within(stories).getAllByRole("figure");
    expect(figures).toHaveLength(3);
    for (const figure of figures) {
      const link = within(figure).getByRole("link", { name: /Lire l’avis/ });
      expect(link.getAttribute("href")).toMatch(/^https:\/\/centre\.contact\//);
      expect(figure.querySelector("blockquote")).toHaveAttribute("cite", link.getAttribute("href"));
      expect(figure.querySelector("time")?.dateTime).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("ouvre la première carte moto-taxi depuis le troisième accès rapide et filtre les dates", async () => {
    await visit("/", [february, session("moto-soir", "2027-02-15", "vmdtr")]);
    const quick = within(screen.getByRole("navigation", { name: "Accès rapides" })).getAllByRole("button");
    expect(quick).toHaveLength(7);
    expect(quick[1]).toHaveAccessibleName("Devenir taxi");
    expect(quick[2]).toHaveAccessibleName("Devenir moto-taxi");
    expect(quick.slice(3).map((button) => button.textContent)).toEqual([
      "Renouveler ma carte",
      "Passerelle",
      "Mobilité Taxi",
      "Louer un véhicule",
    ]);
    expect(quick[0].closest("nav")).toHaveAttribute("id", "services");
    expect(screen.getAllByRole("button", { name: "Louer un véhicule" })).toHaveLength(1);

    const goals = within(screen.getByRole("group", { name: "Objectif de formation" }));
    fireEvent.click(goals.getByRole("button", { name: "Passerelle" }));
    fireEvent.click(quick[2]);
    expect(window.location.hash).toBe("#formules");
    expect(goals.getByRole("button", { name: "Première carte" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(
      screen.getByRole("button", { name: "Voir les dates du soir · Première carte Moto-taxi" }),
    );
    expect(window.location.hash).toBe("#planning");
    const agenda = screen.getByRole("region", { name: "Prochaines sessions" });
    expect(agenda).toHaveTextContent("15 février");
    expect(agenda).not.toHaveTextContent("8 février");
  });

  it("remplace la mobilité par la première carte lors d’un choix explicite de métier", async () => {
    await visit("/", [february]);
    chooseMobility();
    expectSavedMobility();
    const links = within(screen.getByRole("navigation", { name: "Accès rapides" }));
    fireEvent.click(links.getByRole("button", { name: "Devenir VTC" }));
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Première carte VTC");
    expect(screen.getByRole("contentinfo")).not.toHaveTextContent("Mobilité Taxi 92");
  });

  it("annonce la théorie sur chaque formule, même avant d’ouvrir les prestations", async () => {
    await visit();
    const offers = within(document.getElementById("formules")!);
    for (const job of ["VTC", "Taxi", "Moto-taxi"]) {
      fireEvent.click(offers.getByRole("button", { name: job }));
      for (const goal of ["Première carte", "Passerelle"]) {
        fireEvent.click(offers.getByRole("button", { name: goal }));
        const cards = offers.getAllByRole("article");
        expect(cards).toHaveLength(goal === "Première carte" ? 3 : 2);
        const practice = "Conduite et véhicule d’examen inclus";
        expect(offers.getByText(practice, { selector: "strong" })).toBeVisible();
        expect(document.getElementById("formules")).not.toHaveTextContent(/\b(2|7|14|35) h(?:eures?)?\b/);
        if (goal === "Passerelle") {
          const target = job === "Moto-taxi" ? "vmdtr" : job.toLowerCase();
          expect(offers.getByRole("link", { name: "Programme de la passerelle " + job }))
            .toHaveAttribute("href", "/passerelles/" + target + "#programme");
        }
        for (const card of cards) {
          expect(card).toHaveTextContent("Frais du premier examen inclus");
          expect(card).toHaveTextContent(card.dataset.format === "online" ? "en supplément, sur devis" : practice);
          expect(within(card).getByText(goal === "Première carte"
            ? "Formation théorique incluse"
            : "Formation théorique incluse pour les épreuves spécifiques")).toBeVisible();
          if (goal === "Passerelle") {
            fireEvent.click(card.querySelector("summary")!);
            expect(within(card).getByText(/Retour en cours sans frais de formation/)).toBeVisible();
            expect(within(card).getByText(/Véhicule fourni au deuxième passage/)).toBeVisible();
            expect(within(card).getByText(/Les nouveaux frais CMA restent à votre charge/)).toBeVisible();
          }
        }
      }
    }
  });

  it("ouvre le budget de la formation en ligne depuis la FAQ puis restitue le projet Mobilité 92", async () => {
    await visit();
    chooseMobility();
    fireEvent.click(screen.getByText("Quel est le prix total en ligne ?"));
    fireEvent.click(screen.getByRole("button", { name: "Comparer les budgets" }));
    press("VTC");
    press("Première carte");
    press("Comparer les budgets · VTC");
    expect(dialog()).toHaveTextContent("596 €");
    expect(dialog()).toHaveTextContent("990 €");
    expect(dialog()).not.toHaveTextContent("440 €");
    expect(dialog()).toHaveTextContent("394 € de pratique");
    expect(inDialog().getByRole("button", { name: "Demander un devis pour la pratique" })).toBeVisible();
    expect(dialog()).toHaveTextContent("Les deux tarifs incluent la formation théorique et les frais du premier examen.");
    expect(dialog()).toHaveTextContent("Conduite et véhicule d’examen inclus");
    expect(dialog()).not.toHaveTextContent("2 h de conduite");
    fireEvent.click(inDialog().getByText("J’ai déjà un devis"));
    fireEvent.change(inDialog().getByLabelText(/Votre devis de conduite/), { target: { value: "218,40" } });
    expect(dialog()).toHaveTextContent("814,40 €");
    close();
    expectSavedMobility();
  });

  it("ne transmet pas une mobilité 92 au rappel pour le deuxième passage moto-taxi", async () => {
    await visit();
    chooseMobility();
    const jobs = within(screen.getByRole("group", { name: "Métier à comparer" }));
    fireEvent.click(jobs.getByRole("button", { name: "Moto-taxi" }));
    fireEvent.click(screen.getByRole("link", { name: "Voir les conditions" }));
    await vi.waitFor(() => expect(window.location.hash).toBe("#engagements"));
    fireEvent.click(screen.getByRole("button", { name: "Être rappelé après un échec à l’examen" }));
    expect(inDialog().getByRole("button", { name: "Moto-taxi" })).toHaveAttribute("aria-pressed", "true");
    press(/Pratique · Véhicule/);
    press("Passerelle");
    press("En ligne");
    press("Préparer mon rappel · Moto-taxi");
    expect(dialog()).toHaveTextContent("Passerelle Moto-taxi");
    expect(dialog()).toHaveTextContent("Repasser la pratique");
    expect(dialog()).toHaveTextContent(/nouveaux frais CMA/);
    expect(dialog()).not.toHaveTextContent(/440 €|Mobilité|Hauts-de-Seine|396 €/);
    fillContact();
    press("Être rappelé");
    expectConfirmation();
    press("Terminer");
    expectSavedMobility();
  });

  it("reprend le mois et le rythme de mars sans rattacher la demande au cours de février", async () => {
    await visit("/", [february]);
    fireEvent.click(screen.getByText("Modifier"));
    fireEvent.click(screen.getByRole("button", { name: "Soir" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Recevoir les dates · Mars 2027 · Première carte · VTC · Soir/ }),
    );
    expect(dialog()).toHaveTextContent("VTC");
    expect(dialog()).toHaveTextContent("Le soir");
    press("Modifier");
    expect(inDialog().getByLabelText(/Mois souhaité/)).toHaveValue("2027-03");
    expect(inDialog().getByLabelText(/Rythme souhaité/)).toHaveValue("night");
    fillContact();
    press("Recevoir les dates");
    expectConfirmation();
    expect(dialog()).toHaveTextContent("mars 2027");
    expect(dialog()).not.toHaveTextContent("février");
    // Pas de consultation par identifiant de session pour une alerte.
    expect(fetchPublicSessions).toHaveBeenCalledTimes(1);
    expect(fetchPublicSessions).toHaveBeenCalledWith();
    press("Terminer");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Soir" })).toHaveAttribute("aria-pressed", "true");
  });

  it("permet une alerte sans mois depuis le guide et oublie les coordonnées à la fermeture", async () => {
    await visit();
    const openAlert = () => {
      fireEvent.click(screen.getByRole("button", { name: "Trouver ma formation" }));
      press("Devenir chauffeur");
      press("Moto-taxi");
      press("Après le travail");
      press("Recevoir les dates");
    };
    openAlert();
    expect(dialog()).toHaveTextContent("Moto-taxi");
    expect(dialog()).toHaveTextContent("Le soir");
    expect(dialog()).toHaveTextContent("Prochaine session");
    expect(inDialog().queryByLabelText(/Mois souhaité/)).not.toBeInTheDocument();
    fillContact();
    close();
    openAlert();
    fillContact();
    press("Recevoir les dates");
    expectConfirmation();
    expect(dialog()).toHaveTextContent("Prochaine session");
    press("Terminer");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ouvre le rappel général dans le pied de page et oublie les coordonnées à la fermeture", async () => {
    await visit();
    const openCallback = () =>
      fireEvent.click(within(screen.getByRole("contentinfo")).getByRole("button", { name: "Être rappelé" }));
    const fillCallback = () => {
      expect(inDialog().getAllByRole("textbox")).toHaveLength(4);
      for (const name of ["Nom", "Prénom", "Adresse e-mail", "Téléphone"] as const) {
        const field = inDialog().getByRole("textbox", { name });
        expect(field).toHaveValue("");
        fireEvent.change(field, { target: { value: contact[name] } });
      }
    };
    openCallback();
    expect(inDialog().queryByLabelText(/Jour souhaité/)).not.toBeInTheDocument();
    fillCallback();
    close();
    openCallback();
    fillCallback();
    press("Être rappelé");
    expectConfirmation();
    expect(fetchPublicSessions).toHaveBeenCalledTimes(1);
    press("Terminer");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("conserve l’identifiant du cours choisi en relançant le guide puis en vérifiant la demande", async () => {
    await visit("/", [february, march]);
    fireEvent.click(screen.getByRole("button", { name: /Demander une place · Soir · 15 mars · 990/ }));
    close();
    fireEvent.click(screen.getByRole("button", { name: "Trouver ma formation" }));
    press("Devenir chauffeur");
    press("VTC");
    press("Après le travail");
    expect(dialog()).toHaveTextContent("15 mars 2027");
    press("Choisir ce créneau");
    fillContact({ "Adresse postale": "12 rue des Essais", "Code postal": "92120", Ville: "Montrouge" });
    await act(async () => {
      press("Demander une place");
    });
    expect(fetchPublicSessions).toHaveBeenLastCalledWith({ id: "mars-soir" });
    expectConfirmation();
  });

  it("refuse à l’envoi une demande ouverte la veille si minuit est passé à Paris", async () => {
    // L’écrit du mois est passé. Cette session ne dépend donc pas de sa clôture CMA.
    const row = session("après-écrit", "2027-02-25");
    vi.setSystemTime(new Date("2027-02-24T22:59:00Z"));
    await visit("/", [row]);
    fireEvent.click(screen.getByRole("button", { name: /Demander une place · Soir · 25 février/ }));
    fillContact({ "Adresse postale": "12 rue des Essais", "Code postal": "92120", Ville: "Montrouge" });
    vi.setSystemTime(new Date("2027-02-24T23:00:00Z"));
    await act(async () => { press("Demander une place"); });
    expect(fetchPublicSessions).toHaveBeenCalledWith({ id: row.id });
    expect(inDialog().getByRole("alert")).toHaveTextContent("La session choisie n’est plus disponible");
    expect(dialog()).not.toHaveTextContent("Demande simulée");
  });

  it.each([
    ["/formations/vtc", "vtc", "990 €", /Devenez chauffeur/],
    ["/formations/taxi", "taxi", "990 €", /Devenez chauffeur/],
    ["/formations/continue-vtc", "continue-vtc", "170 €", /Renouvelez votre carte/],
    ["/formations/continue-taxi", "continue-taxi", "250 €", /Renouvelez votre carte/],
  ] as const)("privilégie une session ouverte sur %s", async (path, category, price, title) => {
    const full = { ...session("full", "2027-02-08", category), current_participants: 10 };
    const open = session("open", "2027-03-15", category);
    await visit(path, [full, open]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
    fireEvent.click(screen.getByRole("button", { name: "Voir ce créneau" }));
    expect(dialog()).toHaveTextContent(price);
    expect(dialog()).toHaveTextContent("15 mars 2027");
    expect(dialog()).not.toHaveTextContent("8 février");
    expect(inDialog().getByRole("textbox", { name: "Adresse postale" })).toBeRequired();
    const card = inDialog().queryByRole("textbox", { name: "Numéro de carte professionnelle" });
    if (category.startsWith("continue-")) {
      expect(dialog()).not.toHaveTextContent(/Clôture CMA|deuxième passage/);
      expect(card).toBeRequired();
    } else {
      expect(card).not.toBeInTheDocument();
    }
  });
});

it("exclut l’administration, les parcours existants et la comparaison volontaire", async () => {
  const { previewEntry } = await import("./entry");
  expect(previewEntry({ pathname: "/", search: "" })).toEqual({});
  expect(previewEntry({ pathname: "/formations/vtc/", search: "?site=actuel" })).toBeUndefined();
  for (const path of ["/admin", "/contact", "/resultats", "/paiement", "/formations/vtc/92", "/blog"]) {
    expect(previewEntry({ pathname: path, search: "" })).toBeUndefined();
  }
});

it("calcule le budget de la passerelle, sans hériter du seuil de la première carte", async () => {
  await visit();
  fireEvent.click(screen.getByText("Quel est le prix total en ligne ?"));
  fireEvent.click(screen.getByRole("button", { name: "Comparer les budgets" }));
  expect(inDialog().getByRole("button", { name: "Comparer les budgets" })).toBeDisabled();
  press("VTC");
  press("Passerelle");
  press("Comparer les budgets · VTC");
  expect(dialog()).toHaveTextContent("Conduite et véhicule d’examen inclus");
  expect(dialog()).not.toHaveTextContent("2 h de conduite");
  expect(dialog()).toHaveTextContent("en supplément, sur devis pour le premier passage");
  expect(dialog()).toHaveTextContent("En cas d’échec, en salle comme en ligne");
  fireEvent.click(inDialog().getByText("J’ai déjà un devis"));
  const input = inDialog().getByLabelText(/Votre devis de conduite/);
  fireEvent.change(input, { target: { value: "218,40" } });
  expect(dialog()).toHaveTextContent("614,40 €");
  expect(dialog()).not.toHaveTextContent("394 €");
  fireEvent.change(input, { target: { value: "-27" } });
  expect(input).toHaveAttribute("aria-invalid", "true");
  close();
});

it("présente les dates avant les formules et propose les deux rythmes de février avant un dossier clos", async () => {
  const evenings = { ...february, end_date: "2027-02-19" };
  const morning = {
    ...session("fev-jour", "2027-02-15"),
    end_date: "2027-02-19",
    start_time: "09:30",
    end_time: "16:30",
  };
  await visit("/", [session("jan", "2027-01-11"), morning, evenings]);
  const agenda = screen.getByRole("region", { name: "Prochaines sessions" });
  const calendar = within(agenda);
  expect(
    agenda.compareDocumentPosition(document.getElementById("formules")!) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Voir les sessions" }));
  expect(window.location.hash).toBe("#planning");
  expect(agenda.querySelector("h3")).toHaveTextContent("Février 2027");
  expect(agenda.querySelector(".calendar-closed")).not.toHaveAttribute("open");
  expect(calendar.queryByText("Choisir mes horaires")).not.toBeInTheDocument();
  expect(agenda).toHaveTextContent("8 au 19 février");
  expect(agenda).toHaveTextContent("15 au 19 février");
  expect(document.getElementById("formules")).toHaveTextContent("du 8 au 19 février 2027");
  expect(document.getElementById("formules")).toHaveTextContent("du 15 au 19 février 2027");
  expect(agenda).toHaveTextContent("23 février");
  expect(agenda).toHaveTextContent("22 janvier 2027 à 12 h");
  fireEvent.click(calendar.getByText("Modifier"));
  fireEvent.click(calendar.getByRole("button", { name: "Journée" }));
  expect(agenda.querySelector(".month-grid")).not.toHaveTextContent("8 au 19 février");
  fireEvent.click(
    calendar.getByRole("button", { name: /Demander une place · Journée · 15 au 19 février · 990/ }),
  );
  expect(dialog()).toHaveTextContent(/15 au 19 février 2027/);
  expect(dialog()).toHaveTextContent(/09:30 – 16:30/);
  close();
  fireEvent.click(calendar.getByRole("button", { name: "Réinitialiser" }));
  expect(agenda).toHaveTextContent("8 au 19 février");
  expect(agenda).toHaveTextContent("15 au 19 février");
});

it("relie le métier comparé au calendrier et ne propose aucune date VTC à un candidat Taxi", async () => {
  await visit("/", [february]);
  const jobs = within(screen.getByRole("group", { name: "Métier à comparer" }));
  const agenda = screen.getByRole("region", { name: "Prochaines sessions" });
  fireEvent.click(jobs.getByRole("button", { name: "Taxi" }));
  expect(within(agenda).getByRole("button", { name: "Taxi" })).toHaveAttribute("aria-pressed", "true");
  expect(agenda).not.toHaveTextContent("8 février");
  expect(
    within(agenda).getByRole("button", { name: /Recevoir les dates · Février 2027 · Première carte · Taxi/ }),
  ).toBeVisible();
});

it("montre le cours, les avis datés et les résultats avant la démonstration Campus", async () => {
  await visit();
  const photo = screen.getByAltText(/Cours de préparation/);
  expect(photo).toHaveAttribute("src", "/images/ecole-formation-whiteboard-1024.webp");
  expect(photo).toHaveAttribute("srcset", "/images/ecole-formation-whiteboard-360.webp 360w, /images/ecole-formation-whiteboard-640.webp 640w, /images/ecole-formation-whiteboard-1024.webp 1024w");
  expect(photo).toHaveAttribute("sizes", "(max-width: 900px) calc(100vw - 40px), (max-width: 1376px) 42vw, 578px");
  fireEvent.click(screen.getByRole("button", { name: "Photo suivante" }));
  expect(screen.getByAltText(/Un formateur explique/)).toBeVisible();
  expect(document.getElementById("avis")).toHaveTextContent(/Note relevée en/);
  expect(screen.getAllByRole("link", { name: /Lire l’avis original/ })).toHaveLength(3);
  expect(screen.getByRole("link", { name: /Espace élève/ })).toHaveAttribute("href", "/resultats");
  expect(screen.getByRole("link", { name: "Lire les avis sur Google" })).toHaveAttribute(
    "href",
    expect.stringContaining("google.com/maps"),
  );
  expect(screen.getByRole("link", { name: "Résultats de l’école" })).toHaveAttribute("href", "/nos-chiffres");
  expect(
    document.getElementById("avis")!.compareDocumentPosition(document.getElementById("campus")!) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it.each(["Mobilité Taxi", "Renouveler ma carte"])(
  "propose une alerte sans inventer de mois en l’absence de date pour %s",
  async (action) => {
    await visit("/", [february]);
    const quick = within(screen.getByRole("navigation", { name: "Accès rapides" }));
    fireEvent.click(quick.getByRole("button", { name: action }));
    if (action === "Mobilité Taxi") press(/Paris · 75/);
    else {
      press("Taxi");
      press("Voir les sessions · Taxi");
    }
    const planning = within(screen.getByRole("region", { name: "Prochaines sessions" }));
    expect(planning.getByText("Aucune date publiée pour le moment.")).toBeVisible();
    fireEvent.click(planning.getByRole("button", { name: /Recevoir les dates .*Taxi/ }));
    expect(dialog()).toHaveTextContent("Prochaine session");
    expect(dialog()).not.toHaveTextContent("février 2027");
    expect(inDialog().getAllByRole("textbox")).toHaveLength(4);
    fillContact();
    press("Recevoir les dates");
    expectConfirmation();
  },
);

describe("Accueil V6", () => {
  it.each([320, 360, 375, 390, 430])("ouvre le rappel court et retrouve le planning à %i px", async (width) => {
    vi.stubGlobal("innerWidth", width);
    try {
      await visit("/", [february]);
      const bar = within(screen.getByRole("navigation", { name: "Contact rapide" }));
      fireEvent.click(bar.getByRole("button", { name: "Être rappelé par l’école" }));
      expect(inDialog().getAllByRole("textbox")).toHaveLength(4);
      expect(inDialog().getByRole("textbox", { name: "Prénom" })).toBeRequired();
      expect(inDialog().getByRole("textbox", { name: "Téléphone" })).toHaveAttribute("type", "tel");
      close();
      fireEvent.click(screen.getByRole("button", { name: "Voir les sessions" }));
      expect(window.location.hash).toBe("#planning");
      expect(screen.getByRole("button", { name: /Demander une place · Soir · 8 février/ })).toBeVisible();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("regroupe les sept accès sur mobile, garde la location et le guide, puis rétablit le menu sur ordinateur", async () => {
    const viewport = new EventTarget();
    const media = window.matchMedia("(max-width: 767px)");
    const mock = vi.spyOn(window, "matchMedia").mockReturnValue({
      ...media,
      addEventListener: viewport.addEventListener.bind(viewport),
      removeEventListener: viewport.removeEventListener.bind(viewport),
    });
    try {
      vi.stubGlobal("innerWidth", 390);
      await visit();
      const links = within(screen.getByRole("navigation", { name: "Accès rapides" }));
      const summary = links.getByText("Formations et services");
      expect(summary.closest("details")).not.toHaveAttribute("open");
      fireEvent.click(summary);
      expect(summary.closest("details")).toHaveAttribute("open");
      expect(links.getAllByRole("button")).toHaveLength(8);
      fireEvent.click(links.getByRole("button", { name: "Louer un véhicule" }));
      expect(inDialog().getByRole("heading", { name: "Location pour l’examen" })).toBeVisible();
      close();
      fireEvent.click(links.getByRole("button", { name: "Me guider en 3 questions" }));
      expect(inDialog().getByRole("heading", { name: "Trouver ma formation" })).toBeVisible();
      close();
      fireEvent.click(summary);
      vi.stubGlobal("innerWidth", 1200);
      act(() => { viewport.dispatchEvent(new Event("change")); });
      expect(links.queryByText("Formations et services")).toBeNull();
      expect(links.getAllByRole("button")).toHaveLength(7);
      expect(screen.getByRole("button", { name: "Trouver ma formation" })).toBeVisible();
    } finally {
      vi.unstubAllGlobals();
      mock.mockRestore();
    }
  });

  it("affiche les tarifs, puis les sessions et le cours avant les garanties et les avis", async () => {
    await visit();
    const hero = document.querySelector(".v52-hero")!;
    expect(hero).toHaveTextContent("990 € en salle");
    expect(hero).toHaveTextContent("5 jours ou 10 soirées");
    expect(hero).toHaveTextContent("Conduite et véhicule d’examen inclus");
    expect(hero).toHaveTextContent("4 × 247,50 € avec Alma");
    expect(hero).toHaveTextContent("Sous réserve d’acceptation");
    expect(hero).toHaveTextContent("Conduite et véhicule sur devis");
    expect(document.getElementById("formules")!.nextElementSibling).toBe(document.getElementById("prestations"));
    expect(document.getElementById("engagements")).toHaveTextContent("Les nouveaux frais CMA restent à votre charge");
    const order = ["planning", "ecole", "formules", "prestations", "avis"];
    for (const [i, id] of order.slice(1).entries()) {
      expect(document.getElementById(order[i])!.compareDocumentPosition(document.getElementById(id)!) &
        Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    fireEvent.click(screen.getByRole("button", { name: "Être rappelé gratuitement" }));
    expect(inDialog().getAllByRole("textbox")).toHaveLength(4);
    expect(inDialog().queryByLabelText("Adresse postale")).toBeNull();
    close();
    expect(document.querySelector('a[href^="tel:"], a[href*="wa.me"]')).toBeNull();
  });

  it("conserve la session et ses horaires pour un rappel, et différencie la préinscription", async () => {
    const fc = session("continue-janvier", "2027-01-21", "continue-taxi");
    await visit("/", [february, fc]);
    fireEvent.click(screen.getByRole("button", { name: "Voir les dates · Formation continue" }));
    // Le métier est demandé avant d’afficher les dates : aucune carte n’est supposée.
    expect(inDialog().getByRole("button", { name: "Voir les sessions" })).toBeDisabled();
    press("Taxi");
    press("Voir les sessions · Taxi");
    expect(window.location.search).toContain("objectif=renouvellement&metier=taxi");
    fireEvent.click(screen.getByRole("button", { name: /Être rappelé · 21 au 22 janvier|Être rappelé · 21 janvier/ }));
    expect(dialog()).toHaveTextContent("Renouvellement Taxi");
    expect(dialog()).toHaveTextContent("21 janvier 2027");
    expect(inDialog().getAllByRole("textbox")).toHaveLength(4);
    close();
    fireEvent.click(screen.getByRole("button", { name: "Être rappelé par l’école" }));
    expect(dialog()).toHaveTextContent("21 janvier 2027");
    close();
    fireEvent.click(screen.getByRole("button", { name: /Demander une place · Stage · 21 janvier/ }));
    expect(inDialog().getAllByRole("textbox")).toHaveLength(8);
    close();
    fireEvent.click(screen.getByRole("button", { name: "Planifier ma visite" }));
    expect(dialog()).toHaveTextContent("Renouvellement Taxi");
    expect(dialog()).toHaveTextContent("La visite reste à confirmer");
  });

  it("reprend le secteur Taxi de la page métier dans le formulaire de rappel", async () => {
    await visit("/?utm_source=exemple&objectif=mobilite&metier=taxi&departement=92#rappel");
    expect(dialog()).toHaveTextContent("Mobilité Taxi");
    expect(dialog()).toHaveTextContent("Hauts-de-Seine · 92");
    expect(inDialog().getAllByRole("textbox")).toHaveLength(4);
  });

  it("préserve le prix réel du cours à distance sans le confondre avec l’abonnement Campus", async () => {
    await visit("/", [{ ...february, price_override: 870, web_mode: "distance" }]);
    expect(document.getElementById("formules")).not.toHaveTextContent("870 €");
    fireEvent.click(screen.getByRole("button", { name: /Demander une place · À distance/ }));
    expect(dialog()).toHaveTextContent("À distance");
    expect(dialog()).toHaveTextContent("870 €");
    expect(dialog()).not.toHaveTextContent("596 €");
    expect(window.location.search).toContain("rythme=distance");
  });
});
