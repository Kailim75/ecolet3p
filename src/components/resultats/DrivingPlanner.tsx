import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, Clock, Loader2, MapPin, Phone, Lock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export interface PlannerAccess {
  sessionToken: string;
  onExpired: () => void;
  demoStartsAt?: string;
}

type PlannerRequest = { action: "list" } | { action: "book"; slotId: string; phone: string };
type PlannerResponse = { status: string; emailSent?: boolean } & Partial<PlannerState>;

interface Slot {
  id: string;
  starts_at: string;
  duration_minutes: number;
  location: string;
  remaining: number;
}

interface Booking {
  id: string;
  starts_at: string;
  duration_minutes: number;
  location: string;
}

interface PlannerState {
  slots: Slot[];
  bookings: Booking[];
  maxBookings: number;
}

const TZ = "Europe/Paris";
const dayLabel = (iso: string) => {
  const label = new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
  return label.charAt(0).toUpperCase() + label.slice(1);
};
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const endLabel = (iso: string, minutes: number) => timeLabel(new Date(new Date(iso).getTime() + minutes * 60_000).toISOString());
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("fr-CA", { timeZone: TZ });

const MESSAGES: Record<string, string> = {
  booked: "Séance réservée. Votre réservation est définitive : nous vous attendons !",
  booked_email: "Séance réservée. Votre réservation est définitive ; un e-mail de confirmation vient de vous être envoyé.",
  booking_final: "Votre réservation est définitive : le planning ne peut pas être modifié. En cas d'urgence, appelez-nous au 01 88 75 05 55.",
  full: "Ce créneau vient d'être pris. Choisissez-en un autre.",
  already_booked: "Vous avez déjà réservé ce créneau.",
  max_bookings: "Vous avez déjà réservé votre séance de conduite.",
  too_late: "Ce créneau est trop proche pour être réservé en ligne. Appelez-nous.",
  slot_closed: "Ce créneau n'est plus disponible.",
  slot_not_found: "Ce créneau n'est plus disponible.",
  wrong_category: "Ce créneau n'est pas prévu pour votre examen.",
  invalid_phone: "Indiquez un numéro de téléphone valide pour que nous puissions vous joindre.",
  rate_limited: "Trop de tentatives. Réessayez dans une heure ou appelez-nous.",
  error: "Le service est momentanément indisponible. Réessayez dans quelques minutes.",
  no_exam: "Votre date d'examen pratique n'est pas encore enregistrée chez nous. Nous vous contacterons pour organiser votre séance de conduite.",
  other_department: "La réservation en ligne concerne les examens passés à Paris (75). Pour organiser votre séance de conduite, appelez-nous au 01 88 75 05 55.",
  outside_window: "La séance de conduite se réserve dans les 15 jours qui précèdent votre examen pratique.",
};

