import { defineConfig } from '@playwright/test';

// Edge déjà installé sur la machine : aucun navigateur à télécharger.
export default defineConfig({
  testDir: 'test/e2e',
  timeout: 60_000,
  use: { channel: 'msedge', baseURL: 'http://localhost:4179', viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Africa/Casablanca' },
  webServer: { command: 'npm run build && npx vite preview --port 4179 --strictPort', url: 'http://localhost:4179', reuseExistingServer: false, timeout: 120_000 },
});
