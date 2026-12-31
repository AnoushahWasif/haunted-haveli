import { defineConfig } from "vitest/config";

// GitHub Pages serves the site from /<repo>/; VITE_BASE overrides it for other hosts.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/haunted-haveli/",
  // three.js alone is over Vite's 500 KB raw warning; it's about 140 KB once gzipped.
  build: { target: "es2022", sourcemap: true, chunkSizeWarningLimit: 750 },
  test: { include: ["tests/**/*.test.ts"] },
});
