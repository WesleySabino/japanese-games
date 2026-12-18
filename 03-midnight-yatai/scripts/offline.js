// build.js prefixes this worker with the release version and integrity map.
const scope = self.registration.scope;
const prefix = `midnight-yatai:${scope}:`;
const cacheName = prefix + release.version;
const requests = Object.entries(release.integrity).map(([file, integrity]) =>
  new Request(new URL(file, scope), { integrity, cache: 'reload' })
);
const urls = new Set(requests.map(request => request.url));

// Precache one complete version. Wait for previous tabs to close before
// activating an update, so a shift never mixes two builds.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Media elements may request just a byte range, even on the first play.
async function serve(request, key) {
  const hit = await caches.match(key, { cacheName });
  if (!hit) return fetch(request);
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range'));
  if (!range) return hit;
  const bytes = await hit.blob();
  const start = Number(range[1]);
  const end = Math.min(bytes.size - 1, range[2] ? Number(range[2]) : bytes.size - 1);
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.size}` } });
  }
  return new Response(bytes.slice(start, end + 1, bytes.type), {
    status: 206,
    headers: {
      'Content-Range': `bytes ${start}-${end}/${bytes.size}`,
      'Content-Length': end + 1 - start,
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') url.search = '';
  const key = url.href === scope ? new URL('index.html', scope).href : url.href;
  if (urls.has(key)) event.respondWith(serve(request, key));
});
