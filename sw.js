// Keeps a copy of the game so it opens without a connection. Always tries the network first, so a new version shows up at once.
const CACHE = 'maram', FONTS = ['be-vietnam-pro-400', 'be-vietnam-pro-600', 'be-vietnam-pro-700', 'bungee-400'].flatMap(f => [`play/fonts/${f}-latin.woff2`, `play/fonts/${f}-vietnamese.woff2`]);
const SIDE = ['hero', 'same', 'tale', 'stuff', 'world', 'run', 'fight', 'beasts', 'show', 'touch', 'bar', 'main'].map(f => `play/ngang/${f}.js`);
const FILES = ['play/', ...SIDE, 'play/cu.html', 'play/portal.js', 'play/game.js', 'play/season.js', 'play/event.js', 'play/noel.js', 'play/shop.js', 'play/gate.js', 'play/road.js', 'play/shrine.js', 'play/rank.js', 'play/blade.js', 'play/pets.js', 'play/glow.js', 'play/boss.js', 'play/goal.js', 'play/endless.js', 'play/story.js', 'play/move.js', 'play/admin.js', 'play/pad.js', 'play/audio.js', 'play/fonts/fonts.css', 'design/art.js', 'manifest.webmanifest', 'brand/avatar-64.png', 'brand/avatar-192.png', 'brand/avatar-512.png', ...FONTS];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = () => cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok && !r.redirected) e.waitUntil(cache.put(e.request, r.clone())); return r; });
    const late = new Promise(done => setTimeout(done, 4000)).then(saved); // a very slow connection: play the copy instead of waiting
    try { return await Promise.race([net, late.then(r => r || net)]); } catch (err) { return await saved() || e.request.mode === 'navigate' && e.request.url.includes('/play/') && await cache.match('play/') || Response.error(); }
  })());
});
