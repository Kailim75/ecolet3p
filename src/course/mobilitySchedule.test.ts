import { expect, it } from "vitest";
import { canRequest } from "@/components/preview52/schedule";
import { activeProject, legacyMobilityLink } from "@/components/formations/courseLinks";
import { isSameOffer, type PublicSession } from "@/lib/publicSessions";
import { mobilitySchema } from "@/data/mobility";
import { mobilityInfo, mobilitySchedule } from "./mobilitySchedule";

const now = new Date("2026-12-25T10:00:00Z");
function row(id: string): PublicSession {
  return {
    id, start_date: "2027-01-18", end_date: "2027-01-22", start_time: "09:30", end_time: "17:30",
    max_participants: 8, current_participants: 2, price_override: null,
    web_title: "Mobilité Taxi " + id, web_schedule: null, web_mode: "sur_place",
    location: "Montrouge (92)", formations: { title: "Mobilité Taxi", category: "mobilite-taxi", price: 440 },
  };
}

it.each(["75", "92"] as const)("conserve la zone %s de la fiche dans le choix, le paiement et le programme", sector => {
  const opposite = sector === "75" ? "92" : "75";
  const { path, offerId, price } = mobilityInfo(sector);
  const input = "?metier=vtc&objectif=passerelle&departement=" + opposite;
  expect(activeProject(path + "/", input)).toEqual({ job: "taxi", kind: "mobility", sector });
  expect(legacyMobilityLink(path, input, "")).toBeUndefined();
  expect(offerId).toBe("mobilite-" + sector);
  expect(price).toBe(440);
  expect(mobilitySchema(sector)).toMatchObject({ timeRequired: sector === "75" ? "PT35H" : "PT14H", url: "https://ecolet3p.fr" + path });
  const selected = row(sector);
  const dates = mobilitySchedule(sector, [row(opposite), row(""), row("75 et 92"), selected], "ready", now);
  expect(dates.sessions).toEqual([selected]);
  expect(dates.next).toBe(selected);
  expect(isSameOffer(selected, { ...row(opposite), id: sector })).toBe(false);
  expect(isSameOffer(selected, { ...selected, current_participants: 8 })).toBe(false);
});

it("distingue une liste vide, un stage complet et une indisponibilité du planning", () => {
  const session = row("92");
  expect(mobilitySchedule("92", [row("75")], "ready", now)).toMatchObject({ sessions: [], unavailable: false });
  expect(mobilitySchedule("92", [{ ...session, current_participants: 8 }], "ready", now).next).toBeUndefined();
  expect(mobilitySchedule("92", [], "error", now)).toMatchObject({ unavailable: true });
  for (const bad of [{ ...session, price_override: 250 }, { ...session, web_mode: "distance" }]) {
    expect(mobilitySchedule("92", [bad], "ready", now)).toMatchObject({ unavailable: true, sessions: [] });
  }
});

it.each(["75", "92"] as const)("ferme la mobilité %s à minuit à Paris, même dans un formulaire déjà ouvert", id => {
  for (const [day, midnight] of [["2027-01-18", "2027-01-17T23:00:00Z"], ["2027-07-12", "2027-07-11T22:00:00Z"]]) {
    const session = { ...row(id), start_date: day, end_date: null };
    const before = new Date(Date.parse(midnight) - 1);
    const after = new Date(midnight);
    expect(mobilitySchedule(id, [session], "ready", before).next).toBe(session);
    expect(canRequest(session, false, before)).toBe(true);
    expect(mobilitySchedule(id, [session], "ready", after).sessions).toEqual([]);
    expect(canRequest(session, false, after)).toBe(false);
    expect(canRequest(session, true, after)).toBe(false);
  }
});
