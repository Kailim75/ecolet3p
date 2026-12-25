import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handleCheckout } from "./handler.ts";

Deno.serve((req) => handleCheckout(req, {
  key: Deno.env.get("ALMA_API_KEY"),
  mode: Deno.env.get("ALMA_MODE"),
  send: fetch,
  claim: async code => {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
    const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    const { data, error } = await db.rpc("claim_alma_authorization", { p_hash: hash });
    if (error) throw error;
    return data;
  },
}));
