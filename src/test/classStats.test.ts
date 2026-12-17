import { describe, it, expect } from "vitest";
import { computeClassStats, MIN_GROUP_SIZE, type StatsRow } from "../../supabase/functions/_shared/classStats";

const row = (exam_type: string, global_score: number | null, result: string, subjects: [string, number][] = [], session_label = "Novembre 2026"): StatsRow =>
  ({ session_label, exam_type, global_score, result, subjects: subjects.map(([code, score]) => ({ code, score })) });

const november: StatsRow[] = [
  row("VTC Complète", 15.82, "admis", [["A", 16], ["FV", 15]]),
  row("VTC Complète", 12.12, "admis", [["A", 12], ["FV", 11]]),
  row("VTC Complète", 9.24, "non_admis", [["A", 8], ["FV", 10]]),
  row("VTC Mobilité", 13.5, "admis", [["FV", 14]]),
  row("VTC Complète", 7.71, "non_admis", [["A", 6], ["FV", 9]]),
  row("TAXI Complète", 14.82, "admis", [["A", 15]]),
  row("TAXI Complète", 11.12, "non_admis", [["A", 10]]),
  row("VMDTR Complète", 10, "admis", [["A", 11], ["FM", 9]]),
  row("VTC Mobilité", null, "admis", [], "Novembre 2026"),
  row("VTC Complète", 18, "admis", [["A", 18]], "Octobre 2026"),
];

describe("computeClassStats", () => {
  const stats = computeClassStats(november, { session_label: "Novembre 2026", exam_type: "VTC Complète" })!;

  it("summarizes the session, ignoring other sessions and missing scores", () => {
    expect(stats.candidates).toBe(8);
    expect(stats.admitted).toBe(5);
    expect(stats.admissionRate).toBe(63);
    expect(stats.average).toBe(11.79);
    expect(stats.median).toBe(11.62);
    expect(stats.best).toBe(15.82);
  });

  it("counts every score in exactly one bin, 20 included", () => {
    expect(stats.distribution.map((b) => b.count)).toEqual([1, 1, 2, 2, 2, 0]);
    const withTwenty = computeClassStats([...november, row("VTC Complète", 20, "admis")], { session_label: "Novembre 2026", exam_type: "VTC Complète" })!;
    expect(withTwenty.distribution[withTwenty.distribution.length - 1].count).toBe(1);
  });

  it("groups the track by category, Complète and Mobilité together", () => {
    expect(stats.track).toEqual({ label: "VTC", candidates: 5, admitted: 3, admissionRate: 60, average: 11.68 });
  });

  it("hides the track and subjects taken by too few candidates", () => {
    const taxi = computeClassStats(november, { session_label: "Novembre 2026", exam_type: "TAXI Complète" })!;
    expect(taxi.track).toBeNull();
    expect(Object.keys(taxi.subjects).sort()).toEqual(["A", "FV"]);
    expect(taxi.subjects.A).toEqual({ average: 11.14, candidates: 7 });
    expect(taxi.subjects.FM).toBeUndefined();
  });

  it("publishes nothing for a session smaller than the minimum", () => {
    const small = november.filter((r) => r.exam_type.startsWith("VTC")).slice(0, MIN_GROUP_SIZE - 1);
    expect(computeClassStats(small, { session_label: "Novembre 2026", exam_type: "VTC Complète" })).toBeNull();
    expect(computeClassStats(november, { session_label: "Admissibilité antérieure", exam_type: "VTC Mobilité" })).toBeNull();
  });
});
