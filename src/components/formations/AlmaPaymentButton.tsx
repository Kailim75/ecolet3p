import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, Loader2 } from "lucide-react";
import AlmaLogo from "@/components/logo/AlmaLogo";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AlmaPaymentButtonProps {
  offerId: string;
  formationTitle: string;
  price: number; // in euros
}

const installmentOptions = [
  { count: 2, label: "2×" },
  { count: 3, label: "3×" },
  { count: 4, label: "4×" },
] as const;
type Installments = typeof installmentOptions[number]["count"];

const AlmaPaymentButton = ({ offerId, formationTitle, price }: AlmaPaymentButtonProps) => {
  const [open, setOpen] = useState(false);
  const [selectedInstallments, setSelectedInstallments] = useState<Installments>(3);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
  });
  const { toast } = useToast();

  // Le verrou bloque aussi un double clic avant le rendu du bouton désactivé.
  const pending = useRef<{ cancelled: boolean } | null>(null);
  useEffect(() => {
    const cancel = () => {
      if (pending.current) pending.current.cancelled = true;
    };
    window.addEventListener("pagehide", cancel);
    return () => {
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, [offerId, price]);

  const monthlyAmount = (price / selectedInstallments).toFixed(2).replace(".", ",");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending.current) return;
    if (!form.first_name.trim() || !form.last_name.trim() || !form.email.trim()) {
      toast({ title: "Veuillez remplir tous les champs obligatoires", variant: "destructive" });
      return;
    }
    const phone = form.phone.replace(/\s/g, "");
    if (phone && !/^\+?\d{9,15}$/.test(phone)) {
      toast({ title: "Vérifiez votre numéro de téléphone", variant: "destructive" });
      return;
    }
    const expected = Math.round(price * 100);
    if (!offerId || !Number.isSafeInteger(expected) || expected <= 0
      || !installmentOptions.some(({ count }) => count === selectedInstallments)) {
      toast({ title: "Actualisez la page pour vérifier cette offre.", variant: "destructive" });
      return;
    }

    const request = { cancelled: false };
    pending.current = request;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-alma-payment", {
        body: {
          offer_id: offerId,
          installments_count: selectedInstallments,
          customer_first_name: form.first_name.trim(),
          customer_last_name: form.last_name.trim(),
          customer_email: form.email.trim(),
          ...(phone ? { customer_phone: phone } : {}),
        },
      });
      if (request.cancelled) return;
      if (error || !data) throw new Error();
      if (data.purchase_amount !== expected) {
        toast({
          title: "Le tarif affiché n’a pas pu être confirmé",
          description: "Actualisez la page et vérifiez le prix avant de poursuivre.",
          variant: "destructive",
        });
        return;
      }
      if (typeof data.payment_url !== "string") throw new Error();
      const url = new URL(data.payment_url);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error();
      window.location.assign(url.href);
    } catch {
      if (!request.cancelled) toast({
        title: "Impossible de poursuivre le paiement",
        description: "Actualisez la page ou contactez-nous au 01 88 75 05 55.",
        variant: "destructive",
      });
    } finally {
      pending.current = null;
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="w-full border-primary/30 text-primary hover:bg-primary/5 text-sm mt-2"
        disabled={loading}
        onClick={() => setOpen(true)}
      >
        <CreditCard className="h-4 w-4 mr-2" />
        Payer en plusieurs fois avec Alma
      </Button>
      <div className="flex items-center justify-center gap-1.5 mt-1.5">
        <span className="text-[10px] text-muted-foreground">Propulsé par</span>
        <AlmaLogo className="h-3" />
      </div>

      <Dialog open={open} onOpenChange={(next) => {
        if (!next && pending.current) pending.current.cancelled = true;
        setOpen(next);
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">Paiement en plusieurs fois</DialogTitle>
            <DialogDescription>
              {formationTitle} — {price}€ TTC
            </DialogDescription>
          </DialogHeader>

          {/* Installment selector */}
          <div className="flex gap-2 mb-4">
            {installmentOptions.map((opt) => (
              <button
                key={opt.count}
                type="button"
                disabled={loading}
                onClick={() => setSelectedInstallments(opt.count)}
                className={`flex-1 rounded-lg border-2 py-3 px-2 text-center transition-colors ${
                  selectedInstallments === opt.count
                    ? "border-primary bg-primary/10 text-primary font-bold"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                <span className="block text-lg font-bold">{opt.label}</span>
                <span className="block text-xs">
                  {(price / opt.count).toFixed(2).replace(".", ",")}€/mois
                </span>
              </button>
            ))}
          </div>

          <div className="bg-accent/50 rounded-lg p-3 mb-4 text-center">
            <p className="text-sm text-muted-foreground">
              {selectedInstallments} mensualités de{" "}
              <span className="font-bold text-foreground">{monthlyAmount}€</span>
              {" "}sans frais
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="alma-first-name">Prénom *</Label>
                <Input
                  id="alma-first-name"
                  disabled={loading}
                  value={form.first_name}
                  onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="alma-last-name">Nom *</Label>
                <Input
                  id="alma-last-name"
                  disabled={loading}
                  value={form.last_name}
                  onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="alma-email">Email *</Label>
              <Input
                id="alma-email"
                disabled={loading}
                type="email"
                value={form.email}
                onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="alma-phone">Téléphone</Label>
              <Input
                id="alma-phone"
                disabled={loading}
                type="tel"
                value={form.phone}
                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>

            <Button type="submit" className="w-full btn-cta-orange" size="lg" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Redirection vers Alma...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Payer en {selectedInstallments}× avec Alma
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Vous serez redirigé vers la page sécurisée Alma pour finaliser votre paiement.
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AlmaPaymentButton;
