import { handleCheckout } from "./handler.ts";

Deno.serve((req) => handleCheckout(req, {
  key: Deno.env.get("ALMA_API_KEY"),
  mode: Deno.env.get("ALMA_MODE"),
  send: fetch,
}));
