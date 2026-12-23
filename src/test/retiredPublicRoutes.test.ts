import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { describe, expect, it, vi } from "vitest";

type Handler = (request: Request) => Response | Promise<Response>;
const config = readFileSync("supabase/config.toml", "utf8");

// Exercer le vrai gestionnaire en mémoire, même après le contrôle de la passerelle.
// Les tests n'ont ni client Supabase, ni identifiants, ni accès réseau.
describe.each(["confirm-appointment", "exam-result-lookup"])("Route retirée %s", (route) => {
  const filename = "supabase/functions/" + route + "/index.ts";
  const script = new Script(transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
  }).outputText, { filename });

  it("maintient la vérification d’identité par la passerelle", () => {
    const section = config.split("[functions." + route + "]")[1]?.split("[")[0];
    expect(section).toMatch(/^\s*verify_jwt\s*=\s*true\s*$/m);
  });

  it.each(["POST", "GET", "OPTIONS"])("refuse %s sans traitement, lecture ni envoi", async (method) => {
    const serve = vi.fn<(handler: Handler) => void>();
    const readSecret = vi.fn();
    const send = vi.fn();
    const log = vi.fn();
    script.runInNewContext({
      exports: {}, Response, Deno: { serve, env: { get: readSecret } }, fetch: send,
      console: { log, warn: log, info: log, error: log },
    });
    expect(serve).toHaveBeenCalledOnce();
    const [handle] = serve.mock.calls[0];
    const req = new Request("https://essai.invalid/", {
      method,
      headers: { "content-type": "application/json", origin: "https://ecolet3p.fr" },
      body: method !== "POST" ? undefined : JSON.stringify(route === "confirm-appointment"
        ? { email: "exemple@example.invalid", firstName: "Essai" }
        : { dossierNumber: "00001234", birthDate: "1990-01-01" }),
    });
    const response = await handle(req);
    expect(response.status).toBe(410);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.text()).toBe("");
    expect(req.bodyUsed).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(readSecret).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});
