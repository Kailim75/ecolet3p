import { createHash, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { expect, it, vi } from "vitest";
import * as examRequest from "../../supabase/functions/_shared/examRequest";

// Le vrai gestionnaire Deno, avec Supabase et le service d'e-mail simulés.
const filename = "supabase/functions/send-exam-code/index.ts";
const handler = new Script(transpileModule(readFileSync(filename, "utf8"), {
  compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
}).outputText, { filename });
const input = { dossierNumber: "1234", birthDate: "1990-01-01" };
const valid = { ...input, dossierNumber: "00001234" };

async function ask(rpcReply: object, body: object = valid, { key = "cle", origin = "", mailDown = false } = {}) {
  const rpc = vi.fn().mockResolvedValue(rpcReply);
  const insert = vi.fn().mockResolvedValue({});
  const fetch = mailDown ? vi.fn().mockRejectedValue(new Error("panne")) : vi.fn().mockResolvedValue({ json: async () => ({ id: "mail" }) });
  const pending: Promise<unknown>[] = [];
  const modules: Record<string, unknown> = {
    "https://esm.sh/@supabase/supabase-js@2": { createClient: () => ({ rpc, from: () => ({ insert }) }) },
    "../_shared/examRequest.ts": examRequest,
  };
  let serve!: (request: Request) => Promise<Response>;
  handler.runInNewContext({
    exports: {}, require: (path: string) => modules[path], fetch, console: { error: vi.fn() },
    Deno: { env: { get: (name: string) => name === "RESEND_API_KEY" ? key : "fictif" }, serve: (fn: typeof serve) => { serve = fn; } },
    EdgeRuntime: { waitUntil: (p: Promise<unknown>) => pending.push(p) },
    Request, Response, TextEncoder, Uint8Array, crypto: webcrypto,
  });
  const response = await serve(new Request("https://test.invalid/", {
    method: "POST", headers: { "Content-Type": "application/json", ...(origin ? { origin } : {}) }, body: JSON.stringify(body),
  }));
  const text = await response.text();
  await Promise.all(pending);
  return { response, text, rpc, insert, fetch };
}
const send = { data: { status: "send", email: "eleve@essai.test", full_name: "Élève <b>Fictif</b>" } };

it("envoie à l'adresse du dossier un code dont seule l'empreinte est enregistrée", async () => {
  const { text, rpc, insert, fetch } = await ask(send);
  expect(JSON.parse(text).status).toBe("sent");
  const mail = JSON.parse(fetch.mock.calls[0][1].body);
  expect(mail.to).toEqual(["eleve@essai.test"]);
  const code = mail.html.match(/([0-9A-F]{4}-){4}[0-9A-F]{4}/)[0];
  const stored = createHash("sha256").update(code.replace(/-/g, "").toLowerCase()).digest("hex");
  expect(rpc).toHaveBeenCalledWith("request_exam_code", expect.objectContaining({ p_dossier: "00001234", p_code_hash: stored }));
  expect(mail.html).not.toContain("<b>Fictif");
  expect(JSON.stringify(insert.mock.calls)).not.toContain(code);
  expect(text).not.toContain(code);
  expect(text).not.toContain("eleve@essai.test");
});

it("répond exactement pareil si le dossier n'existe pas, sans rien envoyer", async () => {
  const unknown = await ask({ data: { status: "none" } });
  expect(unknown.text).toBe((await ask(send)).text);
  expect(unknown.fetch).not.toHaveBeenCalled();
});

it.each([
  ["champ en trop", { ...valid, email: "pirate@essai.test" }],
  ["dossier trop court", input],
  ["date impossible", { ...valid, birthDate: "1990-02-31" }],
  ["corps vide", {}],
])("refuse sans consulter la base : %s", async (_, body) => {
  const { text, rpc } = await ask(send, body);
  expect(JSON.parse(text).status).toBe("invalid");
  expect(rpc).not.toHaveBeenCalled();
});

it("ne remplace aucun code si l'envoi d'e-mails n'est pas configuré", async () => {
  const { text, rpc } = await ask(send, valid, { key: "" });
  expect(JSON.parse(text).status).toBe("error");
  expect(rpc).not.toHaveBeenCalled();
});

it("signale la limite de demandes et les pannes de la base", async () => {
  expect(JSON.parse((await ask({ data: { status: "rate_limited" } })).text).status).toBe("rate_limited");
  expect(JSON.parse((await ask({ data: null, error: new Error("essai") })).text).status).toBe("error");
});

it("note l'échec d'envoi dans le journal", async () => {
  const { insert } = await ask(send, valid, { mailDown: true });
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({ status: "failed", resend_id: null }));
});

it("refuse un autre site", async () => {
  const { response, rpc } = await ask(send, valid, { origin: "https://autre.test" });
  expect(response.status).toBe(403);
  expect(rpc).not.toHaveBeenCalled();
});
