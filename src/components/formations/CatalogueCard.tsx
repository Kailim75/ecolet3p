import { courseLabel } from "./courseLinks";
import { motion, type Easing } from "framer-motion";
import { Moon, Sun, ArrowRight, Clock, CheckCircle2, GraduationCap, IdCard, MapPin, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import PrefetchLink from "@/components/ui/PrefetchLink";
import AlmaLogo from "@/components/logo/AlmaLogo";
import AlmaPaymentButton from "@/components/formations/AlmaPaymentButton";
import type { FormationOffer } from "@/data/offreCatalogueData";

const smoothEase: Easing = [0.22, 1, 0.36, 1];
const staggerItem = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: smoothEase } }
};

interface CatalogueCardProps {
  formation: FormationOffer;
  onRegister?: (formation: FormationOffer) => void;
  compact?: boolean;
}

const CatalogueCard = ({ formation, onRegister, compact = false }: CatalogueCardProps) => {
  const isSoiree = formation.format === "soiree";
  const bridge = formation.category === "passerelle";
  const features = formation.features?.slice(0, compact ? (bridge ? 2 : 0) : 4) ?? [];
  if (formation.category === "initiale") features.unshift("Formation théorique incluse");
  if (bridge) features.unshift("Formation théorique incluse pour les épreuves spécifiques");
  const hasAlma = formation.price >= 150;
  const mobility = formation.id === "mobilite-75" || formation.id === "mobilite-92";
  const Icon = mobility ? MapPin
    : bridge ? ArrowLeftRight
    : formation.category === "continue" || formation.id === "renouvellement-carte-pro" ? IdCard
    : GraduationCap;
  const linkLabel = mobility ? "Voir les dates" : "En savoir plus";

  return (
    <motion.div
      variants={staggerItem}
      whileHover={{ y: -6, boxShadow: "0 24px 50px -12px hsl(var(--primary) / 0.22)" }}
      className="card-premium group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card hover:border-gold"
    >
      <div className={`h-1 w-full ${isSoiree ? "bg-forest" : "bg-gold"}`} />
      <div className={`flex flex-1 flex-col ${compact ? "p-5" : "p-5 lg:p-6"}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-xl bg-secondary p-2 text-forest">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          {formation.format && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-bold text-forest">
              {isSoiree ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
              {isSoiree ? "Soirée" : "Journée"}
            </span>
          )}
        </div>
        <div className="mb-3">
          <div className="min-w-0">
            <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors leading-tight">
              {courseLabel(formation.title)}
            </h3>
            {formation.subtitle && (
              <p className="text-sm text-muted-foreground mt-1">{formation.subtitle}</p>
            )}
          </div>
        </div>

        {/* Duration */}
        {!bridge && !mobility && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-3">
            <Clock className="w-3.5 h-3.5" />
            <span>{formation.duration}</span>
          </div>
        )}

        {/* Accroche */}
        {formation.accroche && (
          <p className="text-sm text-muted-foreground italic mb-3">{formation.accroche}</p>
        )}

        {/* Features */}
        {features.length > 0 && (
          <ul className="space-y-1.5 mb-4">
            {features.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Price */}
        <div className="mt-auto mb-4 pt-3 border-t border-border">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-black text-primary">{formation.price}€</span>
            {formation.priceAlt && (
              <span className="text-sm text-muted-foreground">
                / {formation.priceAlt}€ <span className="text-[10px]">(individuel)</span>
              </span>
            )}
          </div>
          {hasAlma && (
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="text-sm font-semibold text-forest">
                ou 4 × {(formation.price / 4).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} €{formation.priceAlt ? " en groupe" : ""}
              </span>
              <AlmaLogo className="h-3.5" />
            </div>
          )}
        </div>

        {/* CTAs */}
        <div className="flex flex-col gap-2">
          <Button
            className="min-h-11 w-full px-2 font-bold text-sm btn-cta-orange"
            onClick={() => onRegister?.(formation)}
          >
            Demander une place <ArrowRight className="w-4 h-4 ml-1 arrow-nudge" />
          </Button>
          {hasAlma && (
            <AlmaPaymentButton
              offerId={formation.id}
              formationTitle={formation.title + (formation.format ? (isSoiree ? " (Soirée)" : " (Journée)") : "")}
              price={formation.price}
            />
          )}
          <Button variant="ghost" className="min-h-11 w-full text-sm font-semibold text-forest underline underline-offset-4 hover:bg-secondary hover:text-forest" asChild>
            <PrefetchLink to={formation.link} aria-label={`${linkLabel} · ${courseLabel(formation.title)}${formation.format ? (isSoiree ? " du soir" : " en journée") : ""}`}>
              {linkLabel}
            </PrefetchLink>
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default CatalogueCard;
