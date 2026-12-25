type ProviderResponse = {
  data?: { id?: string } | null;
  error?: { message?: string } | null;
};

type DeliveryLog = {
  status: "sent" | "failed";
  resend_id: string | null;
  error_message: string | null;
};

// Une réponse HTTP du prestataire ne garantit pas que le message a été accepté.
export async function deliverGuide(
  send: () => Promise<ProviderResponse>,
  log: (delivery: DeliveryLog) => Promise<void>,
) {
  let response: ProviderResponse;
  try {
    response = await send();
  } catch {
    response = { error: { message: "Prestataire indisponible" } };
  }
  const id = response.error ? null : response.data?.id?.trim() || null;
  try {
    await log({
      status: id ? "sent" : "failed",
      resend_id: id,
      error_message: id ? null : response.error?.message || "Aucun identifiant d’envoi",
    });
  } catch {
    // Une erreur de journalisation ne doit pas faire renvoyer un message déjà accepté.
    console.error("Guide delivery log unavailable");
  }
  return Boolean(id);
}
