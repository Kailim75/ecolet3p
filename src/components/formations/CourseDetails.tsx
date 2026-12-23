import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

interface CourseDetailsProps {
  compact: boolean;
  heading?: "h2" | "h3";
  title: ReactNode;
  desktopTitleClass: string;
  children: ReactNode;
}

/** Sur téléphone, le navigateur gère le clavier et conserve le texte dans la page. */
export default function CourseDetails({
  compact, heading: Heading = "h3", title, desktopTitleClass, children,
}: CourseDetailsProps) {
  if (!compact) return (
    <>
      <Heading className={desktopTitleClass}>{title}</Heading>
      {children}
    </>
  );

  return (
    <details className="group rounded-xl border border-border bg-card">
      <summary className="cursor-pointer list-none rounded-xl focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <Heading className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-left text-base font-semibold leading-snug text-primary">
          <span className="flex min-w-0 items-center gap-2">{title}</span>
          <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 group-open:rotate-180" />
        </Heading>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
