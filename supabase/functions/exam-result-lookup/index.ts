// Route retirée. Ne jamais exposer de résultats via l'ancien parcours.
Deno.serve(() => new Response(null, {
  status: 410,
  headers: { "Cache-Control": "no-store" },
}));
