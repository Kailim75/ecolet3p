import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { siteLeadMode } from "@/lib/sitePreview";
import Contact from "@/pages/Contact";
import PreRegistrationForm from "@/components/formations/PreRegistrationForm";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import QuoteRequestModal from "@/components/quote/QuoteRequestModal";
import LeadCaptureForm from "@/components/simulator/LeadCaptureForm";
import DrivingPlanner from "@/components/resultats/DrivingPlanner";
import AppointmentForm from "@/components/appointments/AppointmentForm";
import BlogArticle from "@/pages/BlogArticle";

const mocks = vi.hoisted(() => ({
  track: vi.fn(), insert: vi.fn(), invoke: vi.fn(), formSubmit: vi.fn(),
  toastSuccess: vi.fn(), toastError: vi.fn(),
  sessionsData: [] as unknown[],
  sessionsQuery: vi.fn(), toast: vi.fn(),
  lastRows: [] as { id: string; notes?: string | null }[],
}));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock("@/lib/trackConversion", () => ({ trackLeadConversion: mocks.track }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      insert: mocks.insert,
      // La requête publique enchaîne ses filtres puis est attendue ; les horaires
      // historiques (« id, notes ») sont relus à part pour les seules lignes manuelles.
      select: (columns?: string) => {
        const run = () => columns === "id, notes"
          ? Promise.resolve({ data: mocks.lastRows.map(({ id, notes }) => ({ id, notes: notes ?? null })), error: null })
          : Promise.resolve().then(() => mocks.sessionsQuery()).then((result: { data?: unknown[] | null }) => {
              mocks.lastRows = (result?.data ?? []) as { id: string; notes?: string | null }[];
              return result;
            });
        const query = {
          eq: () => query, gte: () => query, in: () => query, is: () => query, limit: () => query, order: () => query,
          then: (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) => run().then(resolve, reject),
        };
        return query;
      },
    }),
    functions: { invoke: mocks.invoke },
  },
}));
vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, title: string) => title,
}));
vi.mock("@/components/seo/SeoH1Text", () => ({ default: () => null }));
vi.mock("@/components/home/TrustBar", () => ({ default: () => null }));
vi.mock("@/components/newsletter/NewsletterForm", () => ({ default: () => null }));
vi.mock("@/components/ui/OptimizedImage", () => ({ default: () => null }));
vi.mock("@/data/blogArticles", () => ({
  getArticleBySlug: () => ({
    slug: "test-guide", title: "Test guide", content: "Premier paragraphe.\n\nDeuxième paragraphe.\n\nTroisième paragraphe.\n\nDernier paragraphe.",
    publishDate: "2026-10-31", category: "Taxi", image: "/test.jpg", author: "ÉCOLE T3P", excerpt: "Test", metaDescription: "Test", readTime: "2 min",
  }),
  getRelatedArticles: () => [],
}));
vi.mock("@/lib/analytics", () => ({ analytics: { trackFormSubmission: mocks.formSubmit, trackCTAClick: vi.fn() } }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }), toast: mocks.toast }));
vi.mock("@/components/ui/calendar", () => ({
  Calendar: ({ onSelect }: { onSelect: (date: Date) => void }) =>
    <button type="button" onClick={() => onSelect(new Date("2027-01-11T12:00:00"))}>11 janvier 2027</button>,
}));

function insertResult(error: object | null) {
  const result = { data: { id: "test-lead" }, error };
  const pending = Promise.resolve(result);
  return Object.assign(pending, { select: () => ({ single: () => pending }) });
}
function fill(placeholder: string, value: string) {
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
}
function fillPerson() {
  fill("Jean", "Test");
  fill("Dupont", "Conversion");
  fill("jean@email.com", "test@example.com");
  fill("06 12 34 56 78", "0612345678");
}

const simulation = {
  inputs: { profession: "vtc" as const, hoursPerDay: 8, daysPerWeek: 5, avgFare: 25, ridesPerHour: 2 },
  results: { monthlyRevenue: 8660, monthlyCharges: 5975.4, monthlyNet: 2684.6, dailyNet: 124 },
};

