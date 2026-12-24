import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchPublicSessions, isSameOffer, legacyHours, publicHours, publicLocation, publicPrice,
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

  it("ne présente ni une erreur ni les dates d’un autre métier comme un planning valide", async () => {
    for (const response of [new Response("", { status: 503 }), Response.json([fco]), Response.json({})]) {
      mockListing(response);
      await expect(fetchPublicSessions({ category: "continue-taxi" })).rejects.toThrow("Planning");
    }
  });
});
