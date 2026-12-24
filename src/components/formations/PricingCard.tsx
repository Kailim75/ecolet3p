import { courseLabel } from "./courseLinks";
import { Euro, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import AlmaPaymentButton from "./AlmaPaymentButton";

interface PricingCardProps {
  title: string;
  offerId?: string;
  price: number;
  duration: string;
  features?: string[];
  examFees?: string;
  onRegister: () => void;
  registerLabel?: string;
}

const PricingCard = ({ title, offerId, price, duration, features, examFees, onRegister, registerLabel = "Demander une place" }: PricingCardProps) => {
  const monthly = Math.ceil((price / 4) * 100) / 100;
  const examLabel = examFees || "Frais du premier examen CMA inclus";

  return (
    <div className="rounded-2xl border-2 border-primary/20 bg-card p-8 shadow-lg relative overflow-hidden">
      <div className="absolute top-0 right-0 bg-primary text-white text-xs font-bold px-4 py-1 rounded-bl-lg">
        POPULAIRE
      </div>

      <h3 className="text-xl font-bold text-foreground mb-1">{courseLabel(title)}</h3>
      <p className="text-sm text-muted-foreground mb-6">Durée : {duration}</p>

      <div className="mb-6">
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-black text-primary">{price}€</span>
          <span className="text-muted-foreground text-sm">TTC</span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Soit <span className="font-semibold text-foreground">{monthly.toFixed(2).replace(".", ",")}€/mois</span> en 4× sans frais
        </p>
        <div className="mt-3 px-3 py-2 bg-primary/10 border border-primary/20 rounded-lg">
          <p className="text-sm font-bold text-primary text-center">
            ✓ {examLabel}
          </p>
        </div>
      </div>

      {features && features.length > 0 && (
        <ul className="space-y-2 mb-6">
          {features.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      )}

      <Button className="w-full whitespace-normal h-auto min-h-12 text-base" size="lg" onClick={onRegister}>
        <Euro className="h-4 w-4 mr-2" />
        {registerLabel}
      </Button>

      {offerId
        ? <AlmaPaymentButton offerId={offerId} formationTitle={title} price={price} />
        : <p className="text-sm text-primary mt-3 text-center">Choisissez le métier visé ci-dessus pour simuler ou préparer le paiement.</p>}
    </div>
  );
};

export default PricingCard;
