// Automatski napravljeno (scripts/build-pwa.js). Ne uređuj ručno.
const CACHE = 'vukodlak-3f00dea6cd89';
const ASSETS = [
  "./",
  "./_expo/static/js/web/index-9f384018b0cc28d300b6713e97c8d4a7.js",
  "./assets/assets/sounds/day.618e7ad343418302b7623eab82312c59.wav",
  "./assets/assets/sounds/death.1bac69243b7668c4dc176ca86eb066a3.wav",
  "./assets/assets/sounds/flip.97ea5406e29e40dda0a9aaf28a461c39.wav",
  "./assets/assets/sounds/night.51f70431459fb7ea94c331078e295ace.wav",
  "./assets/assets/sounds/select.13a5ff8244e02e3e578af760f649677b.wav",
  "./assets/assets/sounds/tap.9e63c8c1b78e5e73815b77ba3ec5e0da.wav",
  "./assets/assets/sounds/vote.a04008494187d96532081fae43fd4e2d.wav",
  "./assets/assets/sounds/win.36721c3415177ba46ca8d56fa02be414.wav",
  "./assets/assets/sounds/wolves.21c95823e879a9f60cc9002e224feefc.wav",
  "./assets/node_modules/@expo-google-fonts/cinzel/400Regular/Cinzel_400Regular.1751891facafee36e80586cfed227fc1.ttf",
  "./assets/node_modules/@expo-google-fonts/cinzel/500Medium/Cinzel_500Medium.18f1755ffc108cbec9ac27c7a98c0b18.ttf",
  "./assets/node_modules/@expo-google-fonts/cinzel/600SemiBold/Cinzel_600SemiBold.3b46e60e610c5f493298d3815ad999d4.ttf",
  "./assets/node_modules/@expo-google-fonts/cinzel/700Bold/Cinzel_700Bold.7fa8033ca19d3d9dea10e6f019712228.ttf",
  "./assets/node_modules/@expo-google-fonts/cinzel/800ExtraBold/Cinzel_800ExtraBold.b12572c89966dc70008bf37a6e6cf5be.ttf",
  "./assets/node_modules/@expo-google-fonts/cinzel/900Black/Cinzel_900Black.2c9b9deb7c974178ecfc54e6425de4ff.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/200ExtraLight/Nunito_200ExtraLight.e3195ab4d111cebd50de96951ef3bbb5.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/200ExtraLight_Italic/Nunito_200ExtraLight_Italic.0f44842abdc321a4e8ef5f2d6eba013d.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/300Light/Nunito_300Light.cc4216a006ff27ad663b12c8d74708ef.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/300Light_Italic/Nunito_300Light_Italic.48b8e1e1d609d04a229cb167ba18ea4d.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/400Regular/Nunito_400Regular.f04f0e9ff969fd52a75deade3a9761cd.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/400Regular_Italic/Nunito_400Regular_Italic.0967d8e924905d0a4a70f38830288891.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/500Medium/Nunito_500Medium.04058d9f3583d30ece037e060c5b9721.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/500Medium_Italic/Nunito_500Medium_Italic.cabcea7d7b9c755ec132e2fe3efe4138.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/600SemiBold/Nunito_600SemiBold.b1364260246b29fd9393a1a071f3af61.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/600SemiBold_Italic/Nunito_600SemiBold_Italic.d3964a4faac6f9f959c6495f7e8bb1cc.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/700Bold/Nunito_700Bold.c133c0b8cd169e7798d0cd239477cf32.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/700Bold_Italic/Nunito_700Bold_Italic.c9d7af177a1a205c866662164104d9f0.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.2b1bb82750274fc2d1043bf3891cb531.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/800ExtraBold_Italic/Nunito_800ExtraBold_Italic.eb8fe8521b6a7c128572d90528b415d6.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.3ffae19d12dc67269f5cdd8d7a0aaeaf.ttf",
  "./assets/node_modules/@expo-google-fonts/nunito/900Black_Italic/Nunito_900Black_Italic.2c030d352cb022edf2f941cadc8367f7.ttf",
  "./favicon.ico",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./manifest.webmanifest"
];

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
