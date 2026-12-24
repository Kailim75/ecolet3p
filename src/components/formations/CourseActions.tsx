import { Link, useLocation } from "react-router-dom";
import CallbackLink from "@/components/layout/CallbackLink";
import { commercialPage, courseHome, withCampaign } from "./courseLinks";
import { requestLabel, type CourseAvailability } from "./catalogueOffer";
import { compatible, sessionProject } from "@/components/preview52/schedule";
import { jobs, type Project } from "@/components/preview52/types";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { publicHours, publicPrice, type PublicSession } from "@/lib/publicSessions";

interface CourseActionsProps {
  project?: Project;
  next?: PublicSession;
  availability?: CourseAvailability;
  onRequest?: () => void;
  light?: boolean;
}

export default function CourseActions({ project, next, availability, onRequest, light }: CourseActionsProps) {
  const match = next && (!project || compatible(next, project)) ? next : undefined;
  const sessionJob = match && sessionProject(match)?.job;
  const { pathname, search } = useLocation();
  const home = courseHome(search, project);
  const sticky = commercialPage(pathname, search);
  const sameCallback = sticky && courseHome(search, sticky.project) === home;
  const primary = "inline-flex min-h-12 items-center justify-center rounded-lg px-5 py-3 font-bold " +
    (light ? "bg-[#103628] text-white hover:bg-[#184935]" : "bg-[#e7c173] text-[#103628] hover:bg-[#f8dca0]");
  const secondary = (sameCallback ? "hidden md:inline-flex " : "inline-flex ") +
    "min-h-11 items-center justify-center font-semibold underline underline-offset-4 " +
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
      {availability === "registered" && (
        <p className="mb-3">Ces cours sont réservés aux candidats déjà inscrits à l’écrit.</p>
      )}
      {availability === "empty" && <p className="mb-3">Aucune date publiée pour cette formule.</p>}
      {availability === "full" && <p className="mb-3">Aucune place disponible pour ce choix.</p>}
      <div className="flex flex-col md:flex-row gap-y-1 gap-x-6 items-stretch md:items-center">
        {onRequest ? (
          <button type="button" className={primary} onClick={onRequest} aria-haspopup="dialog">
            {requestLabel(availability)}
          </button>
        ) : (
          <Link className={primary} to={home + "#planning"}>Voir les sessions</Link>
        )}
        <CallbackLink project={project} className={secondary}>Être rappelé</CallbackLink>
      </div>
      {project?.kind === "initial" && (
        <p className="mt-3 text-sm">
          Vous avez déjà la carte {jobs[project.job]} ?{" "}
          <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            to={withCampaign("/formations/continue-" + project.job, search)}>
            Renouvellement {jobs[project.job]}
          </Link>
        </p>
      )}
      {availability === "registered" && (
        <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="#sessions">
          Déjà inscrit à l’écrit ? Voir les cours
        </a>
      )}
    </div>
  );
}
