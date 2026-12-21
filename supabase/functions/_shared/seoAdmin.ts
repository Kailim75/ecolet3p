import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Contrôle commun aux deux traitements facturés, avant toute lecture de la requête.
export async function checkSeoAdmin(req: Request, headers: HeadersInit): Promise<Response | null> {
  const reject = (status: number, error: string) =>
    new Response(JSON.stringify({ error }), { status, headers });

  if (req.method !== "POST") return reject(405, "Méthode non autorisée.");
  const token = req.headers.get("Authorization")?.match(/^Bearer\s+([^\s,]+)$/i)?.[1];
  if (!token) return reject(401, "Connexion requise.");
  try {
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data: identity, error: authError } = await db.auth.getUser(token);
    const user = identity?.user;
    if (authError || !user?.id || user.is_anonymous) return reject(401, "Connexion requise.");
    const { data: admin, error: roleError } = await db.from("user_roles")
      .select("user_id, role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) return reject(503, "Vérification des droits indisponible.");
    if (!admin || admin.user_id !== user.id || admin.role !== "admin") {
      return reject(403, "Accès réservé aux administrateurs.");
    }
    return null;
  } catch {
    return reject(503, "Vérification des droits indisponible.");
  }
}
