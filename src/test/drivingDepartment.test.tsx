import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { canBookDrivingOnline } from "../../supabase/functions/_shared/drivingDepartment";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import DrivingPlanner from "@/components/resultats/DrivingPlanner";

describe("réservation de conduite selon le département", () => {
  beforeEach(() => invoke.mockReset());

  it("accepte Paris et un département non renseigné", () => {
    for (const d of ["75", " 75 ", "", null, undefined]) expect(canBookDrivingOnline(d)).toBe(true);
  });

  it("refuse les autres départements", () => {
    for (const d of ["92", "93", "94", " 92 ", "750"]) expect(canBookDrivingOnline(d)).toBe(false);
  });

  it("contrôle le département avant toute lecture ou réservation de créneau", () => {
    const source = readFileSync("supabase/functions/driving-booking/index.ts", "utf8");
    const check = source.indexOf("canBookDrivingOnline(practical.department)");
    expect(check).toBeGreaterThan(-1);
    expect(check).toBeLessThan(source.indexOf('.from("driving_slots")'));
    expect(check).toBeLessThan(source.indexOf('rpc("book_exam_driving_slot"'));
  });

  it("invite l'élève hors Paris à appeler l'école, sans montrer de créneau", async () => {
    invoke.mockResolvedValue({ data: { status: "other_department" }, error: null });
    render(<DrivingPlanner sessionToken={"a".repeat(64)} onExpired={vi.fn()} />);
    expect(await screen.findByText(/concerne les examens passés à Paris/)).toBeInTheDocument();
    expect(screen.queryByText("Créneaux disponibles")).not.toBeInTheDocument();
  });
});
