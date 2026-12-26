import { ArrowUpRight, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { avisGoogle, libelleAvisGoogle, noteGoogle, urlAvisGoogle } from "@/lib/avis";

const surveyDate = new Date(avisGoogle.releveLe + "T12:00Z").toLocaleDateString("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Paris",
});

export function GoogleReviews() {
  return (
    <section className="bg-muted/40 px-4 py-8">
      <div className="mx-auto flex max-w-4xl flex-col items-start gap-5 rounded-2xl border border-gold/40 bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-forest">
            <Star className="h-5 w-5 shrink-0 fill-gold text-gold" aria-hidden="true" />
            {noteGoogle}/5 sur {libelleAvisGoogle}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Note relevée le <time dateTime={avisGoogle.releveLe}>{surveyDate}</time> pour le centre de Montrouge.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-3">
          <a className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-forest px-4 py-2 font-semibold text-white hover:underline"
            href={urlAvisGoogle} target="_blank" rel="noopener noreferrer">
            Lire les avis sur Google <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link className="text-sm font-semibold text-forest underline underline-offset-4" to="/nos-chiffres">
            Consulter nos indicateurs
          </Link>
        </div>
      </div>
    </section>
  );
}

export function ExamSupport() {
  return (
    <div className="mx-auto mt-6 max-w-4xl rounded-2xl bg-forest p-5 text-left text-white sm:p-7">
      <h3 className="text-xl font-bold text-white">Et si vous échouez au premier passage ?</h3>
      <p className="mt-1 text-sm text-white/90">Pour toutes nos formations avec examen, en salle et en ligne.</p>
      <div className="my-4 grid gap-3 sm:grid-cols-2">
        <p><strong className="block text-gold">À l’écrit</strong>Vous pouvez reprendre les cours sans repayer la formation.</p>
        <p><strong className="block text-gold">À la conduite</strong>Nous fournissons le véhicule pour le deuxième passage.</p>
      </div>
      <p className="border-t border-white/25 pt-3 text-sm font-medium">Les nouveaux frais d’examen CMA restent à votre charge.</p>
    </div>
  );
}
