// Nakon `expo export -p web` pretvara mapu dist/ u PWA:
// dodaje manifest, ikone i oznake za iPhone u index.html te service worker
// koji sprema sve datoteke igre, pa igra radi i bez interneta.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dist = path.join(__dirname, '..', 'dist');
const indexFile = path.join(dist, 'index.html');
if (!fs.existsSync(indexFile)) {
  console.error('build-pwa: nema dist/index.html, prvo pokreni `npx expo export -p web`.');
  process.exit(1);
}

// 1) index.html: jezik, viewport za cijeli zaslon, manifest, ikone, iPhone oznake, registracija SW-a
let html = fs.readFileSync(indexFile, 'utf8');
html = html.replace('<html lang="en">', '<html lang="hr">');
html = html.replace(/<meta name="viewport"[^>]*\/>/,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />');
const head = `
    <meta name="theme-color" content="#03051A" />
    <meta name="description" content="Vukodlak: društvena igra za jedan mobitel" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="apple-touch-icon" href="./icons/icon-180.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Vukodlak" />
    <style>
      html, body { background: #03051A; overscroll-behavior: none; }
      body { touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }
      input, textarea { -webkit-user-select: text; user-select: text; }
    </style>
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js'); });
      }
    </script>
`;
if (!html.includes('manifest.webmanifest')) html = html.replace('</head>', head + '  </head>');
fs.writeFileSync(indexFile, html);

// 2) service worker s popisom svih datoteka; verzija je sažetak sadržaja, pa nova izrada osvježi spremljeno
const files = [];
const walk = (dir) => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else files.push(path.relative(dist, full).split(path.sep).join('/'));
  }
};
walk(dist);
const assets = files.filter((f) => f !== 'sw.js' && f !== 'metadata.json' && !f.endsWith('.map'));
const hash = crypto.createHash('sha1');
for (const f of assets.sort()) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
const version = hash.digest('hex').slice(0, 12);

const sw = `// Automatski napravljeno (scripts/build-pwa.js). Ne uređuj ručno.
const CACHE = 'vukodlak-${version}';
const ASSETS = ${JSON.stringify(['./', ...assets.map((f) => './' + f)], null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vukodlak-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Otvaranje stranice: uvijek spremljena igra, i bez interneta.
  if (req.mode === 'navigate') {
    event.respondWith(caches.match('./index.html').then((r) => r || fetch(req)));
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }))
  );
});
`;
fs.writeFileSync(path.join(dist, 'sw.js'), sw);
fs.writeFileSync(path.join(dist, '.nojekyll'), ''); // GitHub Pages: ne preskači mapu _expo
console.log(`build-pwa: PWA spreman u dist/ (${assets.length} datoteka, verzija ${version})`);
