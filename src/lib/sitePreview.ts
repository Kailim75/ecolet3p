/** Les paramètres d’URL ne peuvent jamais activer une écriture. */
export function siteLeadMode(): "simulate" | "test" | "live" {
  const mode = import.meta.env.VITE_CRM_LEADS_MODE;
  if (import.meta.env.MODE === "test") return mode === "test" ? "test" : "simulate";
  const backend = import.meta.env.VITE_SUPABASE_URL?.replace(/\/+$/, "");
  // Copie de recette indépendante. Seul le formulaire commun y accepte les données ESSAI.
  if (
    backend === "https://sqnraqojjyfupblfggub.supabase.co" ||
    (import.meta.env.VITE_SUPABASE_PROJECT_ID === "sqnraqojjyfupblfggub" &&
      backend === "https://c--ef4e2971-e3f4-4cd2-aaa5-a2ab95df5585-prod.lovable.cloud")
  ) return "test";
  // Conserver la barrière sur les deux origines publiques même si le mode live est fourni.
  if (
    (!mode || mode === "live") && import.meta.env.PROD && typeof window !== "undefined" &&
    ["https://www.ecolet3p.fr", "https://ecolet3p.fr"].includes(window.location.origin)
  ) return "live";
  return "simulate";
}

export function isSitePreview() {
  return siteLeadMode() !== "live";
}

/** Barrière supplémentaire pour un éventuel ancien formulaire utilisant le client Supabase.
 * L'aperçu partagé charge le planning public, jamais les dossiers élèves.
 * La sécurité des données reste assurée séparément sur le serveur. */
export function previewFetch(fetcher: typeof fetch): typeof fetch {
  return (input, init) => {
    const url = new URL(typeof input === "string" ? input : "url" in input ? input.url : input, location.origin);
    const method = (init?.method ?? (typeof input !== "string" && "method" in input ? input.method : "GET")).toUpperCase();
    const isApi = /^\/(?:rest|functions|storage|auth)\/v1(?:\/|$)/.test(url.pathname);
    if (isApi && siteLeadMode() === "simulate") {
      const publicRead = /^(GET|HEAD)$/.test(method) &&
        /^\/rest\/v1\/(formation_sessions|formations)\/?$/.test(url.pathname);
      if (!publicRead) {
        return Promise.resolve(new Response(JSON.stringify({ message: "Action désactivée en aperçu." }), {
          status: 403, headers: { "Content-Type": "application/json" },
        }));
      }
    }
    return fetcher(input, init);
  };
}
