import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import utopiaHtml from './build/utopia-html.js';
import { pages, site } from './site.config.js';

export default defineConfig({
  appType: 'mpa',
  plugins: [utopiaHtml({ site, pages })],
  build: {
    rollupOptions: {
      input: Object.keys(pages).map((chave) => resolve(import.meta.dirname, `.${chave}`)),
    },
  },
});
