import { useCallback, useEffect, useState } from "react";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";

type Schedule = {
  category?: string;
  status: "loading" | "ready" | "error";
  rows: PublicSession[];
};

// La copie publique est alimentée par le CRM. Ne jamais exposer le compte
// du centre ni lancer l'import serveur depuis le navigateur d'un visiteur.
export function usePublicSchedule(category?: string) {
  const [state, setState] = useState<Schedule>({ category, status: "loading", rows: [] });
  const [revision, setRevision] = useState(0);
  const onRetry = useCallback(() => setRevision(n => n + 1), []);

  useEffect(() => {
    let current = true;
    let loading = false;
    let lastRead = 0;
    async function read() {
      if (!current || loading) return;
      loading = true;
      try {
        const rows = await (category ? fetchPublicSessions({ category }) : fetchPublicSessions());
        if (current) setState({ category, rows, status: "ready" });
      } catch {
        if (current) setState({ category, rows: [], status: "error" });
      } finally {
        loading = false;
        lastRead = Date.now();
      }
    }
    const resume = () => {
      if (document.visibilityState !== "hidden" && Date.now() - lastRead >= 30_000) void read();
    };
    setState(previous => previous.category === category && previous.status === "loading"
      ? previous : { category, rows: [], status: "loading" });
    void read();
    const timer = window.setInterval(resume, 120_000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("online", read);
    return () => {
      current = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", read);
    };
  }, [category, revision]);

  return state.category === category
    ? { rows: state.rows, status: state.status, onRetry }
    : { rows: [], status: "loading" as const, onRetry };
}
