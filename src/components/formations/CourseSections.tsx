import { ArrowRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { withCampaign } from "./courseLinks";

// Les ancres natives conservent le rythme et la campagne de la fiche en cours.
export function CourseNavigation() {
  const link = "flex min-h-11 items-center justify-center px-2 font-bold text-forest underline decoration-gold decoration-2 underline-offset-4 hover:bg-secondary";
  return (
    <nav aria-label="Sur cette fiche" className="sticky top-[72px] z-20 border-b border-border bg-white lg:top-20">
      <div className="mx-auto grid max-w-lg grid-cols-[1fr_1fr_1.5fr] divide-x divide-border py-1 text-sm sm:grid-cols-3 sm:text-base">
        <a href="#sessions" className={link}>Dates</a>
        <a href="#tarifs" className={link}>Tarifs</a>
        <a href="#programme" className={link}>Programme</a>
      </div>
    </nav>
  );
}

type Article = { title: string; path: string } & ({ desc: string } | { description: string });

export function CourseArticles({ links }: { links?: Article[] }) {
  const { search } = useLocation();
  if (!links?.length) return null;
  return (
    <section className="bg-muted py-8 md:py-12">
      <div className="container-custom">
        <h2 className="section-title mb-5 text-center">Articles utiles</h2>
        <ul className="mx-auto grid max-w-4xl gap-3 md:grid-cols-3">
          {links.map(link => (
            <li key={link.path}>
              <Link to={withCampaign(link.path, search)}
                className="group flex h-full items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-gold">
                <div>
                  <h3 className="text-sm font-bold text-primary group-hover:underline">{link.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{"desc" in link ? link.desc : link.description}</p>
                </div>
                <ArrowRight aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-accent" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
