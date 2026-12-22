import { GoogleReviews } from "@/components/formations/SchoolCommitments";
import { useState } from "react";
import tarifs from "@/data/tarifs.json";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import SeoH1Text from "@/components/seo/SeoH1Text";
import { motion } from "framer-motion";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import AlmaLogo from "@/components/logo/AlmaLogo";
import { useQuoteModal } from "@/components/quote/QuoteModalContext";
import {
  ArrowRight, CreditCard, Clock, Moon, Car, Key,
  CheckCircle2,
  BookOpen, FileText, Monitor, Headphones, UserCheck,
} from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

const installment = (tarifs.initiale / 4).toFixed(2).replace(".", ",") + " €";
const jobs = [["vtc", "VTC"], ["taxi", "Taxi"], ["vmdtr", "Moto-taxi"]] as const;

// Dates fixées par le contrat et Alma. La simulation ne déclenche aucun paiement.
function AlmaSimulationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
      <DialogContent className="z-[130] w-[calc(100%_-_2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader className="pr-4 text-left">
          <DialogTitle className="text-forest">Simulation en 4 fois avec Alma</DialogTitle>
          <DialogDescription>Formation du soir · {tarifs.initiale} € au total</DialogDescription>
        </DialogHeader>
        <ol className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map(number => (
            <li key={number} className="rounded-xl border border-primary/10 bg-primary/5 py-3 px-1 text-center">
              <span className="block text-xs text-muted-foreground">Échéance {number}</span>
              <strong className="block text-base text-primary tabular-nums whitespace-nowrap">{installment}</strong>
            </li>
          ))}
        </ol>
        <p className="text-sm text-foreground">
          Cette simulation ne déclenche aucun paiement. Sous réserve d’acceptation, Alma vous indique les dates avant validation.
        </p>
        <Button type="button" onClick={onClose} className="w-full btn-cta-orange">Fermer la simulation</Button>
      </DialogContent>
    </Dialog>
  );
}

