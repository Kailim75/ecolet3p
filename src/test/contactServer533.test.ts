import { expect, it } from "vitest";
import { buildPayload } from "../../supabase/functions/_shared/crmLeads";

it.each([
  ["Jean Pierre · de La Tour", "Jean Pierre", "de La Tour"],
  ["Anna Maria Éléonore · Le Goff", "Anna Maria Éléonore", "Le Goff"],
  ["Camille de La Tour", "Camille", "de La Tour"],
  ["Jean-Pierre Martin", "Jean-Pierre", "Martin"],
  ["Camille", "Camille", null],
])("conserve le prénom et le nom des demandes de contact nouvelles ou historiques (%s)", (full_name, first_name, last_name) => {
  const record = { full_name, id: "essai", created_at: "2026-12-22T13:00:00Z", formation: "vmdtr" };
  expect(buildPayload("contact_requests", record)).toMatchObject({
    payload: { first_name, last_name, formation_title: "Formation VMDTR (taxi moto)" },
  });
});
