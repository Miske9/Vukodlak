# Vukodlak 🐺🌕

Mobilna verzija društvene igre Vukodlak za **jedan mobitel koji ide u krug**. Aplikacija je pripovjedač:
tajno dijeli uloge, vodi noć, objavljuje jutro, vodi glasanje i provjerava pobjedu. Radi bez interneta.

Pravila su iz pravilnika `Vukodlak_pravila.pdf`. Prva verzija sadrži klasični set (poglavlje 14):
seljanin, vukodlak, alfa vukodlak, vidovnjak, vještica, lovac, zaštitnik, Kupid, djevojčica i gradonačelnik.

## Pokretanje

Potrebni su Node.js (20 ili noviji) i aplikacija **Expo Go** na mobitelu (Android ili iOS).

```bash
npm install
npx expo start
```

Skeniraj QR kod iz terminala: na Androidu u aplikaciji Expo Go, na iPhoneu kamerom. Mobitel i računalo moraju biti na istoj Wi-Fi mreži.

## Kako se igra

1. Upiši imena redom kako sjedite u krugu i odaberi uloge (aplikacija predlaže raspored prema broju igrača).
2. Mobitel ide u krug i svatko tajno vidi svoju ulogu.
3. Ako je uključen gradonačelnik, svi ga javno biraju.
Mobitel uvijek ide istim redom, od prvog do zadnjeg igrača po sjedenju: noću, pri podjeli uloga i pri glasanju.

4. **Noć:** mobitel ide u krug dva puta. Svaki živi igrač dobije potez:
   - 1. krug: zaštitnik štiti, vidovnjak provjerava, Kupid spaja zaljubljene (prva noć), vukodlaci glasaju za žrtvu,
     a ostali samo pritisnu Gotovo i dodaju mobitel dalje.
   - 2. krug: vještica bira napitak života (baca ga na cijelo selo i spašava svakoga koga su vukodlaci napali, ne znajući koga), napitak smrti ili preskače (svaki napitak jednom u igri), alfa odlučuje o pretvaranju, djevojčica može provirivati,
     zaljubljeni se upoznaju (prva noć).
5. **Jutro:** aplikacija objavljuje tko je stradao. Lovac puca, a umrli gradonačelnik bira nasljednika.
6. **Dan:** rasprava s odbrojavanjem, zatim javno glasanje (svaki igrač redom dodirne svoj izbor). Selo može i preskočiti glasanje.
7. Igra završava kad pobijedi selo, vukodlaci ili mješoviti zaljubljeni. Na kraju se otkrivaju sve uloge i tijek igre.

Svaki igrač na početku automatski dobiva animirani lik (životinju) koji se prikazuje uz njegovo ime tijekom cijele igre.

Nedovršena igra sprema se na mobitel i može se nastaviti s početnog ekrana.

## Postavke igre

Gradonačelnik, otkrivanje uloga eliminiranih, suzdržavanje pri glasanju, glasovna naracija i trajanje rasprave.

## Struktura

```
App.tsx                    # odabir ekrana, spremanje igre, naracija
src/engine/                # pravila igre (čisti TypeScript, bez sučelja)
  types.ts  roles.ts  setup.ts  game.ts  rng.ts
  __tests__/               # testovi pravila i nasumične simulacije cijelih igara
src/screens/               # ekrani (postavke, podjela uloga, noć, dan, glasanje, kraj)
src/components/ui.tsx      # zajednički elementi sučelja
src/services.ts            # spremanje, naracija, vibracija
```

## Razvoj

```bash
npm test           # testovi pravila
npm run typecheck  # provjera tipova
```
