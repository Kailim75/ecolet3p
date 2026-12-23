import { isSitePreview } from "@/lib/sitePreview";
import { useState } from "react";
import { Lock, Check, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import AlmaCheckout, { Monthly, type PaymentOffer } from "./AlmaCheckout";
import AlmaLogo from "@/components/logo/AlmaLogo";
import { motion, AnimatePresence } from "framer-motion";

/* ── Price formatter ── */
const formatPrice = (amount: number): string => {
  if (Number.isInteger(amount)) {
    return amount >= 1000
      ? amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0") + "€"
      : amount + "€";
  }
  const formatted = amount.toFixed(2).replace(".", ",");
  return formatted + "€";
};

/* ── Types ── */
interface PricingPaymentBlockProps extends PaymentOffer {
  onRegister: () => void;
  registerLabel?: string;
  /** "essentiel" | "premium" — controls visual tier */
  tier?: "essentiel" | "premium";
  /** Label above the card name */
  tierLabel?: string;
  /** Subtitle under the tier name */
  subtitle?: string;
  /** Features checklist */
  features?: string[];
  /** If true, render as a single centered card (wider) */
  single?: boolean;
}

const installmentOptions = [
  { count: 1, label: "1×" },
  { count: 2, label: "2×" },
  { count: 3, label: "3×" },
  { count: 4, label: "4×" },
];

const reassuranceItems = ["0 € de frais", "Sous conditions d’éligibilité"];

const PricingPaymentBlock = ({
  formationTitle,
  initial,
  offerId,
  price,
  onRegister,
  registerLabel = "Demander une place",
  tier = "essentiel",
  tierLabel,
  subtitle,
  features,
  single = false,
}: PricingPaymentBlockProps) => {
  const [selected, setSelected] = useState(4);
  const [showCheckout, setShowCheckout] = useState(false);
  const isPremium = tier === "premium";
  const monthlyFormatted = <Monthly price={price} installments={selected} />;

  const dynamicText =
    selected === 1
      ? `${formatPrice(price)} en une fois`
      : <>{monthlyFormatted}/mois pendant {selected} mois</>;

  const ctaLine1 = selected === 1 ? registerLabel : isSitePreview() ? "Simuler un paiement" : "Payer avec Alma";
  const ctaLine2 =
    selected === 1
      ? formatPrice(price)
      : <>{monthlyFormatted}/mois × {selected} · sans frais</>;

  const handlePay = () => {
    if (selected === 1) {
      onRegister();
    } else {
      setShowCheckout(true);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5, delay: isPremium ? 0 : 0.1 }}
        className={`relative rounded-[20px] p-4 sm:p-6 lg:p-8 transition-all duration-300 hover:-translate-y-1 ${
          single ? "max-w-[520px] mx-auto" : ""
        }`}
        style={{
          background: isPremium
            ? "linear-gradient(180deg, #FFF9E8 0%, #FFFFFF 100%)"
            : "#FFFFFF",
          border: isPremium ? "2px solid hsl(var(--gold))" : "1px solid #E8E8E8",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.06)",
        }}
      >
        {/* Recommended badge */}
        {isPremium && (
          <div
            className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-white text-xs font-bold tracking-wide px-5 py-1.5 rounded-full z-10 whitespace-nowrap"
            style={{
              background: "hsl(var(--primary))",
              boxShadow: "0 4px 12px hsl(var(--primary) / 0.2)",
            }}
          >
            <Star className="w-3.5 h-3.5 fill-white" />
            RECOMMANDÉ
          </div>
        )}

        {/* Tier name */}
        <div className="text-center mb-5 pt-1">
          <p className="text-[13px] font-bold uppercase tracking-[1.5px]" style={{ color: "#515B58" }}>
            {tierLabel || (isPremium ? "PREMIUM" : "ESSENTIEL")}
          </p>
          {subtitle && (
            <p className="text-base font-medium mt-1" style={{ color: "#555" }}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Price */}
        <div className="text-center mb-6">
          <div className="flex items-baseline justify-center gap-0.5">
            <span className="text-[52px] font-extrabold leading-none" style={{ color: "#103628" }}>
              {price >= 1000
                ? price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0")
                : price}
            </span>
            <span className="text-[32px] font-extrabold" style={{ color: "#103628" }}>€</span>
          </div>
          <p className="text-[13px] mt-1" style={{ color: "#515B58" }}>
            TTC
          </p>
        </div>

        {/* Features checklist */}
        {features && features.length > 0 && (
          <div className="mb-6">
            {features.map((feat, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 py-2"
                style={{ borderBottom: i < features.length - 1 ? "1px solid #F5F5F5" : "none" }}
              >
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: "#EAFAF1" }}
                >
                  <Check className="w-3 h-3" style={{ color: "#27AE60" }} />
                </div>
                <span className="text-sm" style={{ color: "#444" }}>{feat}</span>
              </div>
            ))}
          </div>
        )}

        {/* Pill selector */}
        <p className="text-sm font-semibold mb-3" style={{ color: "#1A1A1A" }}>
          Mode de paiement
        </p>
        <div
          className="flex rounded-xl p-1 mb-2"
          style={{ backgroundColor: "#F5F5F5" }}
        >
          {installmentOptions.map((opt) => {
            const isSelected = selected === opt.count;
            return (
              <button
                key={opt.count}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelected(opt.count)}
                className="relative flex-1 h-10 rounded-[10px] text-[15px] font-bold transition-all duration-300 cursor-pointer"
                style={{
                  backgroundColor: isSelected ? "#FFFFFF" : "transparent",
                  color: isSelected ? "#103628" : "#666",
                  fontWeight: isSelected ? 700 : 500,
                  boxShadow: isSelected ? "0 2px 8px rgba(0,0,0,0.1)" : "none",
                }}
              >
                {opt.count === 4 && (
                  <span
                    className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-gold"
                  />

                )}
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Dynamic amount */}
        <AnimatePresence mode="wait">
          <motion.p
            key={selected}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
            className="text-center text-lg md:text-xl font-bold my-4"
            style={{ color: "#103628" }}
          >
            {dynamicText}
          </motion.p>
        </AnimatePresence>

        {/* CTA Button */}
        <Button
          className="w-full h-auto whitespace-normal rounded-[14px] text-white transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
          style={{
            background: "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary)))",
            boxShadow: "0 4px 16px hsl(var(--primary) / 0.18)",
            minHeight: "56px",
          }}
          onClick={handlePay}
        >
          <Lock className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="flex flex-col items-start leading-tight">
            <span className="text-base font-bold">{ctaLine1}</span>
            <span className="text-[13px] font-normal">{ctaLine2}</span>
          </span>
        </Button>

        {/* Reassurance grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-4">
          {reassuranceItems.map((text) => (
            <span key={text} className="flex items-center gap-1.5 text-[13px]" style={{ color: "#515B58" }}>
              <Check className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "#27AE60" }} />
              {text}
            </span>
          ))}
        </div>

        {/* Alma branding */}
        <div className="flex items-center justify-center gap-2 mt-5 pt-4" style={{ borderTop: "1px solid #F0F0F0" }}>
          <span className="text-xs" style={{ color: "#767676" }}>Paiement sécurisé par</span>
          <AlmaLogo className="h-[18px] opacity-70" />
        </div>
      </motion.div>

      {showCheckout && (
        <AlmaCheckout
          product={{ price, formationTitle, initial, offerId }}
          count={selected}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </>
  );
};

export default PricingPaymentBlock;
