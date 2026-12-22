import { useRef, useState, type FormEvent } from "react";
import { Loader2, Lock } from "lucide-react";
import { isAlmaCheckoutURL, validateAlmaRequest } from "@/lib/almaValidation";
import { isSitePreview } from "@/lib/sitePreview";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  const [rhythm, setRhythm] = useState(initial?.rhythm || "");
  const [selected, setSelected] = useState(count);
  const [loading, setLoading] = useState(false);
  const [errorText, setError] = useState("");
  const submitting = useRef(false);
  const { toast } = useToast();
  const preview = isSitePreview();
  const premium = initial?.tier === "premium";
  const label = initial ? formationTitle + (premium ? " Premium" : " Essentiel") : formationTitle;
  const installment = <Monthly price={price} installments={selected} />;

  function fail(title: string) {
    setError(title);
    toast({ title, variant: "destructive" });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (initial && rhythm !== "journee" && rhythm !== "soiree") {
      return fail("Choisissez la journée ou le soir.");
    }
    const offerId = initial
      ? [premium ? "premium" : "initiale", initial.job, rhythm].join("-")
      : product.offerId;
    const title = initial
      ? formationTitle + (premium ? " Premium" : "") + (rhythm === "journee" ? " (Journée)" : " (Soirée)")
      : formationTitle;

    const fields = new FormData(event.currentTarget);
    const value = (key: string) => String(fields.get(key) ?? "").trim();
    const body = {
      // Compatibilité des anciens boutons sans référence. Aucun repli si une référence est refusée.
      ...(offerId === undefined ? { formation_title: title, amount: price } : { offer_id: offerId }),
      installments_count: selected,
      customer_first_name: value("first_name"),
      customer_last_name: value("last_name"),
      customer_email: value("email"),
      customer_phone: value("phone"),
    };
    const checked = validateAlmaRequest(body);
    if (!body.customer_phone || (checked.ok && !checked.value.phone) || (checked.ok === false && ["invalid_customer", "invalid_phone"].includes(checked.error))) {
      return fail("Vérifiez votre nom, votre prénom, votre e-mail et votre téléphone.");
    }
    if (!checked.ok || checked.value.offer.amountCents !== price * 100 || checked.value.offer.title !== title) {
      return fail("Le tarif ou la formule n’a pas pu être vérifié. Contactez l’école au 01 88 75 05 55.");
    }
    if (preview) {
      onClose();
      toast({
        title: "Paiement simulé",
        description: checked.value.offer.title + " · " + price + " € en " + selected + " fois. Aucun envoi à Alma.",
      });
      return;
    }

    submitting.current = true;
    setLoading(true);
    setError("");
    try {
      const { data, error } = await supabase.functions.invoke("create-alma-payment", { body });
      if (error || data?.purchase_amount !== checked.value.offer.amountCents ||
          data?.offer_id !== checked.value.offer.id || data?.installments_count !== selected ||
          data?.processing_status !== "awaiting_authorization" || typeof data?.payment_id !== "string" ||
          !data.payment_id.trim() || !isAlmaCheckoutURL(data.payment_url)) {
        throw new Error("Paiement non confirmé");
      }
      window.location.assign(data.payment_url);
    } catch {
      submitting.current = false;
      setLoading(false);
      fail("Paiement non confirmé. Avant de recommencer, contactez l’école au 01 88 75 05 55.");
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !submitting.current) onClose(); }}>
      <DialogContent className="w-[calc(100%_-_1rem)] z-[130] sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader className="text-left pr-5">
          <DialogTitle className="text-primary">{preview ? "Simulation du paiement" : "Paiement avec Alma"}</DialogTitle>
          <DialogDescription className="text-foreground font-semibold">{label} · {price} € TTC</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          {initial && (
            <fieldset disabled={loading}>
              <legend className="text-sm font-semibold mb-1">Rythme de la formation</legend>
              <div className="grid grid-cols-2 gap-2">
                {[["journee", "5 journées"], ["soiree", "10 soirées"]].map(([value, name]) => (
                  <label key={value} className={"flex items-center gap-2 border rounded-xl min-h-11 px-2 text-sm text-primary cursor-pointer " +
                    (value === rhythm ? "bg-secondary border-primary font-bold" : "")}>
                    <input type="radio" name="rythme" value={value} required checked={value === rhythm}
                      onChange={() => setRhythm(value)} className="accent-primary" />
                    {name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset disabled={loading}>
            <legend className="text-sm font-semibold mb-1">Échéances sans frais</legend>
            <div className="grid grid-cols-3 gap-1">
              {[2, 3, 4].map(n => (
                <button key={n} type="button" aria-pressed={selected === n}
                  className={"rounded-xl border py-2 text-sm " + (selected === n ? "bg-primary text-white" : "text-primary")}
                  onClick={() => setSelected(n)}>
                  <strong className="block">{n}×</strong>
                  <span className="text-xs"><Monthly price={price} installments={n} /></span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2" disabled={loading}>
            <div className="grid min-[370px]:grid-cols-2 gap-2">
              <Label className="grid min-w-0 gap-1">Prénom *<Input name="first_name" autoComplete="given-name" maxLength={100} required /></Label>
              <Label className="grid min-w-0 gap-1">Nom *<Input name="last_name" autoComplete="family-name" maxLength={100} required /></Label>
            </div>
            <Label className="grid min-w-0 gap-1">Email *<Input type="email" name="email" autoComplete="email" maxLength={254} required /></Label>
            <Label className="grid min-w-0 gap-1">Téléphone *<Input type="tel" name="phone" autoComplete="tel" maxLength={32} required /></Label>
          </fieldset>
          {errorText && <p role="alert" className="text-destructive text-sm">{errorText}</p>}
          <p className="text-xs text-muted-foreground">
            {preview ? "Aucune transaction. Utilisez des coordonnées fictives." : "Sous réserve d’acceptation par Alma. Vérifiez les dates et les montants avant de valider. Respectez les dates de votre contrat. L’école confirme votre place séparément."}
          </p>
          <Button type="submit" className="w-full h-auto min-h-12 whitespace-normal px-2" disabled={loading}>
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Redirection vers Alma…</> :
              <><Lock className="h-4 w-4 shrink-0" /><span>{preview ? "Simuler" : "Payer"} en {selected}× · <span className="whitespace-nowrap">{installment}/mois</span></span></>}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
