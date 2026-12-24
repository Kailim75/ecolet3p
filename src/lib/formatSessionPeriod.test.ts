import { expect, it } from "vitest";
import { formatSessionPeriod } from "./formatSessionPeriod";

it.each([
  ["2027-01-21", null, "21 janvier 2027"],
  ["2027-01-21", "2027-01-21", "21 janvier 2027"],
  ["2027-01-21", "2027-01-22", "du 21 au 22 janvier 2027"],
  ["2027-03-31", "2027-04-01", "du 31 mars au 1 avril 2027"],
  ["2026-12-31", "2027-01-01", "du 31 décembre 2026 au 1 janvier 2027"],
])("affiche les jours civils de %s à %s", (start, end, label) => {
  expect(formatSessionPeriod(start, end)).toBe(label);
});
