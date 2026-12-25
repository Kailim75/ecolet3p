import { resolve } from 'node:path';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';

// Vite charge les mêmes composants TSX qu'au navigateur, sans ouvrir de port.
// Les dates et le nombre de places restent dynamiques, jamais figés au build.
export async function renderCourse(path, initial) {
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
    const mobility = path.startsWith('/formations/mobilite');
    const sector = mobility ? path.split('/')[3] : undefined;
    const index = path === '/passerelle-vtc-taxi';
    const bridge = path.startsWith('/passerelles/');
    const [{ default: Header }, { default: Content, courseSchema }, { initialSchema, bridgeIndexSchema, mobilitySchema }, { default: Templates }] = await Promise.all([
      vite.ssrLoadModule('/src/components/layout/Header.tsx'),
      vite.ssrLoadModule(mobility ? '/src/components/formations/MobilityContent.tsx' : index ? '/src/components/formations/BridgeIndex.tsx' : initial ? '/src/components/formations/InitialContent.tsx' : '/src/components/formations/RenewalContent.tsx'),
      vite.ssrLoadModule(mobility ? '/src/data/mobility.ts' : '/src/data/initialCourses.ts'),
      initial && !bridge ? {} : vite.ssrLoadModule('/src/course/RenewalTemplates.tsx'),
    ]);
    const job = mobility ? 'taxi' : path.match(/(vtc|taxi|vmdtr)$/)?.[1];
    if (!job && !index) throw new Error('Métier inconnu pour ' + path);
    const markup = renderToString(h(StaticRouter, { location: path },
      h("a", {className:"vr-skip", href:"#contenu"}, "Aller au contenu"),
      h(Header), h(Content, { job, bridge, sector }), Templates ? h(Templates, { job, bridge, mobility, sector }) : null));
    if (markup.match(/<h1\b/g)?.length !== 1 || !markup.includes(mobility && !sector ? 'id="secteurs"' : index ? 'id="metiers"' : 'id="programme"'))
      throw new Error('Fiche incomplète pour ' + path);
    const schema = JSON.stringify(mobility ? mobilitySchema(sector) : index ? bridgeIndexSchema() : initial ? initialSchema(job, bridge) : courseSchema(job)).replace(/</g, '\\u003c');
    return { markup, schema };
  } finally {
    await vite.close();
  }
}
