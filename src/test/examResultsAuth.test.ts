import { createHash, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { expect, it, vi } from "vitest";
import * as classStats from "../../supabase/functions/_shared/classStats";
import * as examRequest from "../../supabase/functions/_shared/examRequest";

// Charger le vrai gestionnaire Deno avec les modules locaux et un client Supabase en mémoire.
const filename = "supabase/functions/exam-results-v2/index.ts";
const handler = new Script(transpileModule(readFileSync(filename, "utf8"), {
  compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
}).outputText, { filename });
const id = "00000000-0000-4000-8000-000000000001";
const input = { dossierNumber: "00001234", birthDate: "1990-01-01", accessCode: "AAAA-AAAA-AAAA-AAAA-AAAA" };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

async function consult(login: { data: string | null; error?: Error }, active = true, body: Partial<typeof input> = input, returnedDossier = input.dossierNumber, practical?: object) {
  const rpc = vi.fn().mockResolvedValueOnce(login).mockResolvedValueOnce({ data: active });
  const sign = vi.fn().mockResolvedValue({ data: { signedUrl: "https://test.invalid/document" } });
  const eq = vi.fn().mockReturnThis();
  const from = vi.fn((table: string) => ({
    data: table === "exam_results" ? [{
      id, session_label: "ESSAI", full_name: "FICTIF", result: "admis",
      exam_type: "VTC", dossier_number: returnedDossier, attestation_path: "essai.pdf",
    }] : table === "practical_exams" && practical ? [{ exam_result_id: id, exam_date: "2026-12-01", ...practical }] : [],
    eq, select: vi.fn().mockReturnThis(), gte: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
  }));
  const db = { rpc, from, storage: { from: () => ({ createSignedUrl: sign }) } };
  const modules: Record<string, unknown> = {
    "https://esm.sh/@supabase/supabase-js@2": { createClient: () => db },
    "../_shared/classStats.ts": classStats,
    "../_shared/examRequest.ts": examRequest,
  };
  let serve!: (request: Request) => Promise<Response>;
  handler.runInNewContext({
    exports: {}, require: (path: string) => modules[path],
    Deno: { env: { get: () => "fictif" }, serve: (fn: typeof serve) => { serve = fn; } },
    Request, Response, TextEncoder, crypto: webcrypto,
  });
  const response = await serve(new Request("https://test.invalid/", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  return { reply: await response.json(), rpc, from, eq, sign };
}

it.each([undefined, "", "faux"])("refuse un code absent ou mal formé avant toute consultation (%#)", async accessCode => {
  const { reply, rpc, from, sign } = await consult({ data: id }, true, { ...input, accessCode });
  expect(reply.status).toBe("invalid");
  expect(rpc).not.toHaveBeenCalled();
  expect(from).not.toHaveBeenCalled();
  expect(sign).not.toHaveBeenCalled();
});

it.each([
  { login: { data: "not_found" }, status: "not_found" },
  { login: { data: "rate_limited" }, status: "rate_limited" },
  { login: { data: null, error: new Error("essai") }, status: "error" },
])("ne lit ni ne signe rien si l’ouverture échoue ($status)", async ({ login, status }) => {
  const { reply, rpc, from, sign } = await consult(login);
  expect(rpc).toHaveBeenCalledWith("open_exam_session", expect.any(Object));
  expect(from).not.toHaveBeenCalled();
  expect(sign).not.toHaveBeenCalled();
  expect(reply.status).toBe(status);
  expect(reply.results).toBeUndefined();
  expect(reply.sessionToken).toBeUndefined();
});

it("ne restitue rien si la ligne obtenue ne correspond pas au résultat autorisé", async () => {
  const { reply, from, sign } = await consult({ data: "00000000-0000-4000-8000-000000000002" });
  expect(from).toHaveBeenCalledOnce();
  expect(sign).not.toHaveBeenCalled();
  expect(reply).toEqual({ status: "not_found", version: expect.any(String) });
});

it("interrompt la lecture avant les documents si le dossier reçu ne correspond pas à la session", async () => {
  const { reply, from, sign } = await consult({ data: id }, true, input, "00001111");
  expect(from).toHaveBeenCalledOnce();
  expect(sign).not.toHaveBeenCalled();
  expect(reply).toEqual({ status: "not_found", version: expect.any(String) });
});

it("retient les résultats et le lien signé si la session est révoquée avant la réponse", async () => {
  const { reply, rpc, sign } = await consult({ data: id }, false);
  expect(sign).toHaveBeenCalledOnce();
  expect(sign.mock.invocationCallOrder[0]).toBeLessThan(rpc.mock.invocationCallOrder[1]);
  expect(reply).toEqual({ status: "not_found", version: expect.any(String) });
});

it("autorise le dossier vérifié et revalide le même jeton avant restitution", async () => {
  const { reply, rpc, from, eq } = await consult({ data: id });
  expect(reply.status).toBe("found");
  expect(reply.sessionToken).toMatch(/^[a-f0-9]{64}$/);
  const tokenHash = hash(reply.sessionToken);
  expect(rpc).toHaveBeenNthCalledWith(1, "open_exam_session", {
    p_dossier: input.dossierNumber, p_birth_date: input.birthDate,
    p_code_hash: hash("a".repeat(20)), p_token_hash: tokenHash, p_ip_hash: expect.any(String),
  });
  expect(rpc).toHaveBeenCalledBefore(from);
  expect(eq).toHaveBeenCalledWith("id", id);
  expect(eq).toHaveBeenCalledWith("is_published", true);
  expect(rpc).toHaveBeenLastCalledWith("exam_session_active", { p_result_id: id, p_token_hash: tokenHash });
  expect(reply.results).toEqual([expect.objectContaining({ full_name: "FICTIF", attestationUrl: "https://test.invalid/document" })]);
  expect(reply.results[0]).not.toHaveProperty("attestation_path");
});

it.each([
  [true, "admis", "https://test.invalid/document"],
  [false, "non_admis", "https://test.invalid/document"],
  [null, null, null],
])("restitue la décision pratique et son document seulement si elle est saisie (%s)", async (admitted, outcome, resultDocumentUrl) => {
  const { reply, sign } = await consult({ data: id }, true, input, undefined, { admitted, result_path: "pratique/essai.pdf" });
  expect(reply.results[0].practicalExam).toMatchObject({ outcome, admitted: outcome === "admis", resultDocumentUrl });
  expect(reply.results[0].practicalExam).not.toHaveProperty("result_path");
  expect(sign.mock.calls.some(([path]) => path === "pratique/essai.pdf")).toBe(outcome !== null);
});

it.each(["exam-result-lookup", "confirm-appointment"])(
  "la route retirée %s ne lit rien et ne déclenche aucun envoi",
  async route => {
    const config = readFileSync("supabase/config.toml", "utf8");
    const section = config.split(`[functions.${route}]`)[1]?.split("[")[0];
    expect(section).toMatch(/verify_jwt\s*=\s*true/);
    const file = `supabase/functions/${route}/index.ts`;
    const program = new Script(transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
    }).outputText, { filename: file });
    const readSecret = vi.fn(), send = vi.fn();
    let serve!: (req: Request) => Response;
    program.runInNewContext({
      exports: {}, Response, fetch: send,
      Deno: { env: { get: readSecret }, serve: (fn: typeof serve) => { serve = fn; } },
    });
    const req = new Request("https://test.invalid/", { method: "POST", body: "{}" });
    const response = await serve(req);
    expect(response.status).toBe(410);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.text()).toBe("");
    expect(req.bodyUsed).toBe(false);
    expect(readSecret).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  },
);