function fillField(name: string | RegExp, value: string) {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

function fillContact() {
  fillField(/^Prénom/, "Test");
  fillField(/^Nom/, "Conversion");
  fillField(/^Adresse e-mail/, "test@example.com");
  fillField(/^Téléphone/, "0639980012");
}

function fillRegistration(renewal = false) {
  fillContact();
  fillField("Adresse postale", "12 rue des Essais");
  fillField("Code postal", "01230");
  fillField("Ville", "Ville fictive");
  if (renewal) fillField("Numéro de carte professionnelle", "075AB000123");
}

function submitContact() {
  fillContact();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Envoyer ma demande" }));
}

const fcoSession = {
  id: "fco-vtc-2026-11-30", start_date: "2026-11-30", end_date: "2026-12-01",
  start_time: "09:30:00", end_time: "17:30:00",
  max_participants: 10, current_participants: 0, price_override: null, location: "3 rue Corneille, 92120 Montrouge",
  web_title: null, web_schedule: null, web_mode: null,
  notes: "Chaque jour : 09:30–12:30 puis 13:30–17:30 (pause 12:30–13:30). 14 heures au total.",
  formations: { title: "Formation Continue VTC (FCO)", category: "continue-vtc", price: 170 },
};
const taxiSession = {
  ...fcoSession, id: "taxi-journee", start_date: "2027-02-15", end_date: "2027-02-19",
  source_id: "campus-taxi-journee", web_duration_hours: 35,
  notes: null, formations: { title: "Formation Taxi", category: "taxi", price: 990 },
};

async function chooseSession(period: RegExp) {
  const button = await screen.findByRole("button", { name: period });
  expect(button).toHaveTextContent("Demander une place");
  fireEvent.click(button);
  expect(mocks.track).not.toHaveBeenCalled();
}

function requestPlace() {
  fireEvent.click(screen.getByRole("button", { name: "Demander une place" }));
}

async function openDatesRequest() {
  fireEvent.click(await screen.findByRole("button", { name: "Recevoir les prochaines dates" }));
  expect(screen.getByText("Renouvellement VTC")).toBeInTheDocument();
  expect(screen.queryByLabelText(/Rythme souhaité/)).not.toBeInTheDocument();
  expect(mocks.insert).not.toHaveBeenCalled();
  expect(mocks.track).not.toHaveBeenCalled();
  fillContact();
  return screen.getByRole("button", { name: "Recevoir les dates" });
}

async function expectSaved() {
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(mocks.insert).toHaveBeenCalledTimes(1);
  expect(mocks.track).toHaveBeenCalledTimes(1);
  expect(mocks.formSubmit).toHaveBeenCalledTimes(1);
  // Les préinscriptions utilisent la file serveur. Aucun second envoi par le navigateur.
  expect(mocks.invoke).not.toHaveBeenCalled();
}

// Le filtre local reçoit l'identifiant écrit et les indices de test. La balise elle-même
// est vérifiée dans trackConversion.test.ts, sans envoyer ces coordonnées à Google.
function expectLocalFilter(phone: string) {
  const { id } = mocks.insert.mock.calls[0][0];
  expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i);
  expect(mocks.track).toHaveBeenCalledWith(id, {
    firstName: "Test", lastName: "Conversion", email: "test@example.com", phone,
  });
}

