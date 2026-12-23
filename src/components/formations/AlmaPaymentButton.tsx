import { isSitePreview } from "@/lib/sitePreview";
import { useState } from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import AlmaLogo from "@/components/logo/AlmaLogo";
import AlmaCheckout, { type PaymentOffer } from "./AlmaCheckout";

export default function AlmaPaymentButton(product: PaymentOffer) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="w-full h-auto min-h-11 px-2 whitespace-normal border-primary/30 text-primary hover:bg-primary/5 text-sm mt-2"
        onClick={() => setOpen(true)}
      >
        <CreditCard className="h-4 w-4 shrink-0" />
        {isSitePreview() ? "Simulation · Payer en plusieurs fois avec Alma" : "Payer en plusieurs fois avec Alma"}
      </Button>
      <div className="flex items-center justify-center gap-1.5 mt-1.5">
        <span className="text-[11px] text-muted-foreground">Sous réserve d’éligibilité</span>
        <AlmaLogo className="h-3" />
      </div>
      {open && <AlmaCheckout product={product} count={4} onClose={() => setOpen(false)} />}
    </>
  );
}
