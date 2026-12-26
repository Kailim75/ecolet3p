import { useEffect, useState } from "react";
import { exams, parisTime } from "@/components/preview52/schedule";

const dates = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
export const jour = (iso: string) => dates.format(new Date(iso + "T12:00:00Z"));

export function useCmaCalendar() {
  const [now, setNow] = useState(() => parisTime(new Date()));
  useEffect(() => {
    // Une page laissée ouverte à midi ne doit pas conserver une clôture périmée.
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      setNow(parisTime(new Date()));
      timer = window.setTimeout(update, 60000 - (Date.now() % 60000));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const closed = (cutoff: string) => now >= cutoff + " 12:00";
  return { exams, closed, next: exams.find(({ cutoff }) => !closed(cutoff)) };
}
