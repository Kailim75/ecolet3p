import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { examHeaders, readExamBody } from "../_shared/examRequest.ts";
import { canBookDrivingOnline } from "../_shared/drivingDepartment.ts";

// Règles de réservation
const MAX_ACTIVE_BOOKINGS = 1;
const MIN_NOTICE_HOURS = 12;
const HORIZON_DAYS = 60;
// Séance de conduite : dans les N jours qui précèdent l'examen pratique, jamais le jour même ni après
const BOOKING_WINDOW_DAYS = 15;
// Renvoyée dans chaque réponse : permet de vérifier quelle version est déployée
const FUNCTION_VERSION = "2026-12-28-paris";
// E-mails de confirmation (même expéditeur que les autres e-mails du site)
const EMAIL_FROM = "ECOLE T3P <montrouge@ecolet3p.fr>";
const SCHOOL_EMAIL = "montrouge@ecolet3p.fr";

const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
};

const categoryOf = (examType: string) => examType.trim().split(/\s+/)[0]?.toUpperCase() ?? "";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const TZ = "Europe/Paris";
const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const longDay = (iso: string) =>
  capitalize(new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }))
    .replace(/ 1 /, " 1er ");
const hour = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).replace(":", " h ");

interface ConfirmationData {
  fullName: string;
  slotStart: string;
  slotMinutes: number;
  slotLocation: string;
  examDate: string;
  examTime: string | null;
  examLocation: string | null;
}

