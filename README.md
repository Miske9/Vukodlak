# Vukodlak 🐺🌕

Društvena igra Vukodlak za **jedan mobitel koji ide u krug**, napravljena u Expo (React Native) i pokreće se u aplikaciji **Expo Go**. Radi bez interneta.
Pravila i uloge prate projektni pravilnik (PDF): tijek igre noć → dan → glasanje, timovi, uvjeti pobjede i 41 uloga (bez Vidovnjaka aure, Detektiva, Tjelohranitelja, Topnika i Osvetnika iz sjene).

## Pokretanje

Potrebni su Node.js 20+ i aplikacija Expo Go na mobitelu.

```bash
npm install
npx expo start
```

Skeniraj QR kod (Android: u Expo Go; iPhone: kamerom). Mobitel i računalo moraju biti na istoj Wi-Fi mreži.
Ako mreža ne dopušta vezu, pokreni `npx expo start --tunnel`.

## Kako se igra

Mobitel je narator: ide u krug, svatko tajno vidi ulogu, noću koristi sposobnost i tajno glasa. Rasprava je uživo. Zvukovi se uključuju i isključuju na početnom ekranu.

## Odabir uloga

- **Točan broj**: sam odrediš koliko će biti koje uloge.
- **Nasumično**: označiš uloge koje mogu biti u igri, a igra ih sama podijeli. Neke se ne moraju pojaviti, a seoske se mogu ponoviti (osim Kupida, Mrzovoljne bake, Nestašnog dječaka, Predsjednika i Snagatora; samostalne i posebni vukovi također su najviše jednom).
  - Vukodlaka je 1 do 6 igrača, 2 za 7–11, 3 za 12–15, a 4 za 16 i više. Običnih seljaka je barem koliko i vukodlaka.

## Tijek igre

1. Upiši imena redom kako sjedite (redoslijed je važan i za Ludog znanstvenika) i odaberi uloge ili uzmi predloženi raspored.
2. **Prva noć je ujedno podjela uloga**: svatko okrene kartu svoje uloge (vukodlaci vide čopor, sestre/braća jedni druge) i odmah odigra noćni potez. Predsjednik se objavljuje ujutro.
3. **Svaka iduća noć**: mobitel ide u krug. Tko ima noćnu sposobnost, koristi je; ostali označe sumnjivca (bez učinka) da se po trajanju poteza ništa ne oda. Vukodlaci vide glasove čopora.
4. **Jutro**: objava stradalih (uloga se otkriva ako je uključeno).
5. **Dan**: rasprava s odbrojavanjem, zatim tajni dnevni krug za dnevne sposobnosti (Svećenik, Gradonačelnik, Pacifist, Vuk noćne more, Vuk sjene) ako ih netko ima.
6. **Glasanje**: tajno, redom. Nakon glasanja vidi se samo broj glasova po igraču i tko je izbačen, nikad tko je za koga glasao. Izjednačeno ili više suzdržanih znači da nitko ne ide.
7. Igra završava kad pobijedi selo, vukodlaci, sekta, ljubavni par ili samostalna uloga. Na kraju se otkrivaju sve uloge i tijek igre.

Tajne poruke (npr. „zaljubljen si u…”, „postao si vukodlak”, „zamijenjena ti je uloga”) igrač vidi na svom idućem potezu. Informacijske uloge imaju zapis svojih saznanja.
Nedovršena igra sprema se na mobitel i nastavlja s početnog ekrana; zaslon se ne gasi tijekom igre.

## Struktura

```
App.tsx                  # navigacija, spremanje igre
src/engine/              # pravila (čisti TypeScript, bez sučelja)
  roles.ts               # sve uloge i njihovi opisi
  game.ts                # noć, dan, glasanje, smrti i lančane posljedice, pobjeda
  actions.ts             # što igrač smije napraviti na svom potezu
  setup.ts               # predloženi rasporedi i provjera postave
  __tests__/             # testovi pravila i tisuće nasumičnih simuliranih igara
src/screens/             # ekrani (priprema, igra, pravila)
src/ui/                  # zajednički elementi, vlastita grafika (SVG), tema
```

## Razvoj

```bash
npm test           # testovi pravila
npm run typecheck  # provjera tipova
npx expo start --web   # brza proba u pregledniku
```

## Igra na iPhoneu bez Expo Go (besplatno, 7 dana)

Projekt za Xcode nastaje naredbom `npx expo prebuild -p ios` (mapa `ios/` se ne sprema u git). Pokretanje je već postavljeno na Release, pa igra radi bez Maca.

1. Xcode → Settings → Components: preuzmi platformu iOS 26. U Settings → Accounts dodaj svoj Apple ID.
2. Otvori `ios/Vukodlak.xcworkspace`, odaberi cilj Vukodlak → Signing & Capabilities → Team: *(Personal Team)*.
3. Spoji iPhone kabelom, potvrdi „Vjeruj ovom računalu” i uključi Postavke → Privatnost i sigurnost → Način rada za razvojne programere.
4. U Xcodeu gore odaberi svoj iPhone i pritisni ▶ (Run).
5. Na iPhoneu: Postavke → Općenito → VPN i upravljanje uređajima → povjeri svoj Apple ID.

Besplatni potpis vrijedi 7 dana; nakon toga ponovno spoji iPhone i pritisni ▶.

Napomene: `npm install` sam pokreće `scripts/patch-expo-jsi.js` (popravak za Xcode 26.0). Ako se mapa `ios/` ponovno napravi, u projektu postavi *User Script Sandboxing* na *No*.

## Igra kao PWA (web aplikacija, trajno besplatno)

```bash
npm run build:web   # napravi mapu dist/ (igra + manifest + service worker za rad bez interneta)
npm run serve:web   # probaj lokalno na http://127.0.0.1:8765
```

Objava na GitHub Pages (https://miske9.github.io/Vukodlak/): `npm run deploy:web` izradi igru i stavi je na granu `gh-pages`. Jednom u repozitoriju na GitHubu: Settings → Pages → Source: Deploy from a branch → `gh-pages` / `(root)` → Save. Adresa je zadana s `experiments.baseUrl` u `app.json`.

Na iPhoneu otvori adresu u Safariju → Dijeli → Dodaj na početni zaslon. Igra se otvara preko cijelog zaslona i radi bez interneta. Nakon izmjena ponovno pokreni `npm run deploy:web`.
