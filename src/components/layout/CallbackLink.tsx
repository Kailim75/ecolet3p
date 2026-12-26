import { lazy, Suspense, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { courseHome } from "@/components/formations/courseLinks";
import type { Project } from "@/components/preview52/types";

const CallbackDialog = lazy(() => import("./CallbackDialog"));

type Props = {
  visit?: boolean;
  project?: Project;
  className: string;
  children: ReactNode;
  /** Le menu mobile se ferme à l’ouverture. Son bouton reprend alors le focus. */
  onOpen?: () => HTMLElement | null;
};

export default function CallbackLink({ visit, project, className, children, onOpen }: Props) {
  const { search } = useLocation();
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);

  return (
    <>
      <Link
        className={className}
        to={courseHome(search, project) + (visit ? "#visite" : "#rappel")}
        data-visit={visit ? "" : undefined}
        aria-haspopup="dialog"
        onClick={(event) => {
          // Un nouvel onglet conserve le lien partageable. Sur place, ne jamais
          // démonter la fiche ni perdre la position dans les sessions.
          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          setTrigger(onOpen?.() ?? event.currentTarget);
        }}
      >
        {children}
      </Link>
      {trigger && (
        <Suspense fallback={<span role="status" className="sr-only">Chargement du formulaire…</span>}>
          <CallbackDialog visit={visit} project={project} trigger={trigger} onClose={() => setTrigger(null)} />
        </Suspense>
      )}
    </>
  );
}
