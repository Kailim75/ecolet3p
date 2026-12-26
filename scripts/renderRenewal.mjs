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
    if (path === '/formations') {
      const [{ default: Header }, { default: Content }, { catalogueSchema, catalogueOffers }, { default: Contacts }] = await Promise.all([
        vite.ssrLoadModule('/src/components/layout/Header.tsx'),
        vite.ssrLoadModule('/src/components/catalogue/CatalogueContent.tsx'),
        vite.ssrLoadModule('/src/data/catalogue.ts'),
        vite.ssrLoadModule('/src/course/ContactTemplates.tsx'),
      ]);
      const markup = renderToString(h(StaticRouter, { location: path },
        h("a", { className: "vr-skip", href: "#contenu" }, "Aller au contenu"),
        h(Header), h(Content), h(Contacts, { dockLabel: 'Les dates' })));
      if (markup.match(/<h1\b/g)?.length !== 1 || markup.match(/data-offer=/g)?.length !== catalogueOffers.length ||
          !markup.includes('id="tarifs"') || !markup.includes('id="sessions"')) throw new Error('Catalogue incomplet');
      return { markup, schema: JSON.stringify(catalogueSchema()).replace(/</g, '\\u003c') };
    }
    if (path === '/preparation-examen-en-ligne') {
      const [{ default: Header }, { default: Content }, { onlineSchema }, { default: campus }, { default: Contacts }] = await Promise.all([
        vite.ssrLoadModule('/src/components/layout/Header.tsx'),
        vite.ssrLoadModule('/src/components/online/OnlineContent.tsx'),
        vite.ssrLoadModule('/src/data/online.ts'),
        vite.ssrLoadModule('/src/data/t3pCampus.json'),
        vite.ssrLoadModule('/src/course/ContactTemplates.tsx'),
      ]);
      const markup = renderToString(h(StaticRouter, { location: path },
        h("a", { className: "vr-skip", href: "#contenu" }, "Aller au contenu"),
        h(Header), h(Content), h(Contacts, { dockLabel: 'Essai gratuit', target: campus.urlEssai })));
      if (markup.match(/<h1\b/g)?.length !== 1 || !markup.includes(campus.urlEssai) || !markup.includes('data-quote') || !markup.includes('id="tarifs"'))
        throw new Error('Préparation en ligne incomplète');
      return { markup, schema: JSON.stringify(onlineSchema()).replace(/</g, '\\u003c') };
    }
    if (path === '/contact') {
      const [{ default: Header }, { default: Content }, { contactSchema }, { default: Contacts }] = await Promise.all([
        vite.ssrLoadModule('/src/components/layout/Header.tsx'),
        vite.ssrLoadModule('/src/components/contact/ContactContent.tsx'),
        vite.ssrLoadModule('/src/data/contact.ts'),
        vite.ssrLoadModule('/src/course/ContactTemplates.tsx'),
      ]);
      const markup = renderToString(h(StaticRouter, { location: path },
        h("a", { className: "vr-skip", href: "#contenu" }, "Aller au contenu"),
        h(Header), h(Content), h(Contacts, { dockLabel: 'Écrire', target: '#formulaire' })));
      if (markup.match(/<h1\b/g)?.length !== 1 || !markup.includes('id="formulaire"') || !markup.includes('id="consent"'))
        throw new Error('Page de contact incomplète');
      return { markup, schema: JSON.stringify(contactSchema()).replace(/</g, '\\u003c') };
    }
    if (path === '/a-propos') {
      const [{ default: Header }, { default: Content }, { schoolSchema }, { default: Contacts }] = await Promise.all([
        vite.ssrLoadModule('/src/components/layout/Header.tsx'),
        vite.ssrLoadModule('/src/components/school/SchoolContent.tsx'),
        vite.ssrLoadModule('/src/data/school.ts'),
        vite.ssrLoadModule('/src/course/ContactTemplates.tsx'),
      ]);
      const markup = renderToString(h(StaticRouter, { location: path },
        h("a", { className: "vr-skip", href: "#contenu" }, "Aller au contenu"),
        h(Header), h(Content), h(Contacts, { dockLabel: 'Visiter l’école', target: '/#visite' })));
      if (markup.match(/<h1\b/g)?.length !== 1 || !markup.includes('id="agrements"') || !markup.includes('data-visit'))
        throw new Error('Présentation de l’école incomplète');
      return { markup, schema: JSON.stringify(schoolSchema()).replace(/</g, '\\u003c') };
    }
    if (path.startsWith('/services/location-vehicule-examen')) {
      const [{ default: Header }, { default: Content }, { rentalSchema }, { default: Contacts }] = await Promise.all([
        vite.ssrLoadModule('/src/components/layout/Header.tsx'),
        vite.ssrLoadModule('/src/components/formations/RentalContent.tsx'),
        vite.ssrLoadModule('/src/data/rentals.ts'),
        vite.ssrLoadModule('/src/course/ContactTemplates.tsx'),
      ]);
      const job = path.split('/')[3];
      const project = job ? { job, kind: 'rental' } : undefined;
      const markup = renderToString(h(StaticRouter, { location: path },
        h("a", { className: "vr-skip", href: "#contenu" }, "Aller au contenu"),
        h(Header), h(Content, { job }), h(Contacts, { project, rental: job, dockLabel: 'Choisir', target: '#vehicules' })));
      if (markup.match(/<h1\b/g)?.length !== 1 || !markup.includes(job ? 'id="programme"' : 'id="vehicules"'))
        throw new Error('Fiche location incomplète pour ' + path);
      return { markup, schema: JSON.stringify(rentalSchema(job)).replace(/</g, '\\u003c') };
    }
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
