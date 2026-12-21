# Bericht: Stack-Upgrade und Sicherheitsupdate (21.12.2026)

Auftrag des Nutzers: Sicherheitsprüfung, alle Bausteine auf den modernsten Stand bringen, fertigstellen und live stellen.

## Ergebnis

- **Sicherheit:** `pnpm audit` vorher 63 Befunde (4 kritisch, 25 hoch, 30 mittel, 4 niedrig), nachher **keine**.
- **Versionen:** überall die neueste *reife* Fassung, das heißt mindestens 14 Tage alt (Projektregel L0-E10). Ausnahme als
  Sicherheitsupdate (L3-E14): Next.js 16.5.3 mit `eslint-config-next` und `@next/bundle-analyzer` derselben Ausgabe.
  Die Regel steht jetzt als pnpm-Richtlinie in `web/pnpm-workspace.yaml` (`minimumReleaseAge`, auch für indirekte Pakete).
- Vollständige Tabelle und Gründe: `web/docs/adr/0001-versionen.md`, Fortschreibung 21.12.2026.

| Bereich | vorher | nachher |
|---|---|---|
| Next.js | 16.4.2 + eigener Patch P4 | 16.5.3, Patch entfällt (upstream behoben) |
| React | 19.3.0 | 19.3.1 |
| TypeScript | 5.9.3 | 6.0.3 (7.x zurückgestellt, s. u.) |
| ESLint / eslint-config-next | 9.39.5 / 16.4.2 | 10.16.0 / 16.5.3 |
| next-intl | 4.14.9 | 4.16.3 |
| better-auth (+ passkey) | 1.7.7 | 1.7.29; CLI `@better-auth/cli` (veraltet) → `auth` |
| PGlite | 0.5.8 (PostgreSQL 18) | 0.6.1 (PostgreSQL 19) |
| Tiptap | 3.31.4 | 3.35.2 |
| lucide-react | 1.55.0 | 1.88.0 (Bildkarten neu erzeugt) |
| radix-ui | 1.7.0 | 1.8.3 |
| Tailwind CSS | 4.3.3 | 4.3.5 |
| vitest / vite | 5.0.3 / 8.3.4 | 5.1.2 / 8.4.1 |
| Playwright / axe | 1.64.0 / 4.13.0 | 1.65.2 / 4.14.1 |
| nodemailer | 10.1.0 | 10.6.4 |
| zod | 4.6.5 | 4.6.7 |
| altcha / altcha-lib | 3.3.0 / 2.6.0 | 3.8.0 / 2.10.0 |
| transformers.js | 4.3.0 | 4.3.2 (gleicher onnxruntime-web-Build) |
| prettier | 3.9.10 | 3.10.2 |
| entfernt | `@lhci/cli` (unbenutzt), `@better-auth/cli` | |

## Codeänderungen, die das Upgrade verlangt

- `next.config.ts`: `durableUseCacheEntries: false` (16.5 übernimmt sonst `'use cache: remote'`-Einträge über Deployments,
  obwohl sich Inhalte beim Bau ohne Codeänderung ändern); `turbopackChunking.maxMergeChunkSize` 30000 → 12000 (Turbopack
  misst seit 16.5 minifizierte Bytes).
- Patch `patches/next@16.4.2.patch`, `patchedDependencies`, `tests/unit/next-patch.test.ts` und die Patch-Zeilen im
  `Dockerfile` entfernt.
- `src/lib/konto/webauthn.ts`: Typ-Anpassung an das strengere `lib.dom` von TypeScript 6 (`PublicKeyCredential.toJSON`).
- `src/components/vorfuehrung/TestZugang.tsx`: begründete Lint-Ausnahme (Abmelden ist ein Route Handler, keine Seite; die
  Regel `no-html-link-for-pages` erkennt in 16.5 Konstanten).
- Barrierefreiheit (axe 4.14 prüft `label-content-name-mismatch` jetzt als WCAG 2.1 A): Sprachwahl nennt ihr sichtbares
  Kürzel im Namen, Netzwerk-Links im Fuß trennen Name und Länderkürzel, `pfad.zurStartseite` auf Türkisch „Ana Sayfa“ wie
  sichtbar (Schlüssel steht schon in `messages/neu-uebersetzt.json`).
- Versionsangaben im Quellenverzeichnis (`src/lib/lernapp/quellen.ts`, `messages/bereiche/quellen.json`), Schriften-Quellen
  und Kommentare nachgezogen; Bildkarten der Lern-App mit `scripts/lernapp/symbole.mjs` aus Lucide 1.88 neu erzeugt
  (`bike` ist dort ein Verweis auf `person-cycling`; offen für die Redaktion: `_lauf/MENSCHEN.md` M-124).
- `scripts/auth-schema.mjs` ruft die neue CLI (`auth generate`); das erzeugte Schema ist unverändert, keine Migration.
- `pnpm-workspace.yaml`: Overrides gegen die letzten transitiven Befunde (`drizzle-kit>@esbuild-kit/esm-loader` entfällt,
  `@vercel/cli-config>zod` ^4.6.7), Peer-Freigabe ESLint 10 für jsx-a11y/react/import.

## Bewusst zurückgestellt

- **TypeScript 7:** typescript-eslint bricht mit TS 7 ab, eslint-config-next verlangt `typescript < 6.1.0`, drei Unit-Tests
  nutzen die klassische TS-API, die TS 7 nicht mehr hat, und damit scheitert auch die Typprüfung im Bau.
