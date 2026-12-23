import { Link } from "react-router-dom";
import { CalendarDays, ArrowRight } from "lucide-react";
import { jour, useCmaCalendar } from "@/hooks/useCmaCalendar";

const NextCMASessionBanner = () => {
  const { next } = useCmaCalendar();
  if (!next) return null;
  return (
    <section className="py-8 md:py-12">
      <div className="container-custom">
        <div className="rounded-2xl border border-[#dfd5bb] bg-[#f8f6ed] p-5 md:p-8 flex flex-col md:flex-row md:items-center gap-5 text-[#153d30]">
          <CalendarDays aria-hidden="true" size={28} className="shrink-0 text-[#805c15]" />
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg mb-1">Écrit CMA à partir du {jour(next.written)}</h3>
            <p className="text-sm">
              Dossier et paiement à faire valider par la CMA avant le <strong>{jour(next.cutoff)} à 12 h</strong>, heure de Paris.
            </p>
          </div>
          <Link className="inline-flex items-center gap-2 font-semibold underline underline-offset-4" to="/calendrier-examens">
            Calendrier et frais CMA <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
};
export default NextCMASessionBanner;
