import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handleCheckout } from "./handler.ts";

function service() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

async function hashCode(code: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve((req) => handleCheckout(req, {
  key: Deno.env.get("ALMA_API_KEY"),
  mode: Deno.env.get("ALMA_MODE"),
  send: fetch,
  claim: async code => {
    const { data, error } = await service().rpc("claim_alma_authorization", { p_hash: await hashCode(code) });
    if (error) throw error;
    return data;
  },
  recordPending: async (code, paymentId, factureId) => {
    const { data, error } = await service().rpc("record_alma_pending_payment", {
      p_hash: await hashCode(code), p_payment_id: paymentId, p_facture_id: factureId,
    });
    if (error) throw error;
    return data === true;
  },
}));
