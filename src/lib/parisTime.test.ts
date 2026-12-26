import { expect, it } from "vitest";
import { parisTime } from "./parisTime";

it("recalcule l'heure de Paris aux limites de minuit et des échéances CMA", () => {
  const date = new Date("2027-01-21T22:59:59.999Z");
  expect(parisTime(date)).toBe("2027-01-21 23:59");
  expect(parisTime(new Date(date))).toBe("2027-01-21 23:59");
  date.setTime(date.getTime() + 1);
  expect(parisTime(date)).toBe("2027-01-22 00:00");
  date.setUTCHours(10, 59, 59, 999);
  expect(parisTime(date)).toBe("2027-01-21 11:59");
  date.setTime(date.getTime() + 1);
  expect(parisTime(date)).toBe("2027-01-21 12:00");
});
