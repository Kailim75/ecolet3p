import { Link } from "react-router-dom";
import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { getSessionFormat } from "@/lib/sessionFormat";
import {
  categoryLabel, fetchPublicSessions, publicHours, publicLocation, publicPrice,
  publicTitle, spotsLeft, type PublicSession,
} from "@/lib/publicSessions";
import StepPreRegistrationForm from "./StepPreRegistrationForm";

type Props = { category?: string; limit?: number };

const FormationsSessionsSection = ({ category, limit }: Props) => {
  const [sessions, setSessions] = useState<PublicSession[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<PublicSession | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setSelected(null);
    fetchPublicSessions({ category, limit }).then((rows) => {
      if (cancelled) return;
      setSessions(rows);
      setStatus("ready");
    }).catch(() => {
      if (!cancelled) setStatus("error");
    });
    return () => { cancelled = true; };
  }, [category, limit, retry]);

  if (status === "ready" && !sessions.length && (category || limit)) return null;

  return (
    <section id="sessions" className="py-10 md:py-16 bg-white scroll-mt-14">
      <div className="container-custom">
        <div className="text-center mb-8">
          <h2 className="text-2xl md:text-3xl font-black text-foreground mb-2">Prochaines sessions</h2>
          {status === "loading" && <p role="status">Chargement des sessions…</p>}
          {status === "error" && (
            <p role="alert">
              Le calendrier est indisponible.{" "}
              <button type="button" className="underline" onClick={() => setRetry(n => n + 1)}>Réessayer</button>
              {" ou "}<Link to="/contact" className="underline">nous contacter</Link>.
            </p>
          )}
          {status === "ready" && (
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {sessions.length
                ? "Choisissez votre session et demandez une préinscription. Notre équipe confirmera votre place."
                : <>Aucune date à venir pour le moment. <Link className="underline" to="/contact">Demander un rappel</Link></>}
            </p>
          )}
        </div>

        {status === "ready" && (
          <div className={`grid sm:grid-cols-2 gap-4 ${limit === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {sessions.map((session) => {
              const spots = spotsLeft(session);
              const fmt = getSessionFormat(session.start_time);
              return (
                <article key={session.id} className="card-t3p flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide bg-primary/10 text-primary">
                      {categoryLabel(session.formations.category)}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide ${fmt.className}`}>
                      <fmt.Icon className="w-3 h-3" />{fmt.label}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-primary leading-snug">{publicTitle(session)}</h3>
                  <div className="flex items-center gap-2 text-sm">
                    <CalendarDays className="w-4 h-4 text-primary shrink-0" />
                    {formatSessionPeriod(session.start_date, session.end_date)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4 text-primary shrink-0" />
                    <span className="whitespace-pre-line">{publicHours(session)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4 text-primary shrink-0" />{publicLocation(session)}
                  </div>
                  <div className="mt-auto pt-3 border-t border-border space-y-3">
                    <p className="text-sm text-primary">Tarif de la formation · <strong>{publicPrice(session)}</strong></p>
                    {spots > 0 ? (
                      <>
                        <p className="flex items-center gap-1.5 text-sm font-medium">
                          <Users className="w-4 h-4 text-primary" />
                          {spots === 1 ? "1 place disponible" : `${spots} places disponibles`}
                        </p>
                        <button type="button" className="btn-cta-orange rounded-lg py-3 px-3 text-sm font-semibold w-full"
                          onClick={() => setSelected(session)}>
                          Me préinscrire
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center justify-between flex-wrap gap-2 text-sm">
                        <span className="font-bold text-destructive">Complet</span>
                        <Link className="underline" to="/contact">Demander un rappel</Link>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {(limit || category) && (
          <div className="text-center mt-6">
            <Link to="/formations#sessions" className="text-primary font-semibold underline">
              Voir toutes les formations et sessions
            </Link>
          </div>
        )}
        {selected && (
          <StepPreRegistrationForm
            key={selected.id}
            isOpen
            onClose={() => setSelected(null)}
            defaultFormation={publicTitle(selected)}
            category={selected.formations.category}
            formationTitle={publicTitle(selected)}
            continueMode={selected.formations.category.startsWith("continue-")}
            initialSessionId={selected.id}
          />
        )}
      </div>
    </section>
  );
};
export default FormationsSessionsSection;