// ── Page Component ────────────────────────────────────
const FormuleSoiree = () => {
  const { openQuoteModal } = useQuoteModal();
  const [showAlmaSimulation, setShowAlmaSimulation] = useState(false);

  const badges = [
    { icon: Clock, label: "10 soirées sur 2 semaines" },
    { icon: Moon, label: "Du lundi au vendredi de 18 h à 21 h 30" },
    { icon: Car, label: "2 h de conduite incluses" },
    { icon: Key, label: "Véhicule fourni à l'examen" },
  ];

  const includes = [
    { icon: BookOpen, label: "Formation théorique incluse" },
    { icon: FileText, label: "Frais du premier examen CMA inclus" },
    { icon: Monitor, label: "Accès à T3P Campus" },
    { icon: BookOpen, label: "Quiz interactifs" },
    { icon: Car, label: "2 h de conduite" },
    { icon: Key, label: "Véhicule le jour de l'examen" },
    { icon: FileText, label: "Support pédagogique" },
    { icon: Headphones, label: "Suivi personnalisé" },
  ];

  const faqs = [
    {
      q: "Puis-je payer en plusieurs fois ?",
      a: `Oui, vous pouvez demander 4 mensualités de ${installment} sans frais, sous réserve d’acceptation par Alma.`,
    },
    {
      q: "Puis-je changer d'option en cours de formation ?",
      a: "Oui, sous réserve de disponibilité, vous pouvez basculer de l'option soirée à journée (ou inversement) en contactant notre secrétariat.",
    },
    {
      q: "Que faire si je rate l'examen ?",
      a: "Si vous échouez à l’écrit, le retour en cours est inclus. Si vous échouez à la conduite, l’école fournit le véhicule pour le deuxième passage. Les nouveaux frais CMA restent à votre charge.",
    },
  ];

  return (
    <Layout>
      <DynamicSEOHead
        pageUrl="/formations/formule-soiree"
        defaultTitle="Formation Soirée Taxi VTC 990€ | ECOLE T3P"
        defaultDescription="Formez-vous le soir au métier de Taxi, VTC ou VMDTR. Sessions 18h-21h30 à Montrouge. Théorie et premier examen inclus. Paiement en 4 fois sous conditions."
      />

      {/* BLOC 1 — Hero */}
      <section className="bg-forest text-primary-foreground pt-24 pb-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-forest via-forest to-forest/90" />
        <div className="container-custom relative z-10 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
            <p className="text-gold text-sm font-bold uppercase tracking-wider mb-3">Option Soirée</p>
            <h1 className="text-3xl md:text-5xl font-black mb-4 leading-tight text-white">
              <SeoH1Text path="/formations/formule-soiree" />
            </h1>
            <p className="mb-3 text-white">10 soirées du lundi au vendredi, de 18 h à 21 h 30.</p>
            <div className="text-5xl md:text-7xl font-black text-white mb-4">{tarifs.initiale} €</div>
            <p className="mx-auto max-w-xl mb-2 text-white">Formation théorique, premier examen CMA, 2 h de conduite et véhicule d’examen inclus.</p>
            <p className="mx-auto max-w-xl mb-5 text-sm text-white/90">Après un premier échec, retour en cours pour l’écrit ou véhicule pour le deuxième passage pratique. Les nouveaux frais CMA restent à votre charge.</p>

            {/* Alma highlight */}
            <button
              onClick={() => setShowAlmaSimulation(true)}
              className="inline-flex items-center gap-2 bg-cream/95 rounded-2xl px-4 py-3 mx-auto mb-2 hover:bg-white transition-colors shadow-lg cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-forest shrink-0" />
              <AlmaLogo className="h-4 w-12 shrink-0" />
              <span className="text-sm font-bold text-forest">Simuler <span className="whitespace-nowrap">4 × {installment}</span></span>
            </button>
            <p className="text-sm mb-6 text-white/90">Sans frais, sous réserve d’acceptation par Alma.</p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg" className="btn-cta-orange text-base px-8">
                <a href="#dates-du-soir">
                  Voir les dates du soir <ArrowRight className="w-5 h-5 ml-2" />
                </a>
              </Button>
              <Button variant="outline" size="lg" onClick={() => openQuoteModal()}
                className="bg-transparent border-white/40 text-white hover:bg-white/10 text-base px-8">
                Demander un devis
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="dates-du-soir" className="scroll-mt-24 bg-card border-b border-primary/10">
        <div className="container-custom py-8 text-center">
          <h2 className="text-xl font-bold text-forest">Choisissez votre métier pour voir les prochaines soirées</h2>
          <div className="mx-auto mt-4 grid max-w-xl gap-2 sm:grid-cols-3">
            {jobs.map(([id, label]) => (
              <Button key={id} asChild className="min-h-11">
                <a href={"/?objectif=premiere-carte&metier=" + id + "&rythme=soir#planning"}>
                  {label} <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </a>
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-3">L’école confirme votre place après vérification de votre dossier.</p>
        </div>
      </section>

      {/* BLOC 3 — Badges résumé */}
      <section className="bg-background py-10">
        <div className="container-custom">
          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 md:grid-cols-4 gap-3">
            {badges.map((b, i) => (
              <motion.div
                key={b.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                className="flex items-center gap-3 bg-card rounded-xl p-4 border border-border/50"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <b.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="text-sm font-semibold text-foreground">{b.label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* BLOC 4 — Programme */}
      <section className="bg-card py-12 md:py-16">
        <div className="container-custom max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-black text-forest text-center mb-8">Programme semaine par semaine</h2>
          <Accordion type="single" collapsible defaultValue="s1" className="space-y-3">
            <AccordionItem value="s1" className="border rounded-xl px-5 bg-background">
              <AccordionTrigger className="font-bold text-forest">
                <span className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-black text-primary">1</span>
                  Semaine 1 — Fondamentaux
                </span>
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm space-y-2 pb-4">
                <p>• Réglementation du transport public particulier de personnes</p>
                <p>• Géographie et orientation professionnelle</p>
                <p>• Modules théoriques : sécurité, gestion, relation client</p>
                <p>• Accès à T3P Campus pour réviser entre les séances</p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="s2" className="border rounded-xl px-5 bg-background">
              <AccordionTrigger className="font-bold text-forest">
                <span className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-black text-primary">2</span>
                  Semaine 2 — Révisions et examens blancs
                </span>
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm space-y-2 pb-4">
                <p>• Révisions intensives et examens blancs</p>
                <p>• Préparation aux épreuves écrites de la CMA</p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <div className="mt-4 rounded-xl border border-gold/60 bg-background p-5 text-sm">
            <h3 className="mb-2 text-base font-bold text-forest">Après les cours, les épreuves sur convocation</h3>
            <p>La CMA vous convoque à l’écrit. Après réussite de l’écrit, l’épreuve pratique fait l’objet d’une convocation distincte. L’école organise avec vous les 2 h de conduite et fournit le véhicule pour l’examen.</p>
          </div>
        </div>
      </section>

      {/* BLOC 5 — Ce qui est inclus */}
      <section className="bg-background py-12 md:py-16">
        <div className="container-custom max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-black text-forest text-center mb-8">Ce qui est inclus</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {includes.map((item) => (
              <div key={item.label} className="flex items-center gap-3 p-4 bg-card rounded-xl border border-border/50">
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm font-medium text-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BLOC 6 — Financement (Alma only — CPF interdit) */}
      <section className="bg-card py-12 md:py-16">
        <div className="container-custom max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-black text-forest text-center mb-8">Financement</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-background rounded-2xl p-6 border border-border/50 text-center">
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <UserCheck className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-bold text-forest mb-2">Autofinancement</h3>
              <p className="text-sm text-muted-foreground mb-3">Les modalités et dates de règlement par carte ou virement sont précisées dans votre contrat.</p>
              <p className="text-2xl font-black text-primary">{tarifs.initiale} €</p>
            </div>
            <div className="bg-cream rounded-2xl p-5 border border-gold/50 text-center">
              <div className="mx-auto mb-3">
                <AlmaLogo className="h-8 mx-auto" />
              </div>
              <h3 className="font-bold text-forest mb-2">Paiement en 4× sans frais</h3>
              <p className="text-sm text-muted-foreground mb-3">4 mensualités de {installment} sous réserve d’acceptation par Alma.</p>
              <Button onClick={() => setShowAlmaSimulation(true)} className="btn-cta-orange">
                Voir la simulation <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      <GoogleReviews />

      {/* BLOC 8 — FAQ */}
      <section className="bg-card py-12 md:py-16">
        <div className="container-custom max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-black text-forest text-center mb-8">Questions fréquentes</h2>
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`} className="border rounded-xl px-5 bg-background">
                <AccordionTrigger className="font-semibold text-forest text-sm">{faq.q}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground pb-4">{faq.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <AlmaSimulationModal open={showAlmaSimulation} onClose={() => setShowAlmaSimulation(false)} />
    </Layout>
  );
};

export default FormuleSoiree;
