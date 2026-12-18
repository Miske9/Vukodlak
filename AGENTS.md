Expo (SDK 58) aplikacija za Expo Go: društvena igra Vukodlak za jedan mobitel. Komunikacija i tekstovi su na hrvatskom.

- Pravila su u `src/engine/` i ne ovise o Reactu. Svaka promjena pravila ide uz test u `src/engine/__tests__/`.
- Navigacija je jednostavan prekidač ekrana u `App.tsx` (bez Expo Routera), a faza igre je u `Game.phase`.
- Koristi samo module koji postoje u Expo Go; pakete dodaj s `npx expo install`.
- Prije predaje: `npm test` i `npm run typecheck`.
- Ne koristi tuđe nazive, logotipe ni grafiku drugih igara.
