import { isSitePreview } from "@/lib/sitePreview";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { User, Mail, Phone, Send, Lock, ArrowRight, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { SimulationInputs, SimulationResult } from "./SimulatorLevel1";
import { trackLeadConversion } from "@/lib/trackConversion";
import { useLeadAttempt } from "@/hooks/useLeadAttempt";
import { analytics } from "@/lib/analytics";
import {
  isValidEmail,
  isValidFrenchPhone,
  MESSAGE_EMAIL_INVALIDE,
  MESSAGE_TELEPHONE_INVALIDE,
} from "@/lib/formValidation";

interface LeadCaptureFormProps {
  inputs: SimulationInputs;
  results: SimulationResult;
  onSuccess: () => void;
}

export default function LeadCaptureForm({ inputs, results, onSuccess }: LeadCaptureFormProps) {
  const submitting = useRef(false);
  const attempt = useLeadAttempt();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; phone?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.phone.trim()) {
      toast({ title: "Champs requis", description: "Veuillez remplir tous les champs obligatoires.", variant: "destructive" });
      return;
    }
    // Mêmes règles que le formulaire de contact : pas de prospect inexploitable compté comme conversion.
    const fieldErrors = {
      email: isValidEmail(form.email) ? undefined : MESSAGE_EMAIL_INVALIDE,
      phone: isValidFrenchPhone(form.phone) ? undefined : MESSAGE_TELEPHONE_INVALIDE,
    };
    setErrors(fieldErrors);
    if (fieldErrors.email || fieldErrors.phone) return;

    if (isSitePreview()) {
      setSubmitted(true);
      onSuccess();
      toast({ title: "Simulation avancée", description: "Aucune coordonnée enregistrée ou transmise." });
      return;
    }
    submitting.current = true;
    setLoading(true);
    try {
      const firstName = form.firstName.trim();
      const lastName = form.lastName.trim();
      const email = form.email.trim();
      const phone = form.phone.trim();
      const record = {
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        profession: inputs.profession,
        hours_per_day: inputs.hoursPerDay,
        days_per_week: inputs.daysPerWeek,
        avg_fare: inputs.avgFare,
        rides_per_hour: inputs.ridesPerHour,
        monthly_revenue: results.monthlyRevenue,
        monthly_charges: results.monthlyCharges,
        monthly_net: results.monthlyNet,
        simulation_level: 2,
        source: "simulateur-avance",
      };
      const id = attempt.idFor(record);
      const { error } = await supabase.from("simulations").insert({ id, ...record });
      if (error) throw error;
      attempt.complete();
      try { trackLeadConversion(id, { firstName, lastName, email, phone }); } catch { /* La demande est déjà enregistrée. */ }

      // Trigger WhatsApp notification
      try {
        await supabase.functions.invoke("notify-simulation-lead", {
          body: {
            firstName: form.firstName,
            lastName: form.lastName,
            phone: form.phone,
            email: form.email,
            profession: inputs.profession,
            monthlyNet: Math.round(results.monthlyNet),
          },
        });
      } catch {
        // Non-blocking
      }

      try { analytics.trackFormSubmission("simulateur"); } catch { /* Mesure facultative. */ }
      setSubmitted(true);
      onSuccess();
      toast({ title: "✅ Simulation avancée débloquée !", description: "Vos résultats détaillés sont maintenant accessibles." });
    } catch (err) {
      toast({ title: "Erreur", description: "Une erreur est survenue. Veuillez réessayer.", variant: "destructive" });
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center p-8">
        <CheckCircle2 className="w-16 h-16 text-primary mx-auto mb-4" />
        <h3 className="text-xl font-bold text-foreground mb-2">Simulation avancée débloquée !</h3>
        <p className="text-muted-foreground">Découvrez votre projection 12 mois ci-dessous.</p>
      </motion.div>
    );
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <div className="text-center mb-4">
        <Lock className="w-8 h-8 text-primary mx-auto mb-2" />
        <h3 className="text-lg font-bold text-foreground">Débloquez votre simulation avancée</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Projection 12 mois • Comparatif scénarios • Calcul ROI formation
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Prénom *"
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            className="pl-10"
            required
            maxLength={50}
          />
        </div>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Nom *"
            required
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            className="pl-10"
            maxLength={50}
          />
        </div>
      </div>

      <div className="relative">
        <Mail className="absolute left-3 top-5 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="email"
          placeholder="Email *"
          value={form.email}
          onChange={(e) => {
            setForm({ ...form, email: e.target.value });
            if (errors.email) setErrors({ ...errors, email: undefined });
          }}
          className="pl-10"
          required
          maxLength={100}
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
      </div>

      <div className="relative">
        <Phone className="absolute left-3 top-5 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="tel"
          placeholder="Téléphone *"
          value={form.phone}
          onChange={(e) => {
            setForm({ ...form, phone: e.target.value });
            if (errors.phone) setErrors({ ...errors, phone: undefined });
          }}
          className="pl-10"
          required
          maxLength={20}
          aria-invalid={Boolean(errors.phone)}
        />
        {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-cta-orange w-full px-6 py-4 font-bold rounded-xl inline-flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Envoi...
          </span>
        ) : (
          <>
            <Send className="w-5 h-5" /> Débloquer ma simulation avancée
          </>
        )}
      </button>

      <p className="text-[11px] text-muted-foreground text-center">
        {isSitePreview() ? "Aperçu sans envoi. Utilisez des coordonnées fictives." : "L’école utilisera ces coordonnées pour vous recontacter au sujet de votre projet."}
      </p>
    </motion.form>
  );
}