- **ts-fsrs 6:** verschiebt die Fälligkeit nach „schwer“ in Lernschritten um 30 s und entfernt `elapsed_days`; kein
  Sicherheits- oder Fachnutzen. Ein ergebnisgleicher Weg mit Rundungs-Shim liegt bereit: `ts-fsrs-6/LIESMICH.md`.
- **fast-check 5, @vercel/blob 3, @vercel/functions 4:** noch keine 14 Tage alt. fast-check 5 braucht `await fc.assert` in
  12 Testdateien (sonst bestehen verletzte Eigenschaften still).
- **@types/node 26:** Laufzeit bleibt Node 24.
- **Prettier 3.10 und arabische Lern-App-Inhalte:** 3.10 misst arabische Vokalzeichen mit Breite 0 und würde über 100
  JSON-Dateien unter `inhalte/lernapp` neu umbrechen. Nicht nachgezogen (nur Zeilenumbrüche); `lint-staged` formatiert eine
  solche Datei beim nächsten Commit, der sie berührt.

## Hinweise für die Entwicklung

- PGlite 0.6 öffnet Datenverzeichnisse von 0.5.x nicht: lokal `rm -rf web/.pglite web/.pglite-bau web/.vorfuehrung`, dann
  Migration und Seeds wie gewohnt.
- Neue Paketversionen nimmt pnpm erst nach 14 Tagen. Für ein Sicherheitsupdate befristet in `minimumReleaseAgeExclude`
  eintragen; die drei Next-Einträge nach dem 31.12.2026 streichen.

## Prüfung

Alle Prüfungen im eigenen Arbeitsbaum, Node 24, pnpm 12.11.2:

- `pnpm audit`: keine Befunde. `pnpm install --frozen-lockfile`: Lockfile besteht die Lieferketten-Richtlinie.
- `pnpm typen` (Next-Typgen + `tsc`, TypeScript 6.0.3): grün. `pnpm lint` (ESLint 10.16): grün.
- `pnpm test:unit`: 239 Dateien, 4286 Tests grün (nach Anpassung des Bildkarten-Wächters an Lucide 1.88).
- Vorführbau wie auf Vercel ohne `DATABASE_URL` (Bau-Datenbank mit PGlite 0.6.1: Migrationen, Seeds, Beispielkonten,
  Schnappschuss, Suchindex; `next build` mit 2511 Seiten): grün. Typprüfung im Bau mit TypeScript 6: grün.
- Standalone-Server: Startseite, `/tr`, `/en`, `/praesentation` (auch `?start=de`, `/tr/praesentation`),
  `/verwaltung/anmelden`, `/lern-app/de|tr`, Gebetszeiten, Kontakt, Quellen, Impressum, Service Worker, Altcha-Worker: 200.
- Ehemaliger Fehler P4: Weiterleitung aus der Verwaltung (als admin über den Testzugang angelegt), erster Abruf
  `x-nextjs-cache: MISS` → 308 mit genau einer `location` und einer `link`-Zeile; zweiter Abruf (HIT) ebenso.
- E2E `praesentation.spec.ts` (Playwright 1.65.2, Telefon und Desktop): 15 bestanden, 5 übersprungen (wie vorher).
- Assistent der Startseite (Probe wie im Selbstpräsentations-Bericht): Start mit Ton, tr-Karte, Schließen, Direktstart,
  Telefon-Karte; 0 Fehler.
- E2E `barrierefreiheit.spec.ts` gegen den Vorführbau (axe 4.14.1): 284 bestanden, 22 rot. Davon 18 auf den Elifbe-Seiten
  (`label-content-name-mismatch` an den Buchstabenkarten: sichtbare Nummer und Zeichen fehlen im `aria-label`) – behoben,
  die Karte nimmt ihren Namen jetzt aus dem Inhalt (versteckter Text „Elif, Buchstabe 1“, sichtbare Teile `aria-hidden`);
  mit axe 4.14.1 auf /elifbe, /elifbe/buchstaben, /elifbe/buchstaben/be, /tr/elifba, /en/arabic-alphabet/letters/shin bei
  390 und 1440 px nachgeprüft: keine ernsten Befunde. Die übrigen 4 (Anmelden tr/en: `lang` ist `de`) sind gewollt: In der
  Vorführung führt jede Anmeldeseite auf den deutschen Testzugang (ADR 0052); im Betrieb mit Datenbank gilt das nicht.
- Rauchtest der Sprachprüfung (ADR 0042 Nr. 8) mit transformers.js 4.3.2: Varianten A und B bestanden (online und ohne Netz,
  Vorrat 11 Dateien, keine fremden Hosts, keine CSP-Verstöße, keine Konsolenfehler).
- `pnpm auth:schema` mit der neuen CLI erzeugt ein unverändertes `src/lib/db/schema/auth.ts`.

- Integrationssuite vollständig mit den Zielversionen (PGlite 0.6.1 im Speicher, also PostgreSQL 19, ohne
  `DATABASE_URL`): 100 Dateien bestanden, 2 übersprungen; 4041 Tests bestanden, 2 erwartet rot, 8 übersprungen; rc=0
  (≈ 18 min).

Nicht erneut gelaufen: die übrigen E2E-Specs (brauchen PostgreSQL 16 und Mailpit). **Nachgeholt am selben Tag**, mit einem
Fehler aus dem Upgrade (zweiter Faktor) und vier Namensfehlern für Bildschirmleser, alle behoben:
`_lauf/belege/anmeldung-tabelle-planer/BERICHT.md` Abschnitt 4. PGlite 0.6 ist zusätzlich mit allen 25
Migrationen und dem Vorführbau belegt.
