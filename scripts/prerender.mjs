/**
 * Post-build prerendering script for ecolet3p.fr
 * 
 * Generates per-route HTML files from the built index.html template,
 * replacing SEO metadata (title, description, canonical, OG, Twitter)
 * so crawlers and social scrapers see correct metadata without JS.
 * 
 * Usage: node scripts/prerender.mjs
 * Runs automatically after `vite build` via package.json postbuild script.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';
import { buildRoutes } from './seoRoutes.mjs';
import { renderCourse } from './renderRenewal.mjs';

const DIST = join(process.cwd(), 'dist');
const SITE_URL = 'https://ecolet3p.fr';
import { publicRenderer } from './renderPublic.mjs';
let renderer;

// Titres, descriptions et H1 : src/data/seoPages.json (source unique partagée avec
// l'application) + formule des pages départementales. Voir scripts/seoRoutes.mjs.
const extra = JSON.parse(readFileSync(join(process.cwd(), 'src/data/additionalPages.json'), 'utf8'));
const routes = [...buildRoutes(), ...Object.entries(extra).map(([path, page]) => ({ path, ...page }))];

// ─── HTML transformation ──────────────────────────────────────────────────────

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getCanonical(path) {
  if (path === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${path}`;
}

function replaceOrFail(html, pattern, replacement, what) {
  if (!pattern.test(html)) {
    console.error(`❌ Balise introuvable dans dist/index.html : ${what}. Prérendu interrompu.`);
    process.exit(1);
  }
  return html.replace(pattern, () => replacement);
}

// Toutes les balises d'en-tête réécrites ici portent data-rh="true" dans index.html :
// react-helmet-async les reconnaît comme siennes et les REMPLACE au lieu d'ajouter
// une seconde série (constat du 15/09/2026 : deux descriptions et deux canoniques par
// page une fois le JavaScript exécuté). Les expressions ci-dessous ne remplacent que
// le début de la balise et conservent donc cet attribut.
async function transformHtml(template, route, ogImageUrl) {
  let html = template;
  const isHome = route.path === '/';
  const canonical = getCanonical(route.path);
  const title = escapeHtml(route.title);
  const description = escapeHtml(route.description);

  html = replaceOrFail(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`, 'title');
  html = replaceOrFail(html, /<meta name="description" content="[^"]*"/, `<meta name="description" content="${description}"`, 'description');
  html = replaceOrFail(html, /<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${title}"`, 'og:title');
  html = replaceOrFail(html, /<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${description}"`, 'og:description');
  html = replaceOrFail(html, /<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${canonical}"`, 'og:url');
  html = replaceOrFail(html, /<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${title}"`, 'twitter:title');
  html = replaceOrFail(html, /<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${description}"`, 'twitter:description');

  // Image sociale propre à la route (articles de blog) ; sinon og-image.jpg du gabarit.
  if (ogImageUrl) {
    html = replaceOrFail(html, /<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${ogImageUrl}"`, 'og:image');
    html = replaceOrFail(html, /<meta name="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${ogImageUrl}"`, 'twitter:image');
  }

  if (route.path !== "/404") {
    html = html.replace('</head>', `    <link rel="canonical" href="${canonical}" data-rh="true" />\n  </head>`);
  }

  const catalogue = route.path === '/formations';
  const online = route.path === '/preparation-examen-en-ligne';
  const contact = route.path === '/contact';
  const school = route.path === '/a-propos';
  const mobility = /^\/formations\/mobilite(?:\/(75|92))?$/.test(route.path);
  const rental = /^\/services\/location-vehicule-examen(?:\/(vtc|taxi|vmdtr))?$/.test(route.path);
  const course = catalogue || online || contact || school || rental || mobility || /^\/(?:(?:formations\/(?:continue-)?|passerelles\/)(?:vtc|taxi|vmdtr)|passerelle-vtc-taxi)$/.test(route.path);
  {
    const initial = course && !catalogue && !online && !contact && !school && !rental && !mobility && !route.path.includes('/continue-');
    const { markup, schema, noindex } = course ? await renderCourse(route.path, initial) : await renderer.render(route);
    if (noindex) html = html.replace('</head>', '<meta name="robots" content="noindex,nofollow" />\n  </head>');
    if (route.path === "/unsubscribe") html = html.replace('</head>', '<meta name="referrer" content="no-referrer" />\n  </head>');
    // Les polices du titre et du texte peuvent se charger en parallèle du CSS.
    html = html.replace(/<link rel="preload" href="\/fonts\/(?:plus-jakarta-sans-800|inter-400)\.woff2"[^>]*>/g, '');
    const hero = contact ? "ecole-accueil-reception" : school ? "ecole-formation-whiteboard" : rental ? "location-" + (route.path.split("/")[3] ?? "examen") : "hero-formation-session";
    html = html.replace(/<link rel="preload" as="image" [^>]+hero-formation-session\.jpg[^>]+>/,
      isHome ? `<link rel="preload" as="image" imagesrcset="/images/ecole-formation-whiteboard-360.webp 360w, /images/ecole-formation-whiteboard-640.webp 640w, /images/ecole-formation-whiteboard-1024.webp 1024w" imagesizes="(max-width: 900px) calc(100vw - 40px), (max-width: 1376px) 42vw, 578px" fetchpriority="high">`
      : !course || catalogue || online ? '' : `<link rel="preload" as="image" media="(max-width: 880px)" href="/images/${hero}-${contact || school || rental ? 640 : 768}.webp" fetchpriority="high">
       <link rel="preload" as="image" media="(min-width: 881px)" href="/images/${hero}-${contact || school || rental ? 1024 : 1200}.webp" fetchpriority="high">`);
    // Entrée Vite indépendante : la page publique ne charge ni l’accueil,
    // ni les effets des autres formations, ni l’espace d’administration.
    const manifest = JSON.parse(readFileSync(join(DIST, '.vite/manifest.json'), 'utf8'));
    const light = !initial || route.path.startsWith('/passerelles/');
    const direct = manifest[isHome ? "src/homeEntry.tsx" : !course ? "src/publicEntry.ts" : catalogue ? 'src/catalogueEntry.ts' : online ? 'src/onlineEntry.ts' : contact ? 'src/contactEntry.tsx' : school ? 'src/schoolEntry.tsx' : rental ? 'src/rentalEntry.tsx' : !light ? 'src/initialEntry.tsx' : 'src/renewalEntry.tsx'];
    const css = new Set(), modules = new Set();
    function include(chunk) {
      if (modules.has(chunk.file)) return;
      modules.add(chunk.file);
      for (const key of chunk.imports ?? []) include(manifest[key]);
      for (const file of chunk.css ?? []) css.add(file);
    }
    include(direct);
    modules.delete(direct.file);
    const styles = [
      ...['manrope-bold', 'dm-sans-regular', 'dm-sans-bold'].map(name =>
        `<link rel="preload" href="/fonts/${name}.woff2" as="font" type="font/woff2" crossorigin>`),
      ...Array.from(css, file => `<link rel="stylesheet" crossorigin href="/${file}">`),
      ...Array.from(modules, file => `<link rel="modulepreload" crossorigin href="/${file}">`),
      `<script type="module" crossorigin src="/${direct.file}"></script>`,
    ].join('\n');
    html = html.replace(/<link rel="(?:modulepreload|stylesheet)"[^>]*href="\/assets\/[^"]+"[^>]*>/g, '');
    html = replaceOrFail(html, /<script type="module"[^>]+src="\/assets\/[^"]+"><\/script>/, '', 'entrée initiale');
    // Retirer la copie de l'accueil et son catalogue. Le composant React fournit
    // lui-même les textes, les tarifs et les données du cours, y compris sans JS.
    html = replaceOrFail(html, /<div class="seo-fallback"[\s\S]*?<\/div>\s*<\/body>/, '</body>', 'bloc de repli');
    html = replaceOrFail(html, /<div id="root"><\/div>/,
      `<div id="root" data-${initial ? "initial" : "renewal"}-prerender="true"${noindex ? ' data-noindex=""' : ''}>${markup}</div>`, 'racine React');
    html = replaceOrFail(html, /<!-- JSON-LD LocalBusiness [^>]*-->\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json" ${isHome ? 'data-home-schema=""' : 'data-rh="true"'}>${schema}</script>`, 'catalogue JSON-LD');
    return html.replace('</head>', () => `${styles}
    <noscript><style>
      .public-site :is([data-print],[data-register],[data-pay],[data-simulate],[data-tool-start]), .catalogue :is(.cat-search, .cat-picker, .cat-group li details, .cat-results [data-more], .cat-dynamic),
      .online-page :is(.ol-options, #correction, .ol-select), .contact-page #formulaire, .contact-page [data-visit], .contact-page [href="#formulaire"], .school .vr-action [data-visit], .school .vr-action p, .rental [data-rental], .rental .vr-action, #root > header button, #root > header [aria-haspopup="dialog"],
      .home-footer-group h2 button, .home-footer-legal button { display: none !important; }
      .home-footer-group h2 span, .home-footer-group[data-open="false"] ul { display: block !important; }
    </style></noscript>
  </head>`);
  }

}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const indexPath = join(DIST, 'index.html');
  if (!existsSync(indexPath)) {
    console.error('❌ dist/index.html not found. Run vite build first.');
    process.exit(1);
  }

  const template = readFileSync(indexPath, 'utf-8');

  // Table de correspondance imageBase → nom haché produit par Vite.
  // On préfère le .jpg (compatibilité universelle des scrapers sociaux) et on
  // retombe sur .webp si aucun .jpg n'existe. Un article sans image trouvée
  // fait échouer le prérendu : mieux vaut un build cassé qu'un og:image en 404.
  const assetsDir = join(DIST, 'assets');
  const assetFiles = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
  const imageBases = [...new Set(routes.map(r => r.imageBase).filter(Boolean))];
  const imageMap = {};
  for (const base of imageBases) {
    const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`^${escaped}-[A-Za-z0-9_-]+\\.(jpg|webp)$`);
    const matches = assetFiles.filter(f => re.test(f));
    if (matches.length === 0) {
      console.error(`❌ Aucun asset haché trouvé pour "${base}" dans dist/assets/. Prérendu interrompu.`);
      process.exit(1);
    }
    const jpg = matches.find(f => f.endsWith('.jpg'));
    imageMap[base] = jpg || matches[0];
  }

  let generated = 0;

  renderer = await publicRenderer();
  try {
  for (const route of routes) {
    const ogImageUrl = route.imageBase
      ? `${SITE_URL}/assets/${imageMap[route.imageBase]}`
      : null;
    const html = await transformHtml(template, route, ogImageUrl);

    // L'accueil réécrit dist/index.html lui-même (gabarit déjà lu en mémoire).
    const outDir = join(DIST, route.path);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'index.html'), html, 'utf-8');
    if (route.path === "/404") writeFileSync(join(DIST, "404.html"), html, "utf-8");
    generated++;
  }

  } finally { await renderer.close(); }

  console.log(`✅ Prerender complete: ${generated} pages generated (accueil compris).`);
}

await main();
