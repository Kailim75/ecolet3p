import { isSitePreview } from "@/lib/sitePreview";
import { useState, useRef, useEffect } from "react";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import SeoH1Text from "@/components/seo/SeoH1Text";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Home, ChevronRight, Star, Users,
  Phone, ArrowRight, Shield, Clock, FileSearch, Briefcase
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import { noteGoogle, libelleAvisGoogle } from "@/lib/avis";
import SimulatorLevel1 from "@/components/simulator/SimulatorLevel1";
import SimulatorLevel2 from "@/components/simulator/SimulatorLevel2";
import LeadCaptureForm from "@/components/simulator/LeadCaptureForm";
import StatutJuridiqueGuide from "@/components/simulator/StatutJuridiqueGuide";
import type { SimulationInputs, SimulationResult } from "@/components/simulator/SimulatorLevel1";
import { supabase } from "@/integrations/supabase/client";

export function IncomeSimulator() {
  const [step, setStep] = useState<"level1" | "capture" | "level2">("level1");
  const [inputs, setInputs] = useState<SimulationInputs | null>(null);
  const [results, setResults] = useState<SimulationResult | null>(null);
  const submitting = useRef(false);
  const [simCount, setSimCount] = useState<number | null>(null);
  const level2Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isSitePreview()) return;
    supabase.rpc("get_simulation_count").then(({ data }) => {
      if (data !== null) setSimCount(Number(data));
    });
  }, []);

  const handleResultsReady = async (inp: SimulationInputs, res: SimulationResult) => {
    setInputs(inp);
    setResults(res);
    if (isSitePreview() || submitting.current) return;
    submitting.current = true;
    try {
      await supabase.from("simulations").insert({
        profession: inp.profession,
        hours_per_day: inp.hoursPerDay,
        days_per_week: inp.daysPerWeek,
        avg_fare: inp.avgFare,
        rides_per_hour: inp.ridesPerHour,
        monthly_revenue: res.monthlyRevenue,
        monthly_charges: res.monthlyCharges,
        monthly_net: res.monthlyNet,
        simulation_level: 1,
      });
    } catch {
      // Non-blocking
    } finally {
      submitting.current = false;
    }
  };

  const handleUnlockLevel2 = (inp: SimulationInputs) => {
    setInputs(inp);
    setStep("capture");
    setTimeout(() => level2Ref.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  const handleLeadSuccess = () => {
    setStep("level2");
    setTimeout(() => level2Ref.current?.scrollIntoView({ behavior: "smooth" }), 200);
  };

  return (
    <div className="pt-income">
      {isSitePreview() && <p className="mt-2 text-sm text-foreground">Aperçu sans envoi. Vos calculs restent sur cet écran.</p>}
      {simCount !== null && simCount > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-full bg-secondary border text-foreground text-sm"
        >
          <Users className="w-4 h-4" />
          <span className="font-bold text-foreground">{simCount.toLocaleString("fr-FR")}</span> {simCount === 1 ? "simulation réalisée" : "simulations réalisées"}
        </motion.div>
      )}
      {/* Audit */}
      <section className="section-padding bg-background">
        <div className="container-custom">
          <div className="max-w-xl mx-auto">
            {/* Level 1 */}
            <div className="card-t3p">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">1</div>
                <h2 className="text-lg font-bold text-foreground">Pré-audit express</h2>
                <span className="text-xs bg-secondary text-primary px-2 py-0.5 rounded-full font-semibold ml-auto">Gratuit</span>
              </div>
              <SimulatorLevel1
                onUnlockLevel2={handleUnlockLevel2}
                onResultsReady={handleResultsReady}
              />
            </div>

            {/* Statut juridique guide - shown after L1 results */}
            {inputs && results && (
              <div className="card-t3p mt-8 border-2 border-primary/10">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg font-bold text-foreground">Guide statut juridique</h2>
                  <span className="text-xs bg-secondary text-primary px-2 py-0.5 rounded-full font-semibold ml-auto">Inclus</span>
                </div>
                <StatutJuridiqueGuide inputs={inputs} results={results} />
              </div>
            )}

            {/* Level 2 gate / form */}
            <div ref={level2Ref} className="mt-8">
              {step === "capture" && inputs && results && (
                <div className="card-t3p border-2 border-primary/20">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">2</div>
                    <h2 className="text-lg font-bold text-foreground">Audit stratégique complet</h2>
                    <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full font-semibold ml-auto">12 mois</span>
                  </div>
                  <LeadCaptureForm
                    inputs={inputs}
                    results={results}
                    onSuccess={handleLeadSuccess}
                  />
                </div>
              )}

              {step === "level2" && inputs && results && (
                <div className="card-t3p border-2 border-primary/20">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">2</div>
                    <h2 className="text-lg font-bold text-foreground">Rapport stratégique</h2>
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold ml-auto flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Débloqué
                    </span>
                  </div>
                  <p className="mb-5 text-sm text-foreground">
                    <strong>Hypothèses de la projection.</strong> Le scénario « Avec ECOLE T3P » suppose un démarrage plus rapide,
                    un prix moyen supérieur de 15 % et jusqu’à 20 % de courses en plus par heure, dans la limite de quatre.
                    Ces hypothèses ne mesurent aucun gain observé ou garanti par la formation.
                  </p>
                  <SimulatorLevel2 inputs={inputs} basicResults={results} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}

const AuditRentabilite = () => {
  const auditSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Audit Rentabilité Chauffeur Professionnel – ECOLE T3P",
    description: "Audit stratégique gratuit pour évaluer votre rentabilité en tant que chauffeur VTC, Taxi ou VMDTR. Projection 12 mois et plan d'action personnalisé.",
    provider: { "@type": "EducationalOrganization", name: "ECOLE T3P", url: "https://ecolet3p.fr" },
    applicationCategory: "FinanceApplication",
    offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
  };

  return (
    <Layout>
      <DynamicSEOHead
        pageUrl="/audit-rentabilite"
        defaultTitle="Audit Rentabilité Chauffeur VTC Taxi VMDTR | ECOLE T3P"
        defaultDescription="Audit stratégique gratuit : évaluez votre rentabilité en VTC, Taxi ou VMDTR. Pré-audit instantané + rapport détaillé 12 mois avec plan d'action personnalisé par ECOLE T3P."
        canonicalUrl="https://ecolet3p.fr/audit-rentabilite"
        ogImage="https://ecolet3p.fr/og-image.jpg"
      >
        <script type="application/ld+json">{JSON.stringify(auditSchema)}</script>
      </DynamicSEOHead>

      {/* Breadcrumb */}
      <div className="bg-muted py-3 border-b border-border mt-[72px] lg:mt-20">
        <div className="container-custom">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary transition-colors flex items-center gap-1">
              <Home className="w-4 h-4" /> Accueil
            </Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-foreground font-medium">Audit Rentabilité</span>
          </nav>
        </div>
      </div>

      {/* Hero */}
      <section className="py-14 lg:py-20 bg-primary">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-white/15 text-white border border-white/20 mb-6">
              <FileSearch className="w-4 h-4" /> Audit stratégique gratuit
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-[24px] md:text-[34px] lg:text-[44px] font-bold text-white leading-tight mb-4">
              <SeoH1Text path="/audit-rentabilite" accentClassName="text-gold" />
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-white/80 text-base md:text-lg max-w-2xl mx-auto">
              Évaluez votre potentiel de revenus en 30 secondes. Pré-audit instantané — puis débloquez votre <strong className="text-white">rapport stratégique 12 mois</strong> personnalisé.
            </motion.p>
          </div>
        </div>
      </section>

      {/* Reassurance */}
      <section className="bg-muted py-4 border-b border-border">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: Users, value: "3 métiers", label: "Taxi, VTC, moto-taxi" },
              { icon: Star, value: `${noteGoogle}/5`, label: libelleAvisGoogle },
              { icon: Clock, value: "30 sec", label: "pré-audit gratuit" },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <s.icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <span className="stat-number text-base leading-tight">{s.value}</span>
                  <span className="block text-xs text-muted-foreground">{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <IncomeSimulator />

      {/* CTA Final */}
      <section className="py-16 bg-primary">
        <div className="container-custom text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Prêt à concrétiser ces revenus ?
            </h2>
            <p className="text-white/80 mb-4 max-w-2xl mx-auto">
              En salle à 990 € avec conduite et véhicule d’examen ou en ligne à 596 € avec pratique en supplément sur devis.
            </p>
            <p className="text-white font-semibold mb-8">
              Frais du premier examen CMA inclus · Paiement en 4× sans frais
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/formations" className="btn-cta-orange px-10 py-4 text-lg font-bold rounded-lg inline-flex items-center gap-2">
                Voir nos formations <ArrowRight className="w-5 h-5" />
              </Link>
              <a href="tel:+33188750555" className="text-white/80 hover:text-white font-semibold inline-flex items-center gap-2 text-lg">
                <Phone className="w-5 h-5" /> 01 88 75 05 55
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default AuditRentabilite;
