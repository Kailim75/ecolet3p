import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";
import { imagetools } from "vite-imagetools";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  build: {
    sourcemap: false,
    manifest: true,
    rollupOptions: {
      input: { publicPages: path.resolve(__dirname, "src/publicEntry.ts"), home: path.resolve(__dirname, "src/homeEntry.tsx"), index: path.resolve(__dirname, "index.html"), catalogue: path.resolve(__dirname, "src/catalogueEntry.ts"), online: path.resolve(__dirname, "src/onlineEntry.ts"), contact: path.resolve(__dirname, "src/contactEntry.tsx"), school: path.resolve(__dirname, "src/schoolEntry.tsx"), rental: path.resolve(__dirname, "src/rentalEntry.tsx"), renewal: path.resolve(__dirname, "src/renewalEntry.tsx"), initial: path.resolve(__dirname, "src/initialEntry.tsx") },
      output: {
        manualChunks(id) {
          // Ne pas entraîner Framer Motion dans chaque écran qui utilise JSX.
          if (/\/node_modules\/(?:react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return "vendor";
          if (/\/node_modules\/(?:framer-motion|motion-dom|motion-utils)\//.test(id)) return "motion";
        },
      },
    },
  },
  plugins: [
    react(),
    imagetools(),
    mode === "development" && componentTagger(),
    ViteImageOptimizer({
      // Les logos SVG sont livrés tels quels. Seules les images matricielles sont optimisées.
      exclude: /\.svg$/i,
      png: {
        quality: 80,
      },
      jpeg: {
        quality: 80,
      },
      jpg: {
        quality: 80,
      },
      webp: {
        lossless: false,
        quality: 70,
        alphaQuality: 70,
        effort: 6,
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    // NE PAS ajouter "react-helmet-async" ici : testé en production le 20/07/2026,
    // cela casse le contexte Helmet et plus aucune balise n'est rendue sur tout le site.
    dedupe: ["react", "react-dom"],
  },
}));
