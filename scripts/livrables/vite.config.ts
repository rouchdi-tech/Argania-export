import { defineConfig } from 'vite'

/**
 * Compile le générateur de livrables (TypeScript) en un seul module Node,
 * afin de réutiliser exactement le moteur de règles et les écrivains OOXML
 * de l'application. Aucun plugin Cloudflare : sortie pure Node.
 */
export default defineConfig({
  build: {
    ssr: 'scripts/livrables/entry.ts',
    outDir: '.tools/livrables',
    emptyOutDir: true,
    target: 'node20',
    minify: false,
    rollupOptions: { output: { format: 'es', entryFileNames: 'build.mjs' } },
  },
})
