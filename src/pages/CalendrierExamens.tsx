import { useState } from "react";
import { ArrowRight, CalendarDays, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import SeoH1Text from "@/components/seo/SeoH1Text";
import CMAConditionsSection from "@/components/formations/CMAConditionsSection";
import { jour, useCmaCalendar } from "@/hooks/useCmaCalendar";
import { DEPARTEMENTS_IDF } from "@/data/departementsIdfData";
import { convocations, pratiqueParSession, sourcesCma } from "@/data/cma2027";
import tarifs from "@/data/tarifs.json";

const droits = [
  ["Examen complet", tarifs.fraisExamenCMA, tarifs.cma2027.examenComplet],
  ["Passerelle (mobilité professionnelle)", tarifs.fraisExamenPasserelle, tarifs.cma2027.passerelle],
  ["Pratique seule (admission)", tarifs.fraisAdmissionSeule, tarifs.cma2027.admissionSeule],
];

const CalendrierExamens = () => {
  const { exams, closed: cloturee, next } = useCmaCalendar();
  const [session, setSession] = useState("");
  const [departement, setDepartement] = useState("");
  const pratique = pratiqueParSession[session]?.[departement];

  return (
    <Layout>
      <DynamicSEOHead
        pageUrl="/calendrier-examens"
        defaultTitle="Examens CMA 2027 en Île-de-France | École T3P"
        defaultDescription="Retrouvez les dates des écrits Taxi, VTC et VMDTR en Île-de-France, les clôtures à midi, les droits CMA et le calendrier pratique."
      />
      <section className="bg-[#f8f6ed] pt-[120px] pb-8 md:pt-[136px] md:pb-12">
        <div className="container-custom text-[#143b2e]">
          <p className="flex items-center gap-2 text-sm font-bold text-[#805c15]">
            <CalendarDays aria-hidden="true" size={18} />
            Île-de-France · Taxi, VTC et moto-taxi
          </p>
          <h1 className="mt-3 mb-4 text-3xl md:text-5xl font-bold tracking-tight">
            <SeoH1Text path="/calendrier-examens" />
          </h1>
          <p className="max-w-3xl leading-relaxed">
            L’inscription à un cours ne réserve pas de place à l’examen. La CMA doit valider votre dossier et votre
            paiement avant la clôture, à midi, heure de Paris.
          </p>
          <div className="mt-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-8">
            {next && (
              <div className="border-l-4 border-[#bd9545] pl-4">
                <p className="text-sm">Prochaine clôture des inscriptions à l’écrit</p>
                <p className="text-xl font-bold">{jour(next.cutoff)} à 12 h</p>
                <p>Épreuves à partir du {jour(next.written)}</p>
              </div>
            )}
            <Link to="/#planning" className="inline-flex items-center gap-2 rounded-full bg-[#153d30] px-5 py-3 font-semibold text-white hover:bg-[#245441]">
              Voir les dates de cours <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
        </div>
      </section>

      <div className="container-custom py-10 md:py-14 text-[#143b2e]">
        <h2 className="text-2xl font-bold">Épreuves écrites de 2027</h2>
        <p className="mt-2 mb-5">Les dates sont prévisionnelles. Seule votre convocation confirme le jour, l’heure et le lieu.</p>
        <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {exams.map(({ written, cutoff }) => {
            const closed = cloturee(cutoff);
            const nearest = next?.written === written;
            return (
              <li key={written} className={`rounded-2xl border p-5 ${nearest ? "bg-[#f8f6ed] border-[#bd9545]" : "border-[#dde5dc]"}`}>
                <p className="text-sm">Écrit à partir du</p>
                <h3 className="text-xl font-bold"><time dateTime={written}>{jour(written)}</time></h3>
                <div className="mt-3 border-t border-[#d6dfd6] pt-3">
                  <p className={`text-sm font-semibold ${closed ? "text-[#566660]" : "text-[#805c15]"}`}>
                    {closed ? "Inscriptions closes depuis le" : nearest ? "Prochaine clôture le" : "Clôture le"}
                  </p>
                  <time dateTime={cutoff}>{jour(cutoff)} à 12 h</time>
                  {convocations[written.slice(0, 7)] && (
                    <p className="mt-2 text-sm">Convocations prévues du {convocations[written.slice(0, 7)]}.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <a href={sourcesCma.ecrit} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-3 font-semibold underline underline-offset-4">
          Consulter le calendrier de l’écrit (PDF) <ExternalLink size={16} aria-hidden="true" />
        </a>

        <h2 className="mt-6 text-2xl font-bold">Épreuve pratique</h2>
        <p className="mt-2 max-w-3xl">
          Après la réussite de l’écrit, consultez le calendrier d’admission de votre département.
          Votre convocation est disponible dans votre dossier sur <a className="underline" href="https://www.exament3p.fr/" target="_blank" rel="noopener noreferrer">ExamenT3P</a>.
        </p>
        <div className="my-4 grid max-w-3xl gap-4 rounded-2xl border border-[#dde5dc] p-4 sm:grid-cols-2 sm:p-6">
          <label className="min-w-0 font-semibold">
            Session de l’écrit
            <select className="mt-2 w-full rounded-lg border border-[#afc1b2] bg-white p-3 font-normal" value={session} onChange={(e) => setSession(e.target.value)}>
              <option value="">Choisir la session</option>
              {exams.map(({ written }) => (
                <option key={written} value={written.slice(0, 7)}>À partir du {jour(written)}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0 font-semibold">
            Département d’examen
            <select className="mt-2 w-full rounded-lg border border-[#afc1b2] bg-white p-3 font-normal" value={departement} onChange={(e) => setDepartement(e.target.value)}>
              <option value="">Choisir le département</option>
              {DEPARTEMENTS_IDF.map(({ code, nom }) => <option key={code} value={code}>{code} · {nom}</option>)}
            </select>
          </label>
          <div role="status" className="sm:col-span-2 rounded-xl bg-[#f8f6ed] p-4">
            {pratique ? (
              <>
                <p className="font-bold">Période prévisionnelle de conduite</p>
                <p className="mb-2 text-lg">{pratique[0]}</p>
                <p className="text-sm text-[#805c15]">
                  {cloturee(pratique[1]) ? "Inscriptions closes depuis le" : "Clôture des inscriptions à la pratique le"} {jour(pratique[1])} à 12 h.
                </p>
              </>
            ) : "Choisissez votre session et votre département pour connaître la période de conduite et la clôture des inscriptions."}
          </div>
        </div>
        <a href={sourcesCma.pratique} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-3 font-semibold underline underline-offset-4">
          Consulter le calendrier pratique (PDF) <ExternalLink size={16} aria-hidden="true" />
        </a>

        <section id="frais-cma" className="mt-6 scroll-mt-24">
          <h2 className="text-2xl font-bold">Frais d’examen CMA</h2>
          <p className="mt-2 max-w-3xl">
            Le premier examen est inclus dans nos formations initiales et passerelles, y compris en ligne.
            En cas de nouvel essai, les frais CMA restent à votre charge. Le montant indiqué par la CMA sur votre dossier fait foi.
          </p>
          <div className="my-4 max-w-3xl overflow-hidden rounded-xl border border-[#dde5dc]">
            <table className="w-full table-fixed text-sm sm:text-base">
              <caption className="sr-only">Barèmes des droits d’inscription à l’examen T3P</caption>
              <thead className="bg-[#153d30] text-white">
                <tr>
                  <th scope="col" className="w-2/5 p-3 text-left">Épreuve</th>
                  <th scope="col" className="p-2">En 2026</th>
                  <th scope="col" className="p-2">Dès le 1<sup>er</sup> janvier 2027</th>
                </tr>
              </thead>
              <tbody>
                {droits.map(([type, ancien, nouveau]) => (
                  <tr className="border-t border-[#dde5dc] text-center" key={type}>
                    <th scope="row" className="p-3 text-left font-medium [overflow-wrap:anywhere]">{type}</th>
                    <td>{ancien} €</td>
                    <td className="bg-[#f8f6ed] font-bold">{nouveau} €</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a className="font-semibold underline underline-offset-4" href={sourcesCma.site} target="_blank" rel="noopener noreferrer">
            Vérifier les dates et les tarifs auprès de la CMA Île-de-France
          </a>
        </section>
        <CMAConditionsSection />
      </div>
    </Layout>
  );
};

export default CalendrierExamens;