const confirmationHtml = (d: ConfirmationData) => {
  const slotEnd = new Date(new Date(d.slotStart).getTime() + d.slotMinutes * 60_000).toISOString();
  const exam = `${longDay(`${d.examDate}T12:00:00Z`)}${d.examTime ? ` à ${d.examTime.slice(0, 5).replace(":", " h ")}` : ""}`;
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
  <div style="max-width:600px;margin:0 auto;background-color:#ffffff;">
    <div style="background:linear-gradient(135deg,#1B4332 0%,#2D5A45 100%);padding:32px 30px;text-align:center;">
      <h1 style="color:#ffffff;margin:0;font-size:26px;">ECOLE T3P</h1>
      <p style="color:rgba(255,255,255,0.9);margin:8px 0 0;font-size:14px;">Formation Taxi, VTC &amp; VMDTR</p>
    </div>
    <div style="padding:32px 30px;">
      <h2 style="color:#1B4332;margin:0 0 20px;font-size:22px;">Votre séance de conduite est confirmée</h2>
      <p style="color:#333;font-size:16px;line-height:1.6;">Bonjour <strong>${escapeHtml(d.fullName)}</strong>,</p>
      <p style="color:#555;font-size:15px;line-height:1.6;">Votre séance de conduite préparatoire à l'épreuve pratique est réservée :</p>
      <div style="background-color:#f8f9fa;border-radius:12px;padding:20px 24px;margin:20px 0;border-left:4px solid #1B4332;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:6px 0;color:#666;width:40%;">Séance de conduite</td><td style="padding:6px 0;color:#333;font-weight:600;">${longDay(d.slotStart)}, de ${hour(d.slotStart)} à ${hour(slotEnd)}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Lieu de rendez-vous</td><td style="padding:6px 0;color:#333;font-weight:600;">${escapeHtml(d.slotLocation)}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Votre examen pratique</td><td style="padding:6px 0;color:#333;font-weight:600;">${exam}${d.examLocation ? `<br>${escapeHtml(d.examLocation)}` : ""}</td></tr>
        </table>
      </div>
      <div style="background-color:#FFF4E5;border:1px solid #F57C00;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
        <p style="color:#B45309;font-size:15px;font-weight:700;margin:0 0 6px;">Réservation définitive</p>
        <p style="color:#555;font-size:14px;line-height:1.6;margin:0;">Cette confirmation est définitive : le planning ne peut pas être modifié. Merci de vous présenter à l'heure, muni de votre permis de conduire.</p>
      </div>
      <p style="color:#555;font-size:14px;line-height:1.6;">Une question ? Appelez-nous au <a href="tel:0188750555" style="color:#1B4332;font-weight:600;">01 88 75 05 55</a>.</p>
    </div>
    <div style="background-color:#f8f9fa;padding:24px;text-align:center;border-top:1px solid #eee;">
      <p style="color:#1B4332;font-weight:bold;margin:0 0 4px;font-size:15px;">ECOLE T3P Montrouge</p>
      <p style="color:#666;margin:0;font-size:13px;">3 rue Corneille, 92120 Montrouge</p>
    </div>
  </div>
</body></html>`;
};

const createAdminClient = () => createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const sendEmail = async (supabaseAdmin: ReturnType<typeof createAdminClient>, emailType: string, to: string, subject: string, html: string, metadata: Record<string, unknown>) => {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, html }),
    });
    const body = await res.json();
    await supabaseAdmin.from("email_logs").insert({
      email_type: emailType,
      recipient_email: to,
      subject,
      status: body.id ? "sent" : "failed",
      resend_id: body.id || null,
      error_message: body.id ? null : "Envoi indisponible",
      metadata,
    });
    return !!body.id;
  } catch {
    console.error("driving-booking: envoi indisponible");
    return false;
  }
};

/** Date du jour à Paris (AAAA-MM-JJ) d'un instant donné */
const parisDay = (iso: string | number) =>
  new Date(iso).toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });

/** AAAA-MM-JJ décalé de n jours */
const shiftDay = (day: string, days: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

Deno.serve(async (req) => {
  const corsHeaders = examHeaders(req);
  if (corsHeaders instanceof Response) return corsHeaders;
  // Toujours 200 + champ status : supabase.functions.invoke masque le corps des réponses non-2xx
  const reply = (body: Record<string, unknown>) =>
    new Response(JSON.stringify({ ...body, version: FUNCTION_VERSION }), {
      headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
    });

  try {
    const body = await readExamBody(req);
    if (!body) return reply({ status: "invalid" });
    const { action, sessionToken, slotId, phone } = body;
    if (typeof action !== "string" || !["list", "book", "logout"].includes(action)) return reply({ status: "invalid" });
    if (typeof sessionToken !== "string" || !/^[0-9a-f]{64}$/.test(sessionToken)) {
      return reply({ status: "not_found" });
    }
    const allowed = action === "book" ? ["action", "sessionToken", "slotId", "phone"] : ["action", "sessionToken"];
    if (Object.keys(body).some(key => !allowed.includes(key))) return reply({ status: "invalid" });
    const supabaseAdmin = createAdminClient();
    // L'identité provient exclusivement de la session émise après contrôle du code.
    const tokenHash = await sha256(sessionToken);
    const { data: resultId, error: sessionError } = await supabaseAdmin.rpc("driving_session_result", {
      p_token_hash: tokenHash,
      p_logout: action === "logout",
    });
    if (sessionError) throw sessionError;
    if (action === "logout") return reply({ status: "ok" });
    if (typeof resultId !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(resultId)) {
      return reply({ status: "not_found" });
    }
    const { data: result, error: resultError } = await supabaseAdmin
      .from("exam_results")
      .select("id, exam_type, full_name, email")
      .eq("id", resultId)
      .eq("result", "admis")
      .eq("is_published", true)
      .gte("expires_at", parisDay(Date.now()))
      .maybeSingle();
    if (resultError) throw resultError;
    if (!result || result.id !== resultId) return reply({ status: "not_found" });

    const category = categoryOf(result.exam_type);

    // Sans examen pratique enregistré, pas de réservation en ligne
    const { data: practical, error: practicalError } = await supabaseAdmin
      .from("practical_exams")
      .select("exam_date, exam_time, department, location")
      .eq("exam_result_id", result.id)
      .maybeSingle();
    if (practicalError) throw practicalError;
    if (!practical) {
      return reply({ status: "no_exam" });
    }
    // Hors Paris, l'école organise la conduite directement avec l'élève
    if (!canBookDrivingOnline(practical.department)) {
      return reply({ status: "other_department" });
    }
    const windowStart = shiftDay(practical.exam_date, -BOOKING_WINDOW_DAYS);
    const inWindow = (startsAt: string) => {
      const day = parisDay(startsAt);
      return day >= windowStart && day < practical.exam_date;
    };

    let emailSent = false;
    if (action === "book") {
      const cleanPhone = typeof phone === "string" ? phone.replace(/[.()-]/g, "").trim() : "";
      if (typeof slotId !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(slotId)) {
        return reply({ status: "slot_not_found" });
      }
      if (typeof phone !== "string" || phone.length > 30 || !/^\+?\d{9,15}$/.test(cleanPhone.replace(/ /g, ""))) {
        return reply({ status: "invalid_phone" });
      }
      const { data: slot, error: slotError } = await supabaseAdmin
        .from("driving_slots")
        .select("starts_at, duration_minutes, location")
        .eq("id", slotId)
        .maybeSingle();
      if (slotError) throw slotError;
      if (!slot) return reply({ status: "slot_not_found" });
      if (!inWindow(slot.starts_at)) return reply({ status: "outside_window" });
      const { data: code, error } = await supabaseAdmin.rpc("book_exam_driving_slot", {
        p_token_hash: tokenHash,
        p_slot_id: slotId,
        p_exam_result_id: result.id,
        p_phone: cleanPhone,
        p_expected_start: slot.starts_at,
        p_expected_exam_date: practical.exam_date,
      });
      if (error) throw error;
      if (code !== "ok") return reply({ status: code });

      // Confirmation par e-mail à l'élève (si l'école a saisi son adresse) et copie à l'école.
      // Un échec d'envoi n'annule pas la réservation.
      const confirmation: ConfirmationData = {
        fullName: result.full_name,
        slotStart: slot.starts_at,
        slotMinutes: slot.duration_minutes,
        slotLocation: slot.location,
        examDate: practical.exam_date,
        examTime: practical.exam_time,
        examLocation: practical.location,
      };
      const html = confirmationHtml(confirmation);
      const metadata = { exam_result_id: result.id, slot_id: slotId, slot_start: slot.starts_at };
      emailSent = result.email
        ? await sendEmail(supabaseAdmin, "driving_booking_confirmation", result.email, "Votre séance de conduite est confirmée – ECOLE T3P", html, metadata)
        : false;
      await sendEmail(
        supabaseAdmin,
        "driving_booking_admin",
        SCHOOL_EMAIL,
        `Nouvelle réservation de conduite : ${result.full_name} (${longDay(slot.starts_at)}, ${hour(slot.starts_at)})`,
        html.replace("<h2", `<p style="color:#555;font-size:14px;">Copie école · téléphone de l'élève : ${escapeHtml(cleanPhone)}</p><h2`),
        metadata,
      );
    }

    // État à jour : créneaux ouverts de sa catégorie + ses réservations à venir
    const now = Date.now();
    const { data: slots, error: slotsError } = await supabaseAdmin
      .from("driving_slots")
      .select("id, starts_at, duration_minutes, location, capacity, driving_bookings(exam_result_id, status)")
      .eq("is_open", true)
      .contains("exam_categories", [category])
      .gte("starts_at", new Date(now + MIN_NOTICE_HOURS * 3_600_000).toISOString())
      .lte("starts_at", new Date(now + HORIZON_DAYS * 86_400_000).toISOString())
      .order("starts_at");
    if (slotsError) throw slotsError;

    const { data: mine, error: mineError } = await supabaseAdmin
      .from("driving_bookings")
      .select("id, driving_slots(starts_at, duration_minutes, location)")
      .eq("exam_result_id", result.id)
      .eq("status", "booked");
    if (mineError) throw mineError;

    type SlotRef = { starts_at: string; duration_minutes: number; location: string };
    const bookings = (mine ?? [])
      .map((b) => ({ id: b.id, slot: Array.isArray(b.driving_slots) ? b.driving_slots[0] : b.driving_slots }))
      .filter((b): b is { id: string; slot: SlotRef } => !!b.slot && new Date(b.slot.starts_at).getTime() > now)
      .sort((a, b) => a.slot.starts_at.localeCompare(b.slot.starts_at))
      .map((b) => ({
        id: b.id,
        ...b.slot,
        final: true,
      }));

    const available = (slots ?? [])
      .map((s) => {
        const active = (s.driving_bookings as { exam_result_id: string; status: string }[])
          .filter((b) => b.status === "booked");
        return {
          id: s.id,
          starts_at: s.starts_at,
          duration_minutes: s.duration_minutes,
          location: s.location,
          remaining: s.capacity - active.length,
          booked_by_me: active.some((b) => b.exam_result_id === result.id),
        };
      })
      .filter((s) => s.remaining > 0 && !s.booked_by_me && inWindow(s.starts_at))
      .map(({ booked_by_me: _mine, ...s }) => s);

    // Aucun détail de planning ne doit sortir après une révocation ou une expiration.
    const { data: current, error: checkError } = await supabaseAdmin.rpc("driving_session_result", {
      p_token_hash: tokenHash, p_logout: false,
    });
    if (checkError) throw checkError;
    if (current !== resultId) return reply({ status: "session_expired" });
    return reply({
      status: action === "list" ? "ok" : "booked",
      category,
      slots: available,
      bookings,
      maxBookings: MAX_ACTIVE_BOOKINGS,
      emailSent,
    });
  } catch {
    console.error("driving-booking: service indisponible");
    return reply({ status: "error" });
  }
});
