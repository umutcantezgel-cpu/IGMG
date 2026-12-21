# ts-fsrs 5.4.2 -> 6.0.1: nur falls trotz Empfehlung "hold" gewünscht

Empfehlung bleibt **hold** (Gründe: `web/docs/adr/0001-versionen.md`, Fortschreibung 21.12.2026). Falls doch: dieser Weg ist rechnerisch gleich wie heute
(geprüft am 21.12.2026: 253.701 Einzelschritte und 30.000 Mehrkarten-Nachspiele samt Basis-Rundreise, 0 Abweichungen; Prüfskripte lagen
nur in der Arbeitsumgebung der Recherche).

## Was ts-fsrs 6 ohne Anpassung anders rechnet (gemessen mit den Parametern aus `web/src/lib/lernapp/srs.ts`)

1. "schwer" (Hard) in einem (Neu-)Lernschritt mit `learning_steps ['1m','10m']`: 5.4.2 rundet (1+10)/2 auf **6 min**,
   6.0.1 plant **5 min 30 s** (Changelog 6.0.0 "preserve ... second precision"). Nur `faellig` weicht ab (−30 s), alle
   anderen Felder gleich. Betroffen: 24,6 % aller Einzelschritte im Zufallsmuster, 20,5 % der Endstände.
2. Höchstintervall: 5.4.2 kann `scheduled_days = 36501` liefern, 6.0.1 kappt auf 36500 (erst nach Jahrzehnten erreichbar).
3. `Card.elapsed_days` entfällt (Typ und Rückgabe) -> `Kartenstand.tageVergangen` muss selbst berechnet werden
   (`KartenstandSchema` in `sync/protokoll.ts` ist `strictObject` und verlangt das Feld; alte Clients senden/erwarten es).
4. `FSRSVersion` lautet `v6.0.1` statt `v5.4.2 using FSRS-6.0`.
5. Neue Laufzeitabhängigkeit `@open-spaced-repetition/srs-kit@1.0.1` (BSD-3-Clause) landet im Client-Bündel;
   Bündel des Planers +4,1 KB gz (esbuild, minifiziert: 6,7 -> 10,8 KB gz). Lädt nur in nachgeladenen Chunks
   (`lokal/ableitung` per `import()`), trotzdem `scripts/lernapp-budget.mjs` nachmessen.
6. `fsrs()`, `generatorParameters`, `createEmptyCard`, `useStrategy`, `StrategyMode` sind in 6.x `@deprecated`.

## Änderungen

1. `web/package.json`: `"ts-fsrs": "6.0.1"`.
2. `web/src/lib/lernapp/srs.ts`: Diff `srs-ts-fsrs-6.diff` (tsc 5.9.3 strict ok):
   Lernschritt-Resolver mit `Math.round(scheduledMinutes)` über `useStrategy(StrategyMode.LEARNING_STEPS, …)`,
   eigenes `tageZwischen` (UTC-Kalendertage, wie 5.4.2 `dateDiffInDays`; das ts-fsrs-6-Export ist deprecated),
   `ausKarte(karte, c, tageVergangen, letzteNote)`, `zuKarte` ohne `elapsed_days`. `FSRS_PARAMETERVERSION` bleibt
   `'fsrs6/ts-fsrs-5.4.2/1'` (gleiche Parameter, gleiche Ergebnisse -> keine Neuberechnung, kein Churn in gespeicherten Ständen).
3. `web/tests/unit/lernapp/srs.test.ts`:
   - Zeile 45 `expect(FSRSVersion).toMatch(/^v5\.4\.2 /);` -> `expect(FSRSVersion).toBe('v6.0.1');`
     (Testname "entspricht der gepinnten Bibliothek" bleibt; `default_w` ist in 6.0.1 unverändert exportiert und gleich).
   - neu (Regression der Rundung und von tageVergangen; Werte mit beiden Fassungen berechnet, identisch):
     ```ts
     it('schwer im Lernschritt: 6 Minuten wie ts-fsrs 5.4.2; tageVergangen in UTC-Kalendertagen', () => {
       expect(spieleKarteNach('k', [b('k', 'schwer', '2026-10-01T10:00:00.000Z')])).toMatchObject({
         zustand: 'lernen', faellig: '2026-10-01T10:06:00.000Z', tageVergangen: 0,
       });
       const s = spieleKarteNach('k', [
         b('k', 'gut', '2026-10-01T10:00:00.000Z', G1, 0),
         b('k', 'gut', '2026-10-01T10:10:00.000Z', G1, 1),
         b('k', 'schwer', '2026-10-05T23:59:00.000Z', G1, 2),
         b('k', 'gut', '2026-10-09T00:01:00.000Z', G1, 3),
       ]);
       expect(s).toMatchObject({ zustand: 'wiederholen', faellig: '2026-10-31T00:01:00.000Z', tageVergangen: 4, tageGeplant: 22 });
     });
     ```
4. `web/src/lib/lernapp/quellen.ts` Zeile 58: `version: '6.0.1'` (Urheberzeile in LICENSE unverändert
   "Copyright (c) 2026 Open Spaced Repetition").
5. Namensnennung srs-kit (BSD-3-Clause verlangt den Hinweis auch bei Weitergabe in Binärform, das minifizierte Bündel):
   - `src/lib/lernapp/lizenztexte.ts`: `'BSD-3-Clause'` mit dem Text aus
     `node_modules/.pnpm/@open-spaced-repetition+srs-kit@1.0.1/node_modules/@open-spaced-repetition/srs-kit/LICENSE`
     ohne Urheberzeile (Urheber: "Copyright (c) 2026, Open Spaced Repetition contributors").
   - `src/lib/lernapp/quellen.ts` `BIBLIOTHEKEN`: Eintrag `{ id: 'srs-kit', name: '@open-spaced-repetition/srs-kit',
     version: '1.0.1', urheber: 'Copyright (c) 2026, Open Spaced Repetition contributors',
     adresse: 'https://github.com/open-spaced-repetition/ts-fsrs', lizenz: 'BSD-3-Clause' }` (Kommentar: von ts-fsrs mitgebündelt).
   - `tests/unit/lernapp/quellen.test.ts`: `zuPaket['srs-kit'] = '@open-spaced-repetition/srs-kit'`, `ordner()` für das
     verschachtelte Paket (pnpm: neben ts-fsrs, `join(realpathSync(join(WEB,'node_modules','ts-fsrs')), '..', '..', '@open-spaced-repetition', 'srs-kit')`),
     im Website-Abgleich `bibliothek['srs-kit'] = 'ts-fsrs'` (wie tokenizers -> transformers-js).
   - Darstellung der Lizenzgruppe auf `/lern-app/[ui]/quellen` (`page.tsx` Zeilen ~95/290 iterieren über Lizenzen) prüfen;
     ggf. Texte in `messages/lernapp/*.json`.
6. Doku: `docs/adr/0038-…md` Zeilen 65/96 (Version), `_lernapp/…` nicht (abgeschlossener Lauf).

## Prüfen
`pnpm typen`, `pnpm exec vitest run --project unit tests/unit/lernapp/srs.test.ts tests/unit/lernapp/sitzung.test.ts
tests/unit/lernapp/quellen.test.ts tests/unit/lernapp/bundle-regeln.test.ts`, Integration `lernapp-*` (Sync/Verdichtung),
Produktionsbau + `node scripts/lernapp-budget.mjs`.
