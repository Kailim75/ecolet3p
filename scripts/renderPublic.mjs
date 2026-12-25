import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';
import { basename, resolve, extname } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
// Les variantes produites par vite-imagetools partagent le même nom dans le
// manifeste. Vérifier la largeur réelle du fichier WebP avant de construire srcset.
function width(file) {
  const b = readFileSync(resolve("dist/assets", file));
  switch (b.toString("ascii", 12, 16)) {
    case "VP8X": return b.readUIntLE(24, 3) + 1;
    case "VP8L": return (b.readUInt16LE(21) & 16383) + 1;
    case "VP8 ": return b.readUInt16LE(26) & 16383;
  }
}

function images() {
  const manifest = JSON.parse(readFileSync(resolve("dist/.vite/manifest.json"), "utf8"));
  const files = readdirSync(resolve("dist/assets"));
  return {
    name: "public-images",
    enforce: "pre",
    load(id) {
      const [source, query] = id.split("?");
      if (!/\.(jpg|jpeg|png|webp)$/.test(source)) return;
      const key = source.slice(resolve(".").length + 1);
      const options = new URLSearchParams(query);
      const sizes = (options.get("w") || "").split(";").map(Number).filter(Boolean);
      let output = manifest[key]?.file;
      if (sizes.length) {
        const name = basename(source, extname(source)) + "-";
        const matches = files.filter(f => f.startsWith(name) && f.endsWith(".webp") && f.length === name.length + 13);
        const variants = sizes.map(size => {
          const file = matches.find(f => width(f) === size);
          if (!file) throw new Error("Variante manquante " + id + " (" + size + ")");
          return "assets/" + file;
        });
        if (options.get("as") === "srcset") {
          return "export default " + JSON.stringify(variants.map((file, i) => "/" + file + " " + sizes[i] + "w").join(", "));
        }
        output = variants[0];
      }
      if (!output) throw new Error("Image absente du manifeste " + key);
      return "export default " + JSON.stringify("/" + output);
    },
  };
}

export async function publicRenderer() {
  const vite = await createServer({
    configFile: false, envFile: false, mode: 'production', publicDir: false,
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { '@': resolve('src') } },
    esbuild: { jsx: 'automatic' },
    ssr: { noExternal: ["react-helmet-async"] },
    plugins: [images()],
  });
  const from = id => vite.ssrLoadModule("/src/" + id);
  const json = data => JSON.stringify(data).replace(/</g, '\\u003c');
  async function render(route) {
    const { path, h1: title } = route;
    const { HelmetProvider } = await vite.ssrLoadModule("react-helmet-async");
    const router = content => renderToString(h(HelmetProvider, {}, h(StaticRouter, { location: path }, content)));
    if (path === '/') {
      const home = await from('pages/Index.tsx');
      const schema = await from('data/homeSchema.ts');
      return { markup: router(h(home.default)), schema: json([schema.educationalOrganizationSchema, schema.coursesItemListSchema]) };
    }
    const [{ default: Body }, { default: Frame }, { default: Contacts }, { publicDock, privatePage }, { activeProject }] = await Promise.all([
      from("publicSite/Body.tsx"), from("publicSite/Frame.tsx"), from("course/ContactTemplates.tsx"),
      from("publicSite/dock.ts"), from("components/formations/courseLinks.ts"),
    ]);
    const markup = router([
      h(Frame, { path, key: "page" }, h(Body, { path, title })),
      h(Contacts, { key: "contacts", ...publicDock(path), project: activeProject(path, "") }),
    ]);
    if (markup.match(/<h1\b/g)?.length !== 1 || !markup.includes('id="acces"') || markup.includes('/src/assets/'))
      throw new Error("Rendu incomplet " + path);
    const schema = json({ "@context": "https://schema.org", "@type": "WebPage", name: title,
      url: "https://ecolet3p.fr" + path, description: route.description, inLanguage: "fr-FR" });
    return { markup, schema, noindex: privatePage(path) };
  }
  return { render, close: () => vite.close() };
}
