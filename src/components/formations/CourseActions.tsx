import { Link, useLocation } from "react-router-dom";
import { planningSearch } from "@/components/preview52/entry";
import { compatible, sessionProject } from "@/components/preview52/schedule";
import { jobs, type Project } from "@/components/preview52/types";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { publicHours, publicPrice, type PublicSession } from "@/lib/publicSessions";

interface CourseActionsProps {
  project?: Project;
  next?: PublicSession;
  onRequest?: () => void;
  light?: boolean;
}

// Conservation locale des seuls paramètres de campagne sur les liens internes.
// Le suivi reste soumis aux préférences existantes, sans nouvelle balise.
function campaign(search: string) {
  const input = new URLSearchParams(search);
  const output = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_content", "utm_term", "gclid"]) {
    const value = input.get(key);
    if (value && /^[a-z0-9._~ -]{1,180}$/i.test(value)) output.set(key, value);
  }
  return output.toString();
}

export default function CourseActions({ project, next, onRequest, light }: CourseActionsProps) {
  const match = next && (!project || compatible(next, project)) ? next : undefined;
  const sessionJob = match && sessionProject(match)?.job;
  const { search } = useLocation();
  const home = "/" + planningSearch(campaign(search), project);
  const primary = "inline-flex min-h-12 items-center justify-center rounded-lg px-5 py-3 font-bold " +
    (light ? "bg-[#103628] text-white hover:bg-[#184935]" : "bg-[#e7c173] text-[#103628] hover:bg-[#f8dca0]");
  const secondary = "inline-flex min-h-11 items-center justify-center font-semibold underline underline-offset-4 " +
    (light ? "text-[#103628] hover:text-[#805309]" : "text-white hover:text-[#e7c173]");
  return (
    <div className={light ? "text-[#103628]" : "text-white"}>
      {match && (
        <a
          className={"block w-fit border-l-2 pl-3 mb-4 text-base leading-snug hover:underline underline-offset-4 " +
            (light ? "border-[#996b1b]" : "border-[#e7c173]")}
          href="#sessions"
        >
          <strong>Prochaine session{!project && sessionJob ? " " + jobs[sessionJob] : ""} · {formatSessionPeriod(match.start_date, match.end_date)}</strong>
          <span className="block mt-1 text-sm">
            {match.web_mode === "distance" && "À distance · "}{publicHours(match)} · {publicPrice(match)}
          </span>
        </a>
      )}
      <div className="flex flex-col sm:flex-row gap-y-1 gap-x-6 items-stretch sm:items-center">
        {onRequest ? (
          <button type="button" className={primary} onClick={onRequest} aria-haspopup="dialog">
            Demander une place
          </button>
        ) : (
          <Link className={primary} to={home + "#planning"}>Voir les sessions</Link>
        )}
        <Link className={secondary} to={home + "#rappel"}>Être rappelé</Link>
      </div>
    </div>
  );
}
