import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vitest/config';

/**
 * Hors connexion : après le build, écrit dist/sw.js avec la liste EXACTE des fichiers à garder dans le téléphone.
 * La version est l'empreinte de cette liste : un nouveau build remplace l'ancien cache, jamais de mélange.
 */
function serviceWorker(): Plugin {
  return {
    name: 'souche-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const fichiers = ['/', ...Object.keys(bundle).map((f) => '/' + f),
        '/manifest.webmanifest', '/icone.svg', '/icone-192.png', '/icone-512.png', '/polices/public-sans-latin.woff2'];
      const version = createHash('sha256').update(fichiers.join('\n')).digest('hex').slice(0, 12);
      const code = `// produit au build : ne pas éditer à la main
const CACHE = 'souche-${version}';
const FICHIERS = ${JSON.stringify(fichiers)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // navigation : la page d'entrée depuis le cache (l'appli se route par #)
  if (e.request.mode === 'navigate') { e.respondWith(caches.match('/').then((r) => r || fetch(e.request))); return; }
  e.respondWith(caches.match(url.pathname).then((r) => r || fetch(e.request)));
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: code });
    },
  };
}

export default defineConfig({
  plugins: [serviceWorker()],
  test: { include: ['test/**/*.test.ts'], exclude: ['test/e2e/**'], testTimeout: 60_000 },
});
