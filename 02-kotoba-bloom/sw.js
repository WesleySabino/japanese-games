// The build replaces this line. Development always reads from the server.
const release = null;

if (release) {
  const scope = self.registration.scope;
  const prefix = `kotoba-bloom:${scope}:`;
  const name = prefix + release.version;
  const requests = Object.entries(release.integrity).map(([file, integrity]) =>
    new Request(new URL(file, scope), { integrity, cache: 'reload' })
  );
  const urls = new Set(requests.map(request => request.url));

  // Install a whole matching release. Keep existing tabs on their current
  // worker until they close, so they cannot pick up only part of an update.
  self.addEventListener('install', event => {
    event.waitUntil(caches.open(name).then(cache => cache.addAll(requests)));
  });

  self.addEventListener('activate', event => {
    event.waitUntil((async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (request.mode === 'navigate') url.search = '';
    const key = url.href === scope ? new URL('index.html', scope).href : url.href;
    if (!urls.has(key)) return;
    event.respondWith(caches.match(key, { cacheName: name }).then(hit => hit || fetch(request)));
  });
}
