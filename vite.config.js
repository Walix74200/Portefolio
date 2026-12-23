import { defineConfig } from 'vite';
import { contenu } from './scripts/contenu.mjs';

// BASE_URL est fourni par le déploiement GitHub Pages (« /nom-du-depot/ »).
export default defineConfig(({ command }) => ({
  base: process.env.BASE_URL || '/',
  plugins: [contenu({ brouillons: command === 'serve' })],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
}));
