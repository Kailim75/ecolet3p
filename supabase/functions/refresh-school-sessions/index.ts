// Le seul paramètre autorisé est le bon à usage unique du planificateur local.
// Le client ne choisit ni la source ni les sessions importées.
import { createClient } from "npm:@supabase/supabase-js@2";
const source = "https://zhgbbujqapcigmduuqiy.supabase.co/functions/v1/published-school-sessions";
const empty = (status: number) => new Response(null, {status, headers: {"Cache-Control":"no-store"}});
Deno.serve(async (req: Request) => {
  if (req.method !== "POST" || new URL(req.url).search) return empty(405);
  const ticket = req.headers.get("x-sync-ticket");
  if (!ticket || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(ticket)) return empty(403);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: {persistSession:false,autoRefreshToken:false} });
  const {data:allowed,error} = await db.rpc("ecole_claim_sync", {p_ticket:ticket});
  if (error || allowed !== true) return empty(403);
  let snapshot: unknown = null;
  try {
    const reply = await fetch(source, {redirect:"error", signal:AbortSignal.timeout(12000),
      headers:{Accept:"application/json","Cache-Control":"no-cache"}});
    if (reply.status === 200 && reply.headers.get("content-type")?.includes("application/json")) {
      const body = await reply.text();
      if (body.length <= 3000000) snapshot = JSON.parse(body);
    }
  } catch { snapshot = null; }
  const done = await db.rpc("ecole_finish_sync", {p_ticket:ticket,p_snapshot:snapshot});
  return empty(done.error || done.data !== true ? 503 : 204);
});
