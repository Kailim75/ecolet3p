import { useState } from "react";
import { almaOffers } from "@/lib/almaValidation";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export interface PaymentOffer {
  price: number;
  formationTitle: string;
  /** Catalogue, passerelles et packs, dont le rythme est déjà connu. */
  offerId?: string;
  /** Fiches initiales. Le rythme est indépendant du niveau choisi. */
  initial?: {
    job: "taxi" | "vtc" | "vmdtr";
    tier: "essentiel" | "premium";
    rhythm?: "journee" | "soiree";
  };
}

export function Monthly({ price, installments }: { price: number; installments: number }) {
  const approx = (price * 100) % installments ? "≈ " : "";
  return <span className="whitespace-nowrap tabular-nums">{approx}{(price / installments).toFixed(2).replace(".", ",")} €</span>;
}

export default function AlmaCheckout({ product, count, onClose }: {
  product: PaymentOffer;
  count: number;
  onClose: () => void;
}) {
  const { price, initial, formationTitle } = product;
  const [selected, setSelected] = useState([2, 3, 4].includes(count) ? count : 4);
  const title = initial?.tier === "premium" ? formationTitle + " Premium" : formationTitle;
  // Une simulation est anonyme, y compris sur le domaine public. Les références
  // des deux rythmes d’une même formation ont le même prix.
  const references = initial
    ? (initial.rhythm ? [initial.rhythm] : ["journee", "soiree"]).map(when =>
      [initial.tier === "premium" ? "premium" : "initiale", initial.job, when].join("-"))
    : [product.offerId];
  const valid = references.every(id => {
    const offer = almaOffers.find(o => o.id === id);
    return offer?.amountCents === price * 100 &&
      (initial ? offer.title.replace(/ \((Journée|Soirée)\)$/, "") === title : offer.title === title);
  });
  const period = initial?.rhythm === "soiree" ? " (Soirée)" : initial?.rhythm === "journee" ? " (Journée)" : "";
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="w-[calc(100%_-_1rem)] z-[130] sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader className="text-left pr-5">
          <DialogTitle className="text-primary">Simulation avec Alma</DialogTitle>
          <DialogDescription className="text-foreground font-semibold">{title}{period}</DialogDescription>
        </DialogHeader>
        {valid ? <>
          <fieldset>
            <legend className="text-sm font-semibold mb-2">Total de {price} € TTC · Échéances indicatives</legend>
            <div className="grid grid-cols-3 gap-1">
              {[2, 3, 4].map(n => (
                <button key={n} type="button" aria-pressed={selected === n}
                  className={"rounded-xl border py-2 text-sm " + (selected === n ? "bg-primary text-white" : "text-primary")}
                  onClick={() => setSelected(n)}>
                  <strong className="block">{n} fois</strong>
                  <span className="text-xs"><Monthly price={price} installments={n} /></span>
                </button>
              ))}
            </div>
          </fieldset>
          <p role="status" className="text-primary font-bold">{selected} × <Monthly price={price} installments={selected} /> sans frais</p>
          <p className="text-sm">Aucun paiement ni réservation. Le centre confirme votre dossier, votre contrat et les dates de règlement. Seules les modalités prévues au contrat et acceptées par Alma sont possibles.</p>
          <a className="text-sm font-semibold underline" href="/paiement#modalites">Comprendre le règlement</a>
        </> : <p role="alert">Le tarif ou la formule est à vérifier avec l’école au 01 88 75 05 55.</p>}
        <Button type="button" onClick={onClose}>Fermer la simulation</Button>
      </DialogContent>
    </Dialog>
  );
}
