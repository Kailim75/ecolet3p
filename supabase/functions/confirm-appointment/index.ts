// L’ancien formulaire n’a plus à demander l’envoi d’un courriel depuis le navigateur.
// Garder une réponse explicite pour les clients en cache, sans lire les données
// personnelles, sans clé de messagerie et sans contact avec un prestataire.
Deno.serve(() => new Response(null, {
  status: 410,
  headers: { "Cache-Control": "no-store" },
}));