const DrivingPlanner = ({ sessionToken, onExpired, demoStartsAt }: PlannerAccess) => {
  const [state, setState] = useState<PlannerState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [phone, setPhone] = useState(demoStartsAt ? "0100000000" : "");
  const [acknowledged, setAcknowledged] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const feedback = useRef<HTMLDivElement>(null);
  const bookingFeedback = useRef(false);
  useEffect(() => {
    if (!message || !bookingFeedback.current) return;
    bookingFeedback.current = false;
    const element = feedback.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    const bounds = element.getBoundingClientRect();
    if (bounds.top < 112 || bounds.bottom > window.innerHeight - 80) {
      element.scrollIntoView?.({ block: "center", behavior: "instant" });
    }
  }, [message]);

  const active = useRef(false);
  const submitting = useRef(false);
  const call = useCallback(async (body: PlannerRequest): Promise<PlannerResponse> => {
    if (demoStartsAt) {
      const slot = { id: "demo", starts_at: demoStartsAt, location: "Lieu fictif", duration_minutes: 60, remaining: 1 };
      if (body.action === "list") return { status: "ok", bookings: [], slots: [slot], maxBookings: 1 };
      if (!/^\+?\d{9,15}$/.test(body.phone.replace(/ /g, ""))) return { status: "invalid_phone" };
      return { status: "booked", bookings: [slot], slots: [], maxBookings: 1 };
    }
    if (!sessionToken) return { status: "not_found" };
    try {
      const { data, error } = await supabase.functions.invoke("driving-booking", {
        body: { ...body, sessionToken },
      });
      if (!error && data?.status) return data;
    } catch {
      // Ne pas journaliser la réponse ni la demande.
    }
    return { status: "error" };
  }, [sessionToken, demoStartsAt]);

  const apply = (data: { status: string } & Partial<PlannerState>) => {
    if (data.slots && data.bookings) {
      setState({
        slots: data.slots,
        bookings: data.bookings,
        maxBookings: data.maxBookings ?? 1,
      });
    }
  };

  useEffect(() => {
    let current = true;
    active.current = true;
    (async () => {
      const data = await call({ action: "list" });
      if (!current) return;
      if (["not_found", "session_expired"].includes(data.status)) return onExpired();
      if (data.status === "ok") apply(data);
      else setMessage({ ok: false, text: MESSAGES[data.status] ?? MESSAGES.error });
      setLoading(false);
    })();
    return () => { current = false; active.current = false; };
  }, [call, onExpired]);

  const byDay = useMemo(() => {
    const groups = new Map<string, Slot[]>();
    for (const slot of state?.slots ?? []) {
      const key = dayKey(slot.starts_at);
      groups.set(key, [...(groups.get(key) ?? []), slot]);
    }
    return [...groups.values()];
  }, [state]);

  const book = async () => {
    if (!selected || !acknowledged || busy || submitting.current) return;
    submitting.current = true;
    setBusy(selected.id);
    const data = await call({ action: "book", slotId: selected.id, phone });
    submitting.current = false;
    if (!active.current) return;
    if (["not_found", "session_expired"].includes(data.status)) return onExpired();
    if (data.status === "booked") apply(data);
    bookingFeedback.current = true;
    const key = data.status === "booked" && data.emailSent ? "booked_email" : data.status;
    setMessage({ ok: data.status === "booked", text: demoStartsAt && key === "booked" ? "Simulation terminée. Aucun créneau réservé, aucun e-mail envoyé." : MESSAGES[key] ?? MESSAGES.error });
    if (data.status === "booked" || data.status === "full" || data.status === "slot_closed") setSelected(null);
    setBusy(null);
  };

  const limitReached = !!state && state.bookings.length >= state.maxBookings;

  return (
    <section className="rounded-xl border border-green-200 bg-green-50/40 p-4 sm:p-5 space-y-4" aria-labelledby="planner-title">
      <div>
        <h3 id="planner-title" className="text-lg font-bold text-foreground flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-green-600" aria-hidden /> Organiser ma conduite
        </h3>
        {state && (
          <p className="text-sm text-muted-foreground mt-1">
            {state.maxBookings === 1
              ? "Réservez votre séance de conduite préparatoire avant votre épreuve pratique. Chaque créneau accueille deux élèves."
              : `Réservez vos séances de conduite préparatoire à l'épreuve pratique (jusqu'à ${state.maxBookings} séances à venir).`}
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="w-6 h-6 animate-spin text-green-600" /></div>
      ) : (
        <>
          {message && (
            <div ref={feedback} tabIndex={-1} className={`flex items-start gap-2 rounded-lg p-3 text-sm ${message.ok ? "bg-green-100 text-green-900" : "bg-amber-50 text-amber-900 border border-amber-200"}`} role="status">
              {message.ok ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />}
              <p>{message.text}</p>
            </div>
          )}

          {state && state.bookings.length > 0 && (
            <div className="space-y-2">
              <p className="font-semibold text-sm">Mes séances</p>
              {state.bookings.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-white p-3">
                  <div className="flex-1 min-w-[180px]">
                    <p className="font-medium">{dayLabel(b.starts_at)}</p>
                    <p className="text-sm text-muted-foreground">
                      <Clock className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />{timeLabel(b.starts_at)} – {endLabel(b.starts_at, b.duration_minutes)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />{b.location}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-800">
                    <Lock className="w-3 h-3" aria-hidden /> {demoStartsAt ? "Simulation" : "Réservation définitive"}
                  </span>
                </div>
              ))}
            </div>
          )}

          {state && (limitReached ? (
            <p className="text-sm text-muted-foreground">
              {demoStartsAt ? "Quittez les résultats pour réinitialiser cet essai." : "Votre séance est réservée. La réservation est définitive : le planning ne peut pas être modifié."}
            </p>
          ) : byDay.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun créneau disponible pour le moment. De nouvelles dates sont ajoutées régulièrement ; vous pouvez aussi nous appeler au{" "}
              <a href="tel:+33188750555" className="font-medium text-primary hover:underline">01 88 75 05 55</a>.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="font-semibold text-sm">Créneaux disponibles</p>
              {byDay.map((slots) => (
                <div key={slots[0].id}>
                  <p className="text-sm font-medium mb-1.5">{dayLabel(slots[0].starts_at)}</p>
                  <div className="flex flex-wrap gap-2">
                    {slots.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!!busy}
                        onClick={() => { setSelected(s); setAcknowledged(false); setMessage(null); }}
                        aria-pressed={selected?.id === s.id}
                        className={`rounded-lg border px-3 py-2 text-sm transition-colors ${selected?.id === s.id ? "border-green-600 bg-green-600 text-white" : "bg-white hover:border-green-600"}`}
                      >
                        {timeLabel(s.starts_at)} – {endLabel(s.starts_at, s.duration_minutes)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {selected && (
                <div className="rounded-lg border bg-white p-4 space-y-3">
                  <p className="text-sm">
                    <span className="font-semibold">{dayLabel(selected.starts_at)}</span>, {timeLabel(selected.starts_at)} – {endLabel(selected.starts_at, selected.duration_minutes)}
                    <span className="block text-muted-foreground"><MapPin className="w-3.5 h-3.5 inline mr-1" />{selected.location}</span>
                  </p>
                  <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
                    {demoStartsAt ? <p>En conditions réelles, la réservation serait définitive.</p> : <p><strong>Réservation définitive.</strong> Une fois confirmée, votre séance ne peut plus être annulée ni déplacée : le planning ne peut pas être modifié. Vérifiez bien vos disponibilités.</p>}
                  </div>
                  <label className="flex items-start gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={acknowledged}
                      onChange={(e) => setAcknowledged(e.target.checked)}
                    />
                    {demoStartsAt ? "Je teste la confirmation d’une séance fictive." : "J’ai compris que ma réservation est définitive et que le planning ne peut pas être modifié."}
                  </label>
                  <div className="space-y-1.5">
                    <Label htmlFor="planner-phone">{demoStartsAt ? "Téléphone fictif" : "Téléphone (pour vous joindre si besoin)"}</Label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        id="planner-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete={demoStartsAt ? "off" : "tel"}
                        readOnly={!!demoStartsAt}
                        placeholder="06 12 34 56 78"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                      <Button onClick={book} disabled={busy === selected.id || !acknowledged} className="bg-[#123a2c] hover:bg-[#22513d] shrink-0 whitespace-normal h-auto">
                        {busy === selected.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Phone className="w-4 h-4 mr-2" />}
                        {demoStartsAt ? "Simuler la réservation" : "Confirmer ma réservation"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  );
};

export default DrivingPlanner;
