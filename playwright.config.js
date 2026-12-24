import { defineConfig } from '@playwright/test';

const PORTA = 4179;
// DIST_DIR permite capturar a referência a partir do build de outro commit.
const pasta = process.env.DIST_DIR || 'dist';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  snapshotPathTemplate: '{testDir}/base/{arg}{ext}',
  use: { baseURL: `http://localhost:${PORTA}`, channel: 'chrome' },
  // Tempo por quadro só vale com o computador livre: roda sozinho, depois dos outros.
  projects: [
    { name: 'site', testIgnore: '**/cena-custo.spec.mjs' },
    { name: 'custo', testMatch: '**/cena-custo.spec.mjs', dependencies: ['site'], fullyParallel: false, workers: 1 },
  ],
  webServer: {
    command: `npx vite preview --port ${PORTA} --strictPort --outDir "${pasta}"`,
    port: PORTA,
    reuseExistingServer: false,
  },
});
