import { resolve } from 'node:path';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';

// Vite charge les mêmes composants TSX qu'au navigateur, sans ouvrir de port.
// Les dates et le nombre de places restent dynamiques, jamais figés au build.
export async function renderRenewal(path) {
  const vite = await createServer({
    configFile: false,
    envFile: false,
    mode: 'production',
    publicDir: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { '@': resolve('src') } },
    esbuild: { jsx: 'automatic' },
  });
  try {
    const [{ default: Header }, { default: RenewalContent, courseSchema }, { renewalJob }, { default: Templates }] = await Promise.all([
      vite.ssrLoadModule('/src/components/layout/Header.tsx'),
      vite.ssrLoadModule('/src/components/formations/RenewalContent.tsx'),
      vite.ssrLoadModule('/src/data/renewals.ts'),
      vite.ssrLoadModule('/src/course/RenewalTemplates.tsx'),
    ]);
    const job = renewalJob(path);
    if (!job) throw new Error('Métier inconnu pour ' + path);
    const markup = renderToString(h(StaticRouter, { location: path }, h("a", {className:"vr-skip", href:"#contenu"}, "Aller au contenu"), h(Header), h(RenewalContent, { job }), h(Templates, { job })));
    if (markup.match(/<h1\b/g)?.length !== 1 || !courseSchema)
      throw new Error('Fiche de renouvellement incomplète. Vérifiez le titre principal et les données structurées.');
    const schema = JSON.stringify(courseSchema(job)).replace(/</g, '\\u003c');
    return { markup, schema };
  } finally {
    await vite.close();
  }
}
