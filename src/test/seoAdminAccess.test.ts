import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { expect, it, vi } from "vitest";

// Exécuter le vrai contrôle d’accès et le gestionnaire Deno sans charger de module distant.
function compile(filename: string) {
  return new Script(transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
  }).outputText, { filename });
}
const guard = compile("supabase/functions/_shared/seoAdmin.ts");
const handler = compile("supabase/functions/seo-fix-proposal/index.ts");
const admin = { user_id: "utilisateur-fictif", role: "admin" };

interface Scenario {
  authorization?: string;
  invalidToken?: boolean;
  anonymous?: boolean;
  role?: typeof admin | null;
  roleError?: boolean;
}

async function propose({
  authorization = "Bearer jeton-fictif", invalidToken, anonymous, role = admin, roleError,
}: Scenario) {
  const getUser = vi.fn().mockResolvedValue({
    data: { user: { id: admin.user_id, is_anonymous: Boolean(anonymous) } },
    error: invalidToken ? new Error("jeton invalide") : null,
  });
  const eq = vi.fn().mockReturnThis();
  const maybeSingle = vi.fn().mockResolvedValue({ data: role, error: roleError ? new Error("essai") : null });
  const insert = vi.fn().mockResolvedValue({ error: null });
  const from = vi.fn((table: string) => table === "user_roles"
    ? { select: vi.fn().mockReturnThis(), eq, maybeSingle }
    : { insert });
  const env = vi.fn(() => "valeur-fictive");
  const gateway = vi.fn().mockResolvedValue(Response.json({
    choices: [{ message: { content: JSON.stringify({ fixes: [{ category: "title" }] }) } }],
  }));
  let serve!: (req: Request) => Promise<Response>;
  const modules: Record<string, unknown> = {
    "https://esm.sh/@supabase/supabase-js@2": { createClient: () => ({ auth: { getUser }, from }) },
    "https://deno.land/std@0.168.0/http/server.ts": { serve: (fn: typeof serve) => { serve = fn; } },
    "../_shared/seoAdmin.ts": {},
  };
  const runtime = {
    require: (path: string) => modules[path], Deno: { env: { get: env } },
    Request, Response, fetch: gateway,
  };
  guard.runInNewContext({ ...runtime, exports: modules["../_shared/seoAdmin.ts"] });
  handler.runInNewContext({ ...runtime, exports: {} });
  const req = new Request("https://test.invalid/", {
    method: "POST", headers: authorization ? { Authorization: authorization } : {},
    body: JSON.stringify({ pageAudit: { url: "https://test.invalid/page" }, auditId: "audit-fictif" }),
  });
  const response = await serve(req);
  return { response, req, getUser, from, eq, maybeSingle, insert, env, gateway };
}

it.each([
  { label: "sans authentification", scenario: { authorization: "" }, status: 401 },
  { label: "jeton invalide", scenario: { invalidToken: true }, status: 401 },
  { label: "session anonyme", scenario: { anonymous: true }, status: 401 },
  { label: "aucun rôle", scenario: { role: null }, status: 403 },
  { label: "rôle ordinaire", scenario: { role: { ...admin, role: "user" } }, status: 403 },
  { label: "autre administrateur", scenario: { role: { ...admin, user_id: "autre" } }, status: 403 },
  { label: "droits indisponibles", scenario: { roleError: true }, status: 503 },
])("bloque le traitement SEO avant tout appel à l’IA ($label)", async ({ scenario, status }) => {
  const { response, req, env, gateway, insert } = await propose(scenario);
  expect(response.status).toBe(status);
  expect(req.bodyUsed).toBe(false);
  expect(env).not.toHaveBeenCalledWith("LOVABLE_API_KEY");
  expect(gateway).not.toHaveBeenCalled();
  expect(insert).not.toHaveBeenCalled();
});

it("déclenche une seule proposition après vérification de l’identité et du rôle admin", async () => {
  const { response, getUser, from, eq, maybeSingle, gateway, insert } = await propose({});
  expect(getUser).toHaveBeenCalledWith("jeton-fictif");
  expect(getUser).toHaveBeenCalledBefore(from);
  expect(from).toHaveBeenNthCalledWith(1, "user_roles");
  expect(eq).toHaveBeenCalledWith("user_id", admin.user_id);
  expect(eq).toHaveBeenCalledWith("role", "admin");
  expect(maybeSingle).toHaveBeenCalledBefore(gateway);
  expect(gateway).toHaveBeenCalledOnce();
  expect(from).toHaveBeenLastCalledWith("seo_fixes");
  expect(insert).toHaveBeenCalledWith([expect.objectContaining({ audit_id: "audit-fictif", category: "title" })]);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ fixes: [{ category: "title" }] });
});
