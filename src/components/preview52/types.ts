import type { PublicSession } from "@/lib/publicSessions";

export type Job = "vtc" | "taxi" | "vmdtr";
export type Format = "day" | "night" | "distance" | "online";
export type Project = {
  job: Job;
  kind: "initial" | "bridge" | "renew" | "mobility" | "rental";
  format?: Format;
  premium?: boolean;
  sector?: "75" | "92";
};

// Un filtre partiel (ex. Taxi, tous objectifs) n’est pas encore une demande de formation.
export type OverviewFilter = {
  job?: Job;
  kind?: Exclude<Project["kind"], "rental">;
  format?: "day" | "night" | "distance";
};

export const jobs: Record<Job, string> = { vtc: "VTC", taxi: "Taxi", vmdtr: "Moto-taxi" };
export type Selection = { project: Project; row: PublicSession; registered: boolean };
export type Inquiry =
  | { type: "place"; selection: Selection }
  | { type: "catalogue"; title: string; summary?: string; row?: PublicSession }
  | { type: "alert"; project: Project; month: string }
  | { type: "retry"; project: Project; exam: "theory" | "practice" }
  | { type: "quote" | "online" | "rental"; project: Project }
  | {
      type: "visit" | "callback" | "advice" | "revision" | "whatsapp" | "call";
      project?: Project;
      selection?: Selection;
    };
