import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { newsletterHandler } from "../_shared/newsletter.ts";

serve(newsletterHandler());
