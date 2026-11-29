import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * Builds the Anna App bundle from the same components as the web app (../src).
 * - base "./": Anna serves the bundle under /anna-apps/<slug>/<version>/.
 * - next/link is shimmed: inside Anna's iframe there are no site pages to link to.
 * - Output goes to ./bundle, which is what `anna-app` validates and uploads.
 */
export default defineConfig({
  root: here,
  base: "./",
  publicDir: path.resolve(here, "public"),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "next/link", replacement: path.resolve(here, "src/shims/link.tsx") },
      { find: /^@\//, replacement: path.resolve(here, "../src") + "/" },
    ],
  },
  build: {
    outDir: path.resolve(here, "bundle"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
  },
});
