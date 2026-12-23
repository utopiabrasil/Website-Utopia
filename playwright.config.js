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
  webServer: {
    command: `npx vite preview --port ${PORTA} --strictPort --outDir "${pasta}"`,
    port: PORTA,
    reuseExistingServer: false,
  },
});