describe("successful saved requests only", () => {
  beforeEach(() => {
    // Exercer le parcours du site public à date fixe, avec stockage et réseau entièrement simulés.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-20T12:00:00Z"));
    vi.stubEnv("PROD", true);
    vi.stubEnv("MODE", "production");
    vi.stubEnv("VITE_CRM_LEADS_MODE", undefined);
    vi.stubEnv("VITE_SUPABASE_URL", undefined);
    vi.stubGlobal("location", new URL("https://ecolet3p.fr/"));
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
    expect(siteLeadMode()).toBe("live");
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    mocks.track.mockReset(); mocks.insert.mockReset(); mocks.invoke.mockReset(); mocks.formSubmit.mockReset();
    mocks.toastSuccess.mockReset(); mocks.toastError.mockReset();
    mocks.sessionsData = [];
    mocks.lastRows = [];
    mocks.sessionsQuery.mockReset(); mocks.toast.mockReset();
    mocks.sessionsQuery.mockImplementation(() => Promise.resolve({ data: mocks.sessionsData, error: null }));
    mocks.invoke.mockResolvedValue({ data: {}, error: null });
  });
  afterEach(() => {
    cleanup();
    const network = fetch;
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    expect(network).not.toHaveBeenCalled();
  });

  for (const failed of [false, true]) {
    const name = failed ? "does not count failed persistence" : "counts successful persistence once";
    it(`contact request ${name}`, async () => {
      mocks.insert.mockReturnValue(insertResult(failed ? { message: "failure" } : null));
      render(<MemoryRouter><Contact /></MemoryRouter>);
      expect(mocks.track).not.toHaveBeenCalled();
      submitContact();
      await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(1));
      if (!failed) await screen.findByText("Demande envoyée avec succès");
      expect(mocks.track).toHaveBeenCalledTimes(failed ? 0 : 1);
      if (!failed) expectLocalFilter("0639980012");
      expect(mocks.formSubmit).toHaveBeenCalledTimes(failed ? 0 : 1);
    });
    it(`quote request ${name}`, async () => {
      mocks.insert.mockReturnValue(insertResult(failed ? { message: "failure" } : null));
      render(<QuoteRequestModal isOpen onClose={vi.fn()} preselectedFormation="taxi" />);
      expect(mocks.track).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
      await screen.findByPlaceholderText("Jean");
      fillPerson();
      fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
      const send = await screen.findByRole("button", { name: /^Envoyer$/ });
      fireEvent.click(send);
      await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(1));
      if (!failed) await screen.findByText("Demande envoyée !");
      expect(mocks.track).toHaveBeenCalledTimes(failed ? 0 : 1);
      if (!failed) expectLocalFilter("0612345678");
      expect(mocks.formSubmit).toHaveBeenCalledTimes(failed ? 0 : 1);
    });
    it(`appointment request ${name}`, async () => {
      mocks.insert.mockReturnValue(insertResult(failed ? { message: "failure" } : null));
      render(<AppointmentForm />);
      expect(mocks.track).not.toHaveBeenCalled();
      fill("Jean", "Test"); fill("Dupont", "Conversion"); fill("jean.dupont@email.com", "test@example.com");
      fillField(/^Téléphone/, "0639980012");
      fireEvent.click(screen.getAllByRole("combobox")[0]);
      fireEvent.click(await screen.findByRole("option", { name: "Formation VTC" }));
      fireEvent.click(screen.getByRole("button", { name: /Choisir une date/ }));
      fireEvent.click(screen.getByRole("button", { name: "11 janvier 2027" }));
      fireEvent.click(screen.getAllByRole("combobox")[1]);
      fireEvent.click(await screen.findByRole("option", { name: "09:00" }));
      fireEvent.submit(document.querySelector("form") as HTMLFormElement);
      await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(1));
      if (!failed) await screen.findByText("Demande envoyée !");
      expect(mocks.track).toHaveBeenCalledTimes(failed ? 0 : 1);
      expect(mocks.invoke).toHaveBeenCalledTimes(failed ? 0 : 1);
      if (!failed) {
        expect(mocks.invoke).toHaveBeenCalledWith("notify-new-appointment", { body: {
          firstName: "Test", lastName: "Conversion", email: "test@example.com",
          formationChoice: "Formation VTC", appointmentDate: "2027-01-11", appointmentTime: "09:00",
        } });
        expectLocalFilter("0639980012");
      }
    });
    for (const form of ["standard", "step"]) {
      it(`${form} pre-registration ${name}`, async () => {
        mocks.sessionsData = [taxiSession];
        mocks.insert.mockReturnValue(insertResult(failed ? { message: "failure" } : null));
        render(form === "standard"
          ? <PreRegistrationForm isOpen onClose={vi.fn()} formationTitle="Taxi" formationDuration="Journée" />
          : <StepPreRegistrationForm isOpen onClose={vi.fn()} defaultFormation="taxi" />);
        await chooseSession(/19 février 2027/);
        fillRegistration();
        requestPlace();
        if (failed) {
          expect(await screen.findByRole("alert")).toHaveTextContent(/Enregistrement non confirmé/);
          expect(mocks.track).not.toHaveBeenCalled();
          expect(mocks.formSubmit).not.toHaveBeenCalled();
          expect(mocks.invoke).not.toHaveBeenCalled();
        } else {
          await expectSaved();
        }
        expect(mocks.insert).toHaveBeenCalledTimes(1);
        expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
          session_id: taxiSession.id, formation_title: "TAXI", formation_duration: "Demander une place",
          message: expect.stringMatching(/Première carte Taxi · En journée/),
        }));
      });
    }
    it(`simulator lead ${name}`, async () => {
      mocks.insert.mockReturnValue(insertResult(failed ? { message: "failure" } : null));
      const onSuccess = vi.fn();
      render(<LeadCaptureForm {...simulation} onSuccess={onSuccess} />);
      expect(mocks.track).not.toHaveBeenCalled();
      fill("Prénom *", "Test"); fill("Nom *", "Conversion"); fill("Email *", "test@example.com"); fill("Téléphone *", "0612345678");
      fireEvent.submit(document.querySelector("form") as HTMLFormElement);
      await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(failed ? 0 : 1));
      expect(mocks.track).toHaveBeenCalledTimes(failed ? 0 : 1);
      if (!failed) expectLocalFilter("0612345678");
      expect(mocks.formSubmit).toHaveBeenCalledTimes(failed ? 0 : 1);
    });
  }
  it("reuses the contact ID after a failed attempt and renews it for a new request", async () => {
    mocks.insert.mockReturnValueOnce(insertResult({ message: "offline" })).mockReturnValue(insertResult(null));
    render(<MemoryRouter><Contact /></MemoryRouter>);
    submitContact();
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" })));
    expect(mocks.track).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Envoyer ma demande" }));
    await screen.findByText("Demande envoyée avec succès");
    const firstId = mocks.insert.mock.calls[0][0].id;
    expect(mocks.insert.mock.calls[1][0].id).toBe(firstId);
    expect(mocks.track).toHaveBeenCalledTimes(1);
    expectLocalFilter("0639980012");
    fireEvent.click(screen.getByRole("button", { name: "Envoyer une autre demande" }));
    submitContact();
    await screen.findByText("Demande envoyée avec succès");
    const secondId = mocks.insert.mock.calls[2][0].id;
    expect(secondId).not.toBe(firstId);
    expect(mocks.track.mock.calls.map(([id]) => id)).toEqual([firstId, secondId]);
  });

  it("keeps the same ID for a quote schema fallback and reports only the successful save", async () => {
    mocks.insert.mockReturnValueOnce(insertResult({ code: "PGRST204" })).mockReturnValue(insertResult(null));
    render(<QuoteRequestModal isOpen onClose={vi.fn()} preselectedFormation="vtc" />);
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    await screen.findByPlaceholderText("Jean");
    fillPerson();
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^Envoyer$/ }));
    await screen.findByText("Demande envoyée !");
    expect(mocks.insert).toHaveBeenCalledTimes(2);
    expect(mocks.insert.mock.calls[1][0].id).toBe(mocks.insert.mock.calls[0][0].id);
    expect(mocks.track).toHaveBeenCalledTimes(1);
    expectLocalFilter("0612345678");
    expect(mocks.formSubmit).toHaveBeenCalledTimes(1);
  });

  const fcoProps = {
    isOpen: true,
    onClose: vi.fn(),
    defaultFormation: "Formation Continue VTC (FCO)",
    continueMode: true,
    category: "continue-vtc",
    formationTitle: "Formation Continue VTC (FCO)",
    formationSummary: "14h · 2 jours · 170€ TTC",
  };

  it("FCO without sessions keeps the renewal identity and permits an alert without a preferred month", async () => {
    mocks.insert.mockReturnValue(insertResult(null));
    render(<StepPreRegistrationForm {...fcoProps} />);
    await screen.findByText(/Aucune date publiée/);
    expect(screen.getByText(fcoProps.formationTitle)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Demander une place/ })).not.toBeInTheDocument();
    const send = await openDatesRequest();
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    expect(screen.getByLabelText(/Mois souhaité/)).toHaveValue("");
    expect(screen.queryByLabelText(/Rythme souhaité/)).not.toBeInTheDocument();
    fireEvent.click(send);
    await expectSaved();
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      formation_title: "Formation continue VTC",
      formation_duration: "Recevoir les dates · Prochaine session",
      session_id: null,
    }));
  });

  it("FCO failure never counts a conversion", async () => {
    mocks.insert.mockReturnValue(insertResult({ message: "failure" }));
    render(<StepPreRegistrationForm {...fcoProps} />);
    fireEvent.click(await openDatesRequest());
    expect(await screen.findByRole("alert")).toHaveTextContent(/Enregistrement non confirmé/);
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.track).not.toHaveBeenCalled();
    expect(mocks.formSubmit).not.toHaveBeenCalled();
  });

  it("FCO double-click submits only once", async () => {
    mocks.insert.mockReturnValue(insertResult(null));
    render(<StepPreRegistrationForm {...fcoProps} />);
    const send = await openDatesRequest();
    fireEvent.click(send);
    fireEvent.click(send);
    await expectSaved();
  });

  it("FCO with a selected session persists its id, dates and professional details", async () => {
    const row = { ...fcoSession, id: "fco-session-1", start_date: "2027-03-09", end_date: "2027-03-10", notes: null };
    mocks.sessionsData = [row];
    mocks.insert.mockReturnValue(insertResult(null));
    render(<StepPreRegistrationForm {...fcoProps} />);
    await chooseSession(/10 mars 2027/);
    fillRegistration(true);
    requestPlace();
    await expectSaved();
    expect(mocks.sessionsQuery).toHaveBeenCalledTimes(2);
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      formation_title: "Formation continue VTC",
      formation_duration: "Demander une place",
      session_id: row.id,
    }));
    const { message } = mocks.insert.mock.calls[0][0];
    expect(message).toContain("Renouvellement VTC · 14 h");
    expect(message).toContain("du 9 au 10 mars 2027");
    expect(message).toContain("Adresse postale : 12 rue des Essais\nCode postal : 01230\nVille : Ville fictive");
    expect(message).toContain("Numéro de carte professionnelle : 075AB000123");
    expect(message).toMatch(/Prix affiché 170\s€/);
  });

  it("FCO VTC 30 nov–1 déc shows the venue and persists both hourly ranges copied by the database from legacy notes", async () => {
    const notes = "9h30 – 12h30 et 13h30 – 17h30";
    mocks.sessionsData = [{ ...fcoSession, web_schedule: notes }];
    mocks.insert.mockReturnValue(insertResult(null));
    render(<StepPreRegistrationForm {...fcoProps} />);
    const session = await screen.findByRole("button", { name: /décembre 2026/ });
    expect(session).toHaveTextContent(notes);
    expect(session).toHaveTextContent(fcoSession.location);
    expect(session).not.toHaveTextContent("09:30 – 17:30");
    fireEvent.click(session);
    fillRegistration(true);
    requestPlace();
    await expectSaved();
    const row = mocks.insert.mock.calls[0][0];
    expect(row.session_id).toBe(fcoSession.id);
    expect(row.formation_title).toBe("Formation continue VTC");
    expect(row.message).toContain("30 novembre");
    expect(row.message).toContain("1 décembre 2026");
    expect(row.message).toMatch(/170\s€/);
    expect(row.message).toContain(notes);
  });

  it("blocks progress while loading and opens registration only for an explicit session choice", async () => {
    let resolveQuery: (result: unknown) => void = () => {};
    mocks.sessionsQuery.mockReturnValue(new Promise((resolve) => { resolveQuery = resolve; }));
    render(<StepPreRegistrationForm {...fcoProps} />);
    expect(screen.getByRole("status")).toHaveTextContent("Chargement des sessions");
    expect(screen.queryByText(/Aucune date publiée/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Recevoir les prochaines dates|Demander une place/ })).toBeNull();
    resolveQuery({ data: [fcoSession], error: null });
    const button = await screen.findByRole("button", { name: /décembre 2026/ });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(button).not.toHaveTextContent(fcoSession.notes);
    expect(mocks.insert).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(screen.getByRole("textbox", { name: "Nom" })).toBeRequired();
    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("allows an explicit FCO dates request instead of a published session", async () => {
    mocks.sessionsData = [fcoSession];
    mocks.insert.mockReturnValue(insertResult(null));
    render(<StepPreRegistrationForm {...fcoProps} />);
    await screen.findByRole("button", { name: /décembre 2026/ });
    fireEvent.click(await openDatesRequest());
    await expectSaved();
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      session_id: null,
      formation_duration: "Recevoir les dates · Prochaine session",
    }));
  });

  it("distinguishes a load failure from no sessions and retries without an automatic request", async () => {
    mocks.sessionsQuery.mockResolvedValueOnce({ data: null, error: { message: "Unavailable" } })
      .mockResolvedValueOnce({ data: [fcoSession], error: null });
    render(<StepPreRegistrationForm {...fcoProps} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Le calendrier est indisponible");
    expect(screen.queryByText(/Aucune date publiée/)).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    await screen.findByRole("button", { name: /décembre 2026/ });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("offers an explicit dates request after a rejected session query", async () => {
    mocks.sessionsQuery.mockRejectedValue(new Error("Offline"));
    mocks.insert.mockReturnValue(insertResult(null));
    render(<StepPreRegistrationForm {...fcoProps} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Le calendrier est indisponible");
    fireEvent.click(await openDatesRequest());
    await expectSaved();
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      session_id: null,
      formation_title: "Formation continue VTC",
      formation_duration: "Recevoir les dates · Prochaine session",
    }));
  });

  it("revalidates the session at submission when the formation changes", async () => {
    mocks.sessionsData = [fcoSession];
    render(<StepPreRegistrationForm {...fcoProps} />);
    await chooseSession(/décembre 2026/);
    fillRegistration(true);
    mocks.sessionsData = [{ ...fcoSession, formations: { ...fcoSession.formations, category: "continue-taxi" } }];
    requestPlace();
    expect(await screen.findByRole("alert")).toHaveTextContent(/plus disponible aux mêmes conditions/);
    expect(mocks.sessionsQuery).toHaveBeenCalledTimes(2);
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.track).not.toHaveBeenCalled();
  });

  for (const failure of ["notification", "conversion", "analytics"]) {
    it(`keeps a saved request successful after optional ${failure} failure and simultaneous clicks`, async () => {
      let resolveInsert: (result: unknown) => void = () => {};
      mocks.insert.mockReturnValue(new Promise((resolve) => { resolveInsert = resolve; }));
      if (failure === "notification") {
        // Le formulaire contact envoie encore une notification après enregistrement.
        mocks.invoke.mockRejectedValue(new Error("Email unavailable"));
        render(<MemoryRouter><Contact /></MemoryRouter>);
        submitContact();
        fireEvent.submit(screen.getByRole("checkbox").closest("form")!);
      } else {
        if (failure === "conversion") mocks.track.mockImplementation(() => { throw new Error("Tracker unavailable"); });
        if (failure === "analytics") mocks.formSubmit.mockImplementation(() => { throw new Error("Analytics unavailable"); });
        render(<StepPreRegistrationForm {...fcoProps} />);
        const send = await openDatesRequest();
        fireEvent.click(send);
        fireEvent.submit(send.closest("form")!);
      }
      await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(1));
      expect(mocks.track).not.toHaveBeenCalled();
      resolveInsert({ error: null });
      if (failure === "notification") {
        await screen.findByText("Demande envoyée avec succès");
        expect(mocks.invoke).toHaveBeenCalledOnce();
      } else {
        await expectSaved();
      }
      expect(mocks.insert).toHaveBeenCalledTimes(1);
      expect(mocks.track).toHaveBeenCalledTimes(1);
      expect(mocks.formSubmit).toHaveBeenCalledTimes(1);
      expect(mocks.toast).not.toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
    });
  }

  it("invalid pre-registration never inserts or counts", async () => {
    mocks.sessionsData = [taxiSession];
    render(<PreRegistrationForm isOpen onClose={vi.fn()} formationTitle="Taxi" formationDuration="Journée" />);
    await chooseSession(/19 février 2027/);
    requestPlace();
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.track).not.toHaveBeenCalled();
  });
  it("simulator lead refuses an email without extension or a 2-digit phone", async () => {
    mocks.insert.mockReturnValue(insertResult(null));
    render(<LeadCaptureForm {...simulation} onSuccess={vi.fn()} />);
    fill("Prénom *", "Test"); fill("Nom *", "Conversion"); fill("Email *", "audit.test@example"); fill("Téléphone *", "12");
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
    expect(await screen.findByText("L'email n'est pas valide")).toBeInTheDocument();
    expect(screen.getByText("Le numéro de téléphone n'est pas valide")).toBeInTheDocument();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.track).not.toHaveBeenCalled();
    expect(mocks.formSubmit).not.toHaveBeenCalled();
  });
  it("quote request notifies the centre in the format the function expects, message included", async () => {
    mocks.insert.mockReturnValue(insertResult(null));
    render(<QuoteRequestModal isOpen onClose={vi.fn()} preselectedFormation="vtc" />);
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    await screen.findByPlaceholderText("Jean");
    fillPerson();
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    fireEvent.change(await screen.findByPlaceholderText(/Questions, disponibilités/), { target: { value: "Plutôt le soir" } });
    fireEvent.click(screen.getByRole("button", { name: /^Envoyer$/ }));
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledTimes(1));
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ formation_title: "VTC", formation_duration: "Devis demandé", message: "Plutôt le soir" }));
    expect(mocks.invoke).toHaveBeenCalledWith("notify-contact-request", {
      body: {
        record: {
          full_name: "Test Conversion",
          email: "test@example.com",
          phone: "0612345678",
          formation: "vtc",
          message: "Demande de devis — Plutôt le soir",
        },
      },
    });
  });
  it("quote request ignores an unknown preselected formation", () => {
    render(<QuoteRequestModal isOpen onClose={vi.fn()} preselectedFormation="t3p" />);
    expect(screen.getByRole("button", { name: /Suivant/ })).toBeDisabled();
  });
  it("quote request refuses a phone that is not a French number", async () => {
    render(<QuoteRequestModal isOpen onClose={vi.fn()} preselectedFormation="taxi" />);
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    await screen.findByPlaceholderText("Jean");
    fill("Jean", "Test"); fill("Dupont", "Conversion"); fill("jean@email.com", "test@example.com");
    fill("06 12 34 56 78", "abcdefghij");
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^Envoyer$/ }));
    expect(await screen.findByText("Numéro français invalide")).toBeInTheDocument();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("notification failure does not lose a successfully saved lead", async () => {
    mocks.insert.mockReturnValue(insertResult(null));
    mocks.invoke.mockRejectedValue(new Error("Email unavailable"));
    render(<QuoteRequestModal isOpen onClose={vi.fn()} preselectedFormation="vtc" />);
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    await screen.findByPlaceholderText("Jean");
    fillPerson();
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^Envoyer$/ }));
    await screen.findByText("Demande envoyée !");
    expect(mocks.insert).toHaveBeenCalledOnce();
    expect(mocks.invoke).toHaveBeenCalledOnce();
    expect(mocks.track).toHaveBeenCalledTimes(1);
  });
  for (const status of ["booked", "full", "already_booked", "error"]) {
    it(`driving booking never counts a lead conversion (${status})`, async () => {
      const slot = { id: "slot", starts_at: "2027-01-11T10:00:00Z", duration_minutes: 60, location: "Montrouge", remaining: 1 };
      mocks.invoke.mockResolvedValueOnce({ data: { status: "ok", slots: [slot], bookings: [] } })
        .mockResolvedValueOnce({ data: { status } });
      const sessionToken = "9".repeat(64);
      const onExpired = vi.fn();
      render(<DrivingPlanner sessionToken={sessionToken} onExpired={onExpired} />);
      fireEvent.click(await screen.findByRole("button", { name: /11:00/ }));
      expect(mocks.track).not.toHaveBeenCalled();
      fireEvent.change(screen.getByLabelText(/Téléphone/), { target: { value: "0612345678" } });
      expect(screen.getByRole("button", { name: /Confirmer ma réservation/ })).toBeDisabled();
      fireEvent.click(screen.getByRole("checkbox", { name: /réservation est définitive/ }));
      fireEvent.click(screen.getByRole("button", { name: /Confirmer ma réservation/ }));
      await waitFor(() => expect(mocks.invoke).toHaveBeenCalledTimes(2));
      expect(await screen.findByRole("status")).toBeVisible();
      expect(mocks.invoke).toHaveBeenNthCalledWith(1, "driving-booking", { body: { action: "list", sessionToken } });
      expect(mocks.invoke).toHaveBeenNthCalledWith(2, "driving-booking", {
        body: { action: "book", slotId: slot.id, phone: "0612345678", sessionToken },
      });
      expect(onExpired).not.toHaveBeenCalled();
      expect(mocks.track).not.toHaveBeenCalled();
    });
  }
  it("a successfully saved blog guide request never counts a lead conversion", async () => {
    mocks.invoke.mockResolvedValueOnce({ data: { success: true, sent: true }, error: null });
    mocks.insert.mockReturnValue(insertResult(null));
    render(<MemoryRouter initialEntries={["/blog/test-guide"]}><Routes><Route path="/blog/:slug" element={<BlogArticle />} /></Routes></MemoryRouter>);
    expect(mocks.track).not.toHaveBeenCalled();
    fill("Votre email", "guide-test@example.com");
    const input = screen.getByPlaceholderText("Votre email");
    const form = input.closest("form");
    if (!form) throw new Error("Guide request form missing");
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("send-lead-magnet-guide", {
      body: { email: "guide-test@example.com", source: "blog-lead-magnet-test-guide" },
    }));
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.track).not.toHaveBeenCalled();
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledWith(expect.stringMatching(/Guide envoyé/)));
  });
  it("a failed guide sending shows an error with the phone number, never « Guide envoyé »", async () => {
    mocks.insert.mockReturnValue(insertResult(null));
    mocks.invoke.mockResolvedValue({ data: null, error: { message: "Edge function returned 500" } });
    render(<MemoryRouter initialEntries={["/blog/test-guide"]}><Routes><Route path="/blog/:slug" element={<BlogArticle />} /></Routes></MemoryRouter>);
    fill("Votre email", "guide-test@example.com");
    const form = screen.getByPlaceholderText("Votre email").closest("form");
    if (!form) throw new Error("Guide request form missing");
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith(expect.stringMatching(/01 88 75 05 55/)));
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(screen.getByText(/vous êtes inscrit\(e\) à notre newsletter/)).toBeInTheDocument();
  });
});
