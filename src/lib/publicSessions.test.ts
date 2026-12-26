import { afterEach, describe, expect, it, vi } from "vitest";
import {
  courseDuration, fetchPublicSessions, isSameOffer, legacyHours, publicHours, publicLocation, publicPrice,
  publicTitle, spotsLeft, type PublicSession,
} from "./publicSessions";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

const fco: PublicSession = {
  id: "session-a", start_date: "2027-01-21", end_date: "2027-01-22",
  start_time: "09:30:00", end_time: "17:30:00",
  max_participants: 10, current_participants: 2, price_override: 170,
  location: "Montrouge", web_mode: "sur_place", web_title: "Formation continue VTC",
  web_schedule: "9h30–12h30 et 13h30–17h30",
  formations: { category: "continue-vtc", title: "Formation VTC", price: 250 },
};

describe("Sessions publiques", () => {
  it("affiche le total du soir et conserve la durée brute de Campus pour la relecture", () => {
    const evening = {
      ...fco, start_date: "2027-02-08", end_date: "2027-02-19", start_time: "18:00:00",
      end_time: "21:30:00", web_duration_hours: 40, price_override: 990, web_schedule: "18:00 – 21:30",
      formations: { ...fco.formations, category: "vtc" },
    };
    for (const hours of [null, 40, 41]) {
      expect(courseDuration({ ...evening, web_duration_hours: hours })).toBe("41 h au total");
    }
    expect(courseDuration({ ...evening, end_date: "2027-02-17" })).toBeUndefined();
    expect(courseDuration({ ...evening, web_duration_hours: 20 })).toBeUndefined();
    expect(courseDuration({ ...evening, start_time: "09:30:00", end_time: "16:30:00", web_duration_hours: 30 })).toBe("30 h");
    expect(isSameOffer(evening, { ...evening, web_duration_hours: 35 })).toBe(false);
  });

  it("avant migration, ne reprend les 30 h de février que pour les horaires VTC vérifiés", () => {
    const day = {
      ...fco, source_id: "campus", price_override: 990, start_date: "2027-02-15", end_date: "2027-02-19",
      end_time: "16:30:00", web_schedule: "09:30 – 12:30 et 13:30 – 16:30",
      formations: { ...fco.formations, category: "vtc" },
    };
    expect(courseDuration(day)).toBe("30 h");
    for (const change of [{ end_date: "2027-02-20" }, { web_schedule: "09:30 – 16:30" },
      { web_mode: "distance" }, { source_id: null }, { web_duration_hours: null }]) {
      expect(courseDuration({ ...day, ...change })).toBeUndefined();
    }
    expect(courseDuration({ ...day, web_duration_hours: 28 })).toBe("28 h");
    const mobility = { ...fco, price_override: 440, formations: { ...fco.formations, category: "mobilite-taxi" } };
    expect(courseDuration(mobility)).toBeUndefined();
    expect(courseDuration(mobility, "75")).toBe("35 h");
    expect(courseDuration(mobility, "92")).toBe("14 h");
  });

  it("affiche les conditions de la session avant celles du catalogue", () => {
    expect(publicTitle(fco)).toBe("Formation continue VTC");
    expect(publicPrice(fco)).toMatch(/^170\s*€/);
    expect(publicPrice({ ...fco, price_override: null })).toMatch(/^250\s*€/);
    expect(publicPrice({ ...fco, price_override: 0 })).toMatch(/^0\s*€/);
    expect(publicHours(fco)).toBe(fco.web_schedule);
    expect(publicLocation({ ...fco, web_mode: "distance" })).toBe("À distance");
    expect(spotsLeft(fco)).toBe(8);
    expect(spotsLeft({ ...fco, current_participants: 15 })).toBe(0);
  });

  it("ne reprend que des horaires des notes historiques", () => {
    expect(legacyHours(fco.web_schedule)).toBe(fco.web_schedule);
    expect(legacyHours("09:30 - 12:30 / 13:30 - 17:30")).toBe("09:30 - 12:30 / 13:30 - 17:30");
    expect(legacyHours("Contact interne · 9h30–12h30")).toBeNull();
    expect(legacyHours("9h30–12h30 · prévenir le formateur")).toBeNull();
    expect(legacyHours(null)).toBeNull();
  });

  it("n'accepte qu'une offre identique, à venir et disposant encore de places", () => {
    expect(isSameOffer(fco, { ...fco, current_participants: 9 })).toBe(true);
    expect(isSameOffer(fco, undefined)).toBe(false);
    for (const change of [
      { id: "session-b" }, { current_participants: 10 }, { price_override: 175 },
      { source_id: "autre-source" }, { web_duration_hours: 21 },
      { web_mode: "distance" }, { location: "Paris" }, { start_date: "2027-01-20" },
      { web_schedule: "10h30–17h30" }, { formations: { ...fco.formations, category: "vtc" } },
    ]) {
      expect(isSameOffer(fco, { ...fco, ...change })).toBe(false);
    }
  });
});

