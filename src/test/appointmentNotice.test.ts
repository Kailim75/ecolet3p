import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { expect, it, vi } from "vitest";

const filename = "supabase/functions/notify-new-appointment/index.ts";
const script = new Script(transpileModule(readFileSync(filename, "utf8"), {
  compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
}).outputText, { filename });
const request = {
  firstName: "Camille", lastName: "Exemple", email: "camille@example.invalid",
  appointmentDate: "2030-01-21", appointmentTime: "09:30", formationChoice: "Taxi & VTC",
};

async function simulate(data: unknown, delivery = true) {
  const serve = vi.fn<(handler: (req: Request) => Promise<Response>) => void>();
  const insert = vi.fn();
  const log = vi.fn();
  const services = {
    "https://deno.land/std@0.190.0/http/server.ts": { serve },
    "https://esm.sh/@supabase/supabase-js@2": { createClient: () => ({ from: () => ({ insert }) }) },
  };
  const send = vi.fn(async (_url: string, _init: RequestInit) => delivery
    ? Response.json({ id: "envoi-fictif" })
    : Response.json({ error: { message: request.email } }, { status: 400 }));
  script.runInNewContext({
    require: (id: keyof typeof services) => services[id], exports: {}, Response,
    Deno: { env: { get: () => "fictif" } }, console: { log, warn: log, error: log }, fetch: send,
  });
  const [handler] = serve.mock.calls[0];
  const response = await handler(new Request("https://essai.invalid/", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  }));
  expect(log).not.toHaveBeenCalled();
  expect(JSON.stringify(insert.mock.calls)).not.toContain(request.email);
  expect(await response.json()).toEqual({ success: response.ok });
  return { send, response };
}

it("adresse la notification interne uniquement à l’école et garde le sujet fixe", async () => {
  const { send, response } = await simulate({ ...request, lastName: "Exemple <Essai>" });
  expect(response.status).toBe(200);
  expect(send).toHaveBeenCalledOnce();
  const mail = JSON.parse(String(send.mock.calls[0][1].body));
  expect(mail.to).toEqual(["montrouge@ecolet3p.fr"]);
  expect(mail.subject).not.toContain(request.firstName);
  expect(mail.html).toContain("Exemple &lt;Essai&gt;");
  expect(mail.html).toContain("Taxi &amp; VTC");
  expect(mail.html).not.toContain("<Essai>");
});

it.each([
  { ...request, to: ["exemple@example.invalid"] },
  { ...request, html: "contenu libre" },
  { ...request, appointmentDate: "2030-02-31" },
  { ...request, appointmentTime: "inconnu" },
])("ignore les demandes de notification non conformes %#", async value => {
  const { send, response } = await simulate(value);
  expect(response.status).toBe(400);
  expect(send).not.toHaveBeenCalled();
});

it("ne restitue pas les détails d’une erreur de messagerie", async () => {
  const { response } = await simulate(request, false);
  expect(response.status).toBe(502);
});
