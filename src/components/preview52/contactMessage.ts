import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { jobs, type Project, type Selection } from "./types";

const courses = {
  initial: "la formation initiale",
  bridge: "la passerelle vers le métier",
  renew: "la formation continue",
  mobility: "la mobilité",
  rental: "la location d’un véhicule d’examen",
};
const times = { day: "en journée", night: "le soir", online: "en ligne", distance: "à distance" };

export function message(project?: Project, selected?: Selection) {
  const p = selected?.project ?? project;
  if (!p) return "Bonjour, je souhaite être conseillé sur les formations de l’École T3P à Montrouge.";
  const details = [courses[p.kind], jobs[p.job], p.sector, p.format && times[p.format]].filter(Boolean).join(" ");
  const period = selected && formatSessionPeriod(selected.row.start_date, selected.row.end_date);
  const date = period ? " " + (period.startsWith("du ") ? period : "du " + period) : "";
  return "Bonjour, je souhaite des renseignements sur " + details + date + ". Pouvez-vous me rappeler ?";
}
