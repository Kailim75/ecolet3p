import { Link, useLocation } from "react-router-dom";
import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { usePublicSchedule } from "@/hooks/usePublicSchedule";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { getSessionFormat } from "@/lib/sessionFormat";
import {
  categoryLabel, publicHours, publicLocation, publicPrice,
  publicTitle, spotsLeft, type PublicSession,
} from "@/lib/publicSessions";
import { courseAvailability, orderSessions, requiresCma, type CourseAvailability } from "./catalogueOffer";
import { canRequest, compatible, deadline, sessionProject } from "@/components/preview52/schedule";
import CallbackLink from "@/components/layout/CallbackLink";
import { courseLabel, withCampaign } from "./courseLinks";
import type { Project } from "@/components/preview52/types";
import StepPreRegistrationForm from "./StepPreRegistrationForm";

type Props = {
  category?: string;
  limit?: number;
  onNext?: (row: PublicSession | undefined) => void;
  preferred?: Project;
  onAvailability?: (state: CourseAvailability) => void;
  /** Ouvre la demande de dates de la page, avec son métier et son objectif. */
  onRequestDates?: () => void;
};

const FormationsSessionsSection = ({ category, limit, onNext, preferred, onAvailability, onRequestDates }: Props) => {
  const { search } = useLocation();
  const { rows: sessions, status, onRetry } = usePublicSchedule(category);
  const [selected, setSelected] = useState<PublicSession | null>(null);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  const dates = orderSessions(sessions, now).slice(0, limit);
  useEffect(() => { setSelected(null); }, [category, limit]);

  // Réutiliser la liste publique pour le haut de page. Les places complètes
  // ou réservées aux élèves déjà inscrits à l’écrit restent dans le calendrier.
  const next = onNext && status === "ready"
    ? dates.find(row =>
        canRequest(row, false, now) &&
        (!preferred || compatible(row, preferred)) &&
        (row.web_mode !== "distance" || preferred?.kind === "renew" || preferred?.format === "distance"),
      )
    : undefined;
  useEffect(() => { onNext?.(next); }, [onNext, next]);
  const availability = status !== "ready" ? status
    : preferred && onAvailability ? courseAvailability(sessions, preferred, now) : "open";
  useEffect(() => { onAvailability?.(availability); }, [onAvailability, availability]);

  // Sans session ouverte, la page propose les prochaines dates sans inventer de créneau.
  const noneOpen = !!onRequestDates && status === "ready" && !dates.some(row => canRequest(row, false, now));
  if (!selected && status === "ready" && !dates.length && (category || limit) && !onRequestDates) return null;

  return (
    <section id="sessions" tabIndex={-1} className="py-7 md:py-10 bg-white scroll-mt-16">
      <div className="container-custom">
        <div className="text-center mb-5 md:mb-8">
          <h2 className="text-2xl md:text-3xl font-black text-foreground mb-2">Prochaines sessions</h2>
          {status === "loading" && <p role="status">Chargement des sessions…</p>}
          {status === "error" && (
            <p role="alert">
              Le calendrier est indisponible.{" "}
              <button type="button" className="underline" onClick={onRetry}>Réessayer</button>
              {" ou "}<Link to={withCampaign("/contact", search)} className="underline">nous contacter</Link>.
            </p>
          )}
          {status === "ready" && (
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {dates.length
                ? category?.startsWith("continue-") || category === "mobilite-taxi"
                  ? "Choisissez votre stage. L’école vous confirme ensuite votre place."
                  : "L’école confirme votre place après vérification. L’inscription à l’examen est une démarche distincte."
                : onRequestDates
                  ? "Aucune session publiée pour le moment."
                  : <>Aucune date à venir pour le moment. <Link className="underline" to={withCampaign("/contact", search)}>Demander un rappel</Link></>}
            </p>
          )}
        </div>

        {status === "ready" && (
          <div className={`grid sm:grid-cols-2 gap-4 ${limit === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {dates.map((session) => {
              const spots = spotsLeft(session);
              const closed = requiresCma(session, now);
              const cutoff = deadline(session);
              const fmt = getSessionFormat(session.start_time);
              return (
                <article key={session.id} className="card-t3p flex flex-col gap-2 border-t-4 border-t-gold p-4 md:gap-3 md:p-6">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide bg-primary/10 text-primary">
                      {categoryLabel(session.formations.category)}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide ${fmt.className}`}>
                      <fmt.Icon className="w-3 h-3" />{fmt.label}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-primary leading-snug">{courseLabel(publicTitle(session))}</h3>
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
                  {closed ? (
                    <p className="text-sm rounded-lg bg-amber-50 text-amber-950 p-3">
                      Inscriptions à l’écrit closes. Dossier et paiement déjà validés par la CMA obligatoires.
                    </p>
                  ) : cutoff && spots > 0 && (
                    <p className="text-sm font-semibold">Clôture CMA le {formatSessionPeriod(cutoff)} à midi.</p>
                  )}
                  <div className="mt-auto pt-3 border-t border-border space-y-3">
                    <p className="text-sm text-primary">Tarif de la formation · <strong>{publicPrice(session)}</strong></p>
                    {spots > 0 ? (
                      <>
                        {!closed && <p className="flex items-center gap-1.5 text-sm font-medium">
                          <Users className="w-4 h-4 text-primary" />
                          {spots === 1 ? "1 place disponible" : `${spots} places disponibles`}
                        </p>}
                        <button type="button" className={`rounded-lg py-3 px-3 text-sm font-semibold w-full ${closed ? "border border-primary text-primary hover:bg-primary/5" : "bg-primary text-white hover:bg-primary/90"}`}
                          onClick={() => setSelected(session)}>
                          {closed ? "Déjà inscrit à l’écrit" : "Demander une place"}
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center justify-between flex-wrap gap-2 text-sm">
                        <span className="font-bold text-destructive">Complet</span>
                        <CallbackLink project={sessionProject(session) ?? preferred} className="underline">Demander un rappel</CallbackLink>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {noneOpen && (
          <div className="mx-auto mt-6 max-w-xl rounded-xl border border-[#c9a24a] bg-[#fdf6e3] p-5 text-center text-[#103628]">
            <p className="font-bold">
              {dates.length ? "Aucune session ouverte aux nouvelles inscriptions pour le moment." : "Les prochaines dates ne sont pas encore publiées."}
            </p>
            <p className="mt-1 text-sm">L’école vous envoie les dates dès leur publication. Cette demande ne réserve pas de place.</p>
            <button type="button" aria-haspopup="dialog" onClick={onRequestDates}
              className="mt-4 inline-flex min-h-12 items-center justify-center rounded-lg bg-[#103628] px-5 py-3 font-bold text-white hover:bg-[#184935]">
              Recevoir les prochaines dates
            </button>
          </div>
        )}
        {(limit || category) && (
          <div className="text-center mt-6">
            <Link to={withCampaign("/formations#sessions", search)} className="text-primary font-semibold underline">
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
            initialSession={selected}
          />
        )}
      </div>
    </section>
  );
};
export default FormationsSessionsSection;