describe("Planning public sans ouverture de session utilisateur", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function mockListing(response: Response, key = "sb_publishable_example") {
    vi.stubEnv("VITE_SUPABASE_URL", "https://planning.example.org/");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", key);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetcher);
    return fetcher;
  }

  it("limite la lecture aux champs publics de la formation, dans l’ordre du calendrier", async () => {
    const fetcher = mockListing(Response.json([fco]));
    await expect(fetchPublicSessions({ category: "continue-vtc" })).resolves.toEqual([fco]);
    expect(fetcher).toHaveBeenCalledOnce();
    const [target, init] = fetcher.mock.calls[0];
    const url = new URL(String(target));
    expect(url.origin + url.pathname).toBe("https://planning.example.org/rest/v1/formation_sessions");
    expect(url.searchParams.get("formations.category")).toBe("eq.continue-vtc");
    expect(url.searchParams.get("formations.is_active")).toBe("eq.true");
    expect(url.searchParams.get("status")).toBe("eq.upcoming");
    expect(url.searchParams.get("start_date")).toMatch(/^gte\.\d{4}-\d{2}-\d{2}$/);
    expect(url.searchParams.get("order")).toBe("start_date.asc,start_time.asc,id.asc");
    expect(url.searchParams.get("select")).toContain("formations!inner(title,category,price)");
    expect(url.searchParams.get("select")).not.toMatch(/notes|\*|email/);
    expect(init).toMatchObject({ method: "GET", credentials: "omit", cache: "no-store" });
    expect(init?.headers).toEqual({ apikey: "sb_publishable_example" });
  });

  it("accepte une liste vide et la configuration anonyme historique", async () => {
    const fetcher = mockListing(Response.json([]), "eyJ.public.example");
    await expect(fetchPublicSessions({ category: "continue-taxi" })).resolves.toEqual([]);
    expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({ Authorization: "Bearer eyJ.public.example" });
  });

  it("filtre les dates initiales manuelles sur l’accueil, le catalogue et les fiches", async () => {
    const dates = ["vtc", "taxi", "vmdtr"].flatMap(category => {
      const session = { ...fco, formations: { ...fco.formations, category, price: 990 }, price_override: null };
      return [
        { ...session, id: category + "-ancien", source_id: null },
        { ...session, id: category + "-web", source_id: category + "-campus", web_duration_hours: 30 },
      ];
    });
    const expected = dates.filter(r => r.source_id);
    mockListing(Response.json([...dates, fco]));
    await expect(fetchPublicSessions({ catalogue: true })).resolves.toEqual([...expected, fco]);
    for (const row of expected) {
      const category = row.formations.category;
      mockListing(Response.json(dates.filter(d => d.formations.category === category)));
      await expect(fetchPublicSessions({ category })).resolves.toEqual([row]);
    }
  });

  it.each(["vtc", "taxi", "vmdtr"])("limite l'exception de janvier au soir validé pour %s, sans doublon", async category => {
    const evening = {
      ...fco, formations: { ...fco.formations, category, price: 990 }, price_override: null,
      source_id: null, start_date: "2027-01-11", end_date: "2027-01-22",
      start_time: "18:00:00", end_time: "21:30:00", location: "3 rue Corneille, 92120 Montrouge",
      web_mode: null, web_title: null, web_schedule: null,
    };
    const day = { ...evening, id: "jour", start_date: "2027-01-18", start_time: "09:30:00", end_time: "16:30:00" };
    mockListing(Response.json([day, evening]));
    await expect(fetchPublicSessions({ category })).resolves.toEqual([evening]);
    expect(courseDuration(evening)).toBe("41 h au total");
    for (const change of [
      { source_id: undefined }, { price_override: 950 }, { end_date: "2027-01-23" },
      { web_title: "Autre" }, { web_schedule: "19h00" }, { web_mode: "distance" },
      { location: "Paris" }, { end_time: "21:30:01" }, { start_time: "18:02:00" },
    ]) {
      mockListing(Response.json([{ ...evening, ...change }]));
      await expect(fetchPublicSessions({ category })).resolves.toEqual([]);
    }
    const other = { ...evening, id: "autre" };
    mockListing(Response.json([evening, other]));
    await expect(fetchPublicSessions({ catalogue: true })).resolves.toEqual([]);
    const campus = { ...other, source_id: "campus" };
    mockListing(Response.json([evening, campus]));
    await expect(fetchPublicSessions({ catalogue: true })).resolves.toEqual([campus]);
  });

  it("continue à exiger le lien Campus avant la migration des durées", async () => {
    const listing = { ...fco, formations: { ...fco.formations, category: "vtc" } };
    const session = { ...listing, id: "vtc-soir", source_id: "campus" };
    const fetcher = mockListing(Response.json([{ ...listing, source_id: null }, session]));
    fetcher.mockResolvedValueOnce(Response.json({
      code: "42703", message: "column formation_sessions.web_duration_hours does not exist",
    }, { status: 400 }));
    await expect(fetchPublicSessions({ category: "vtc" })).resolves.toEqual([session]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const selects = fetcher.mock.calls.map(([url]) => new URL(String(url)).searchParams.get("select"));
    expect(selects[0]).toContain("web_duration_hours");
    expect(selects[1]).not.toContain("web_duration_hours");
    expect(selects[1]).toContain("source_id");
  });

  it("ne contourne pas un refus d’accès à la durée", async () => {
    const fetcher = mockListing(Response.json({code:"42501",message:"web_duration_hours"}, {status:403}));
    await expect(fetchPublicSessions({ catalogue: true })).rejects.toThrow("Planning");
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it.each(["vtc", "taxi", "vmdtr"])("écarte les conditions non confirmées d’une passerelle %s en salle", async job => {
    const category = "passerelle-" + job;
    const standard = { ...fco, formations: { ...fco.formations, category }, price_override: 665, web_duration_hours: job === "taxi" ? 14 : 7 };
    const remote = { ...standard, id: "distance", web_mode: "distance", price_override: 396 };
    mockListing(Response.json([
      { ...standard, price_override: 668 }, { ...standard, price_override: 750 },
      { ...standard, web_duration_hours: job === "taxi" ? 7 : 14 }, standard, remote,
    ]));
    await expect(fetchPublicSessions({ category })).resolves.toEqual([standard, remote]);
  });

  it("garde la PMR à 290 € pour 14 h en salle", async () => {
    const standard = { ...fco, formations: { ...fco.formations, category: "tpmr" }, price_override: 290, web_duration_hours: 14 };
    mockListing(Response.json([
      { ...standard, price_override: 350 }, { ...standard, web_duration_hours: 7 },
      { ...standard, web_mode: "distance" }, standard,
    ]));
    await expect(fetchPublicSessions({ catalogue: true })).resolves.toEqual([standard]);
  });

  it("ne présente ni une erreur ni les dates d’un autre métier comme un planning valide", async () => {
    for (const response of [new Response("", { status: 503 }), Response.json([fco]), Response.json({})]) {
      mockListing(response);
      await expect(fetchPublicSessions({ category: "continue-taxi" })).rejects.toThrow("Planning");
    }
  });
});
