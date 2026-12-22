import tarifs from "@/data/tarifs.json";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import SeoH1Text from "@/components/seo/SeoH1Text";
import { motion } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import {
  Shield, CreditCard, CheckCircle, Lock,
  ArrowRight, Clock, Smartphone, Home, BadgeCheck
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import AlmaLogo from "@/components/logo/AlmaLogo";


const smoothEase = [0.22, 1, 0.36, 1] as const;

const steps = [
  {
    number: "1",
    icon: CreditCard,
    title: "Choisissez votre échéancier",
    description:
      "Choisissez le paiement en 2, 3 ou 4 fois parmi les options proposées sur la fiche de votre formation. Consultez le montant de chaque échéance avant de continuer.",
  },
  {
    number: "2",
    icon: Smartphone,
    title: "Remplissez le formulaire sécurisé",
    description:
      "Indiquez votre prénom, votre nom, votre e-mail et votre téléphone. Alma examine votre demande et précise les dates avant validation.",
  },
  {
    number: "3",
    icon: BadgeCheck,
    title: "Attendez la confirmation de l’école",
    description:
      "L’école vérifie votre dossier et les disponibilités avant de confirmer votre place. Pour les formations avec examen, la CMA valide séparément votre inscription à l’épreuve.",
  },
];

const advantages = [
  {
    icon: Shield,
    title: "0 € de frais",
    description: "Les paiements en plusieurs fois proposés par l’école sont sans frais. Vérifiez le montant total avant de valider.",
  },
  {
    icon: BadgeCheck,
    title: "Sous conditions d'éligibilité",
    description: "Le paiement en plusieurs fois est accordé par Alma sous conditions d'éligibilité, vérifiées lors de votre demande.",
  },
  {
    icon: Lock,
    title: "Paiement chez Alma",
    description: "Saisissez vos coordonnées bancaires uniquement sur la page de paiement d’Alma.",
  },
  {
    icon: Clock,
    title: "Prélèvement automatique",
    description: "Les prélèvements suivent votre échéancier. Vérifiez les dates prévues dans votre contrat et sur la page Alma.",
  },
  {
    icon: CheckCircle,
    title: "Suivi de votre inscription",
    description: "Vérifiez la date de votre session avec l’école. Le paiement seul ne confirme ni votre place ni votre inscription à l’examen.",
  },
];

const pricingExamples = [
  { formation: "Formation initiale en salle", price: tarifs.initiale },
  { formation: "Formation initiale Premium", price: tarifs.initialePremium },
  { formation: "Formation continue VTC (14 h)", price: tarifs.continueVTC },
  { formation: "Formation continue Taxi ou taxi-moto (14 h)", price: tarifs.continueTaxi },
];

const faqs = [
  {
    question: "Qui peut bénéficier du paiement en plusieurs fois ?",
    answer:
      "Le paiement en plusieurs fois s'adresse aux personnes majeures résidant en France métropolitaine et titulaires d'une carte bancaire Visa ou Mastercard. L'accord reste soumis aux conditions d'éligibilité d'Alma.",
  },
  {
    question: "Y a-t-il des frais supplémentaires ?",
    answer:
      "Non, aucun. Le paiement en 2×, 3× ou 4× est strictement sans frais. Le montant total payé est exactement le prix de la formation affiché sur notre site.",
  },
  {
    question: "Comment fonctionne le prélèvement ?",
    answer:
      "Alma indique les dates et les montants de vos prélèvements avant la validation. Conservez votre échéancier. Pour une formation que vous financez à titre individuel, suivez le contrat signé avec le centre. Aucun règlement n’est exigé pendant les dix premiers jours. Le premier versement est ensuite limité à 30 % du prix et le solde suit le déroulement de la formation.",
  },
  {
    question: "Que se passe-t-il si ma demande est refusée ?",
    answer:
      "Si Alma ne peut pas valider votre demande, vous pouvez régler en une seule fois par carte bancaire ou nous contacter au 01 88 75 05 55 pour trouver une solution adaptée.",
  },
  {
    question: "Puis-je rembourser par anticipation ?",
    answer:
      "Consultez votre échéancier ou contactez Alma pour connaître les modalités de remboursement anticipé de votre dossier.",
  },
  {
    question: "Quelles formations sont éligibles au paiement en plusieurs fois ?",
    answer:
      "Toutes nos formations initiales (Taxi, VTC, VMDTR) en formule Journée ou Soirée sont éligibles au paiement en 2×, 3× ou 4× sans frais via Alma.",
  },
];

const installmentLabel = (price: number, count: number) =>
  ((price * 100) % count ? "≈ " : "") + (price / count).toFixed(2).replace(".", ",") + " €";

// Le retour navigateur est informatif. Il ne valide aucun paiement ni aucune inscription.
function CheckoutReturn() {
  const [query] = useSearchParams();
  const status = query.get("payment");
  if (!["return", "cancelled", "refused"].includes(status ?? "")) return null;
  const title = status === "cancelled" ? "Paiement interrompu"
    : status === "refused" ? "Demande non acceptée" : "Retour depuis Alma";
  return (
    <section role="status" className="mx-auto mt-6 w-[calc(100%_-_2rem)] max-w-2xl rounded-xl border border-gold/60 bg-cream p-5 text-forest">
      <h2 className="mb-2 text-xl font-bold">{title}</h2>
      <p>Cette page ne confirme ni votre règlement ni votre inscription. Avant toute nouvelle tentative, vérifiez le statut dans votre espace Alma ou contactez l’école au <a href="tel:+33188750555" className="whitespace-nowrap font-bold underline">01 88 75 05 55</a>.</p>
    </section>
  );
}

const Paiement = () => {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <Layout>
      <DynamicSEOHead
        pageUrl="/paiement"
        defaultTitle="Paiement en 4× sans Frais — Alma | ECOLE T3P"
        defaultDescription="Payez votre formation Taxi, VTC ou VMDTR en 2, 3 ou 4 fois sans frais avec Alma, sous conditions d'éligibilité."
      >
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </DynamicSEOHead>

      {/* Breadcrumb — décalé de la hauteur de l'en-tête fixe */}
      <div className="bg-muted/30 py-3 border-b mt-[72px] lg:mt-20">
        <div className="container mx-auto px-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to="/" className="flex items-center gap-1">
                    <Home className="h-4 w-4" />
                    Accueil
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Paiement en plusieurs fois</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      <CheckoutReturn />

      {/* Hero */}
      <section className="py-16 lg:py-24 bg-gradient-to-br from-primary/5 via-background to-secondary/5 overflow-hidden relative">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-secondary rounded-full blur-3xl" />
        </div>
        <div className="container mx-auto px-4 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: smoothEase }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="flex items-center justify-center gap-4 mb-6">
              <span className="text-2xl font-black text-primary">ÉCOLE <span className="text-accent">T3P</span></span>
              <span className="text-xl font-bold text-muted-foreground">×</span>
              <AlmaLogo className="h-10" />
            </div>

            <h1 className="text-3xl lg:text-5xl font-bold mb-6 leading-tight">
              <SeoH1Text path="/paiement" accentClassName="text-primary" />
            </h1>

            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Grâce à notre partenariat avec Alma, financez votre formation Taxi, VTC ou VMDTR
              en toute sérénité. Aucun frais supplémentaire, sous conditions d'éligibilité.
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <Button size="lg" asChild>
                <Link to="/formations">
                  <ArrowRight className="mr-2 h-5 w-5" />
                  Voir nos formations
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="tel:+33188750555">📞 01 88 75 05 55</a>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3 étapes */}
      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <Badge className="mb-4">Simple et rapide</Badge>
            <h2 className="text-2xl lg:text-4xl font-bold mb-4">Comment ça marche ?</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Du choix de vos échéances à la confirmation de votre inscription.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.15 }}
                  className="relative text-center p-6 rounded-2xl border border-border/40 bg-card shadow-sm"
                >
                  <div
                    className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                    style={{ backgroundColor: "hsl(var(--forest))" }}
                  >
                    {step.number}
                  </div>
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto mt-4 mb-4"
                    style={{ backgroundColor: "hsl(var(--gold) / .18)" }}
                  >
                    <Icon className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Avantages */}
      <section className="py-16 lg:py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <Badge className="mb-4">Vos garanties</Badge>
            <h2 className="text-2xl lg:text-4xl font-bold mb-4">
              Pourquoi choisir le paiement Alma ?
            </h2>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {advantages.map((adv, i) => {
              const Icon = adv.icon;
              return (
                <motion.div
                  key={adv.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                  className="p-6 rounded-2xl border border-border/40 bg-card"
                >
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                    style={{ backgroundColor: "hsl(var(--gold) / .18)" }}
                  >
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-bold mb-2">{adv.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{adv.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tableau récapitulatif */}
      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <Badge className="mb-4">Tarifs</Badge>
            <h2 className="text-2xl lg:text-4xl font-bold mb-4">
              Exemples de mensualités
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Ces exemples sont indicatifs. Les échéances peuvent varier de quelques centimes pour tenir compte des arrondis. Vérifiez le montant final et les options proposées par Alma.
            </p>
          </motion.div>

          <ul className="space-y-3 md:hidden">
            {pricingExamples.map(ex => (
              <li key={ex.formation} className="rounded-xl border border-gold/50 bg-card p-3">
                <h3 className="font-bold text-forest">{ex.formation}</h3>
                <p className="mb-2 text-sm">Total de {ex.price} €</p>
                <dl className="grid gap-1">
                  {[2, 3, 4].map(count => (
                    <div className="flex items-center justify-between rounded-lg bg-primary/5 px-3 py-2" key={count}>
                      <dt>En {count} fois</dt>
                      <dd className="font-bold text-forest tabular-nums whitespace-nowrap">{installmentLabel(ex.price, count)}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden md:block max-w-3xl mx-auto overflow-x-auto" tabIndex={0} role="region" aria-label="Exemples de mensualités">
            <table className="w-full text-sm border border-border/60 rounded-xl overflow-hidden">
              <thead>
                <tr className="bg-primary/5">
                  <th className="text-left p-4 font-bold">Formation</th>
                  <th className="text-center p-4 font-bold">Total</th>
                  <th className="text-center p-4 font-bold">2×</th>
                  <th className="text-center p-4 font-bold">3×</th>
                  <th className="text-center p-4 font-bold">4×</th>
                </tr>
              </thead>
              <tbody>
                {pricingExamples.map((ex) => (
                  <tr key={ex.formation} className="border-t border-border/40">
                    <td className="p-4 font-medium">{ex.formation}</td>
                    <td className="text-center p-4">{ex.price} €</td>
                    <td className="text-center p-4">{installmentLabel(ex.price, 2)}</td>
                    <td className="text-center p-4">{installmentLabel(ex.price, 3)}</td>
                    <td className="text-center p-4 font-bold text-primary">
                      {installmentLabel(ex.price, 4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 lg:py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <Badge className="mb-4">FAQ</Badge>
            <h2 className="text-2xl lg:text-4xl font-bold mb-4">
              Questions fréquentes sur le paiement
            </h2>
          </motion.div>

          <div className="max-w-2xl mx-auto">
            <Accordion type="single" collapsible className="space-y-3">
              {faqs.map((faq, index) => (
                <AccordionItem
                  key={index}
                  value={`faq-${index}`}
                  className="border border-border/40 rounded-xl px-6 bg-card"
                >
                  <AccordionTrigger className="text-left font-semibold text-sm md:text-base py-4">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="py-16 lg:py-20 bg-gradient-to-r from-primary/10 to-secondary/10">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-2xl lg:text-3xl font-bold mb-4">
              Prêt à démarrer votre formation ?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
              Choisissez votre parcours et payez à votre rythme. Votre avenir professionnel commence ici.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button size="lg" asChild>
                <Link to="/formations/taxi">Formation Taxi</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/formations/vtc">Formation VTC</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/formations/vmdtr">Formation VMDTR</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default Paiement;
