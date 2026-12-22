import { describe, expect, it } from "vitest";
import { examHeaders, readExamBody } from "../../supabase/functions/_shared/examRequest";

const request = (body: string, type = "application/json", headers = {}) =>
  new Request("https://test.invalid/", { method: "POST", body, headers: { "content-type": type, ...headers } });

describe("Accès élève, filtrage en amont", () => {
  it.each(["https://www.ecolet3p.fr", "https://ecolet3p.fr"])("accepte le site %s", origin => {
    const headers = examHeaders(request("{}", "application/json", { origin }));
    expect(headers).toMatchObject({ "Access-Control-Allow-Origin": origin, "Cache-Control": "no-store" });
  });

  it.each(["null", "http://localhost:5173", "https://preview--ecolet3p.lovable.app", "https://test.invalid"])(
    "écarte l’origine %s avant tout traitement", origin => {
      const refusal = examHeaders(request("{}", "application/json", { origin })) as Response;
      expect(refusal.status).toBe(403);
      expect(refusal.headers.has("access-control-allow-origin")).toBe(false);
    },
  );

  it("autorise la pré-vérification du navigateur sans exposer de données", async () => {
    const result = examHeaders(new Request("https://test.invalid/", {
      method: "OPTIONS", headers: { origin: "https://ecolet3p.fr" },
    })) as Response;
    expect(result.status).toBe(204);
    expect(await result.text()).toBe("");
  });

  it("refuse la lecture par GET", () => {
    expect(examHeaders(new Request("https://test.invalid/"))).toMatchObject({ status: 405 });
  });

  it.each(["", "{", "null", "1", "[]", JSON.stringify({ value: "à".repeat(2050) })])(
    "refuse une entrée invalide ou trop grande %#", async value => {
      expect(await readExamBody(request(value))).toBeNull();
    },
  );

  it("accepte un petit objet JSON et son type avec charset", async () => {
    expect(await readExamBody(request('{"action":"list"}', "application/json; charset=utf-8"))).toEqual({ action: "list" });
  });

  it("refuse un type inattendu ou une taille déclarée excessive", async () => {
    expect(await readExamBody(request("{}", "text/plain"))).toBeNull();
    expect(await readExamBody(request("{}", "application/json", { "content-length": "5000" }))).toBeNull();
  });
});
