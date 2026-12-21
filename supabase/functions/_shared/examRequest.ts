// Les aperçus et les environnements de développement utilisent uniquement
// le dossier de démonstration local. Le code et le jeton restent obligatoires
// pour tout client, y compris les clients sans en-tête Origin.
const SCHOOL_ORIGINS = ["https://ecolet3p.fr", "https://www.ecolet3p.fr"];
const MAX_BYTES = 4096;

export function examHeaders(req: Request): Record<string, string> | Response {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin",
  };
  if (origin !== null && !SCHOOL_ORIGINS.includes(origin)) {
    return new Response(null, { status: 403, headers });
  }
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
  headers["Access-Control-Allow-Headers"] = "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return new Response(null, { status: 405, headers });
  return headers;
}

/** Limiter le corps avant décodage, même si sa taille n'est pas annoncée. */
export async function readExamBody(req: Request): Promise<Record<string, unknown> | null> {
  const type = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json" || !req.body || Number(req.headers.get("content-length")) > MAX_BYTES) return null;
  const reader = req.body.getReader();
  try {
    const bytes = new Uint8Array(MAX_BYTES);
    let used = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (used + value.byteLength > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, used);
      used += value.byteLength;
    }
    const payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, used)));
    return payload && typeof payload === "object" && !Array.isArray(payload) ? payload : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
