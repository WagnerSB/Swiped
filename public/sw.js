/*
 * Service worker do Swiped (PWA web).
 *
 * Este arquivo fica em `public/`, então o `expo export` o copia para a raiz
 * de `dist/`. Durante o build, `scripts/pwa-postbuild.mjs` substitui a
 * constante VERSION por um hash do conteúdo gerado — assim, a cada deploy o
 * cache antigo é descartado automaticamente.
 *
 * Estratégia:
 *  - Navegação (abrir o app): rede primeiro, caindo para o index.html em cache
 *    quando estiver offline.
 *  - Arquivos estáticos (bundle JS, CSS, ícones, fontes): cache primeiro com
 *    revalidação em segundo plano (stale-while-revalidate).
 *  - Qualquer outra coisa (inclusive a API, que roda em outro host): passa
 *    direto pela rede, sem cache.
 */

const VERSION = '__SW_VERSION__';
const CACHE_PREFIX = 'swiped-';
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`;

const BASE_URL = new URL('./', self.location.href);
const OFFLINE_URL = new URL('./index.html', BASE_URL).href;

// O mínimo para o app abrir (e mostrar a tela) sem internet.
const PRECACHE_URLS = [
  './',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

const CACHEABLE_ASSET = /\.(?:js|mjs|css|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|otf|json)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // add() individual: se um arquivo faltar, não derruba a instalação toda.
      await Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Só intercepta recursos do próprio site. A API (FastAPI) roda em outro
  // host e precisa sempre ir para a rede.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (isCacheableAsset(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event, request));
  }
});

function isCacheableAsset(pathname) {
  return pathname.includes('/_expo/static/') || CACHEABLE_ASSET.test(pathname);
}

async function handleNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      // Guarda a versão mais recente do app para o modo offline.
      const cache = await caches.open(CACHE_NAME);
      await cache.put(OFFLINE_URL, response.clone());
    }
    return response;
  } catch {
    const cache = await caches.open(CACHE_NAME);
    const cached = (await cache.match(request)) || (await cache.match(OFFLINE_URL));
    if (cached) return cached;

    return new Response(
      `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />` +
        `<meta name="viewport" content="width=device-width, initial-scale=1" />` +
        `<title>Swiped - sem conexão</title></head>` +
        `<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;` +
        `background:#0f0f0f;color:#fff;font-family:system-ui,sans-serif;text-align:center">` +
        `<div><h1 style="font-size:18px;font-weight:600">Você está sem conexão</h1>` +
        `<p style="opacity:.7;font-size:14px">Abra o app novamente quando a internet voltar.</p></div>` +
        `</body></html>`,
      { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    })
    .catch(() => cached);

  if (cached) {
    // Mantém a atualização viva mesmo depois de responder do cache.
    event.waitUntil(network.catch(() => undefined));
    return cached;
  }

  return network;
}
