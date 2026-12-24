# ADR 0001 – Versionen und Verträglichkeit der Bausteine

- Status: angenommen · Datum: 2026-10-11 · Phase P0.3 · Kern 1.0
- Grundlage: `npm view` (Registry, 2026-10-11), GitHub-Advisories (`gh api /advisories`), Next.js-Blog/Doku, Lichtungen (a) und (b). Rohberichte der Erkundung: npm-Versionen, Verträglichkeit/Sicherheit, Next-16-Doku (Workflow wf_ddb8a36f-a50).

## Ziel

Ein Satz aktueller, stabiler, untereinander verträglicher Pakete mit Lizenzen aus G-09, ohne offene hohe oder kritische Sicherheitsmeldungen, der jahrelang mit wenig Pflege läuft.

## Wege

1. **Jeweils neueste Major-Version** jedes Pakets (TypeScript 7, ESLint 10, drizzle v1-RC …).
2. **Vorgaben von create-next-app 16.4.0 als Anker**, sonst neueste _stabile_ Version, die mit den Peers verträglich ist.
3. **Konservativ eine Linie zurück** (Next 16.3, React 19.2, …) für mehr Reife.

## Bewertung

- Weg 1 scheitert an echten Peer-Konflikten: `typescript-eslint` 8.71 verlangt `typescript <6.1.0`; `eslint-plugin-jsx-a11y` 6.10.2 verlangt `eslint ^3–^9`; drizzle v1 ist nur RC/Beta.
- Weg 3 verfehlt K-13 („immer die neueste Next.js-Patchversion“) und hat bekannte Advisories (16.3.x < 16.3.8).
- **Weg 2 gewählt:** create-next-app 16.4.0 liefert selbst TypeScript 5.9.3 und ESLint 9.39.5 – genau die verträgliche Kombination. Lichtung (a) und (b) haben die Kombination gebaut und laufen lassen.

## Umkehrprobe

Falsch wäre die Wahl, wenn (a) das Sicherheitsupdate vom 14.10.2026 eine neue Minor-Linie (16.5) erzwingt – dann ziehen wir nach (Sofortpaket, K-13); (b) jsx-a11y eine ESLint-10-Version veröffentlicht – dann heben wir ESLint an; (c) Better Auth 1.7.x eine kritische Lücke bekommt – dann Patch-Update, das Schema bleibt.

## Festgelegte Versionen (genaue Pins im Lockfile)

| Bereich         | Paket                                                                                  | Version                           | Lizenz                 | Hinweis                                                                                              |
| --------------- | -------------------------------------------------------------------------------------- | --------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------- |
| Laufzeit        | Node.js                                                                                | 24 LTS (lokal 24.14.1)            | MIT                    | `engines` ≥ 24                                                                                       |
| Paketverwaltung | pnpm                                                                                   | 12.11.2 (corepack)                | MIT                    | `packageManager`                                                                                     |
| Kern            | next                                                                                   | 16.5.3 (neueste 16.x)             | MIT                    | Sicherheitsupdates sofort (L3-E14)                                                                   |
|                 | react, react-dom                                                                       | 19.3.1                            | MIT                    |                                                                                                      |
|                 | typescript                                                                             | 6.0.3 (exakt)                     | Apache-2.0             | nicht 7.x: typescript-eslint und eslint-config-next verlangen < 6.1, Tests nutzen die TS-API         |
|                 | @types/node                                                                            | 24.x                              | MIT                    | passend zu Node 24                                                                                   |
|                 | babel-plugin-react-compiler                                                            | 1.0.0                             | MIT                    | `reactCompiler: true`                                                                                |
| i18n            | next-intl                                                                              | 4.16.3                            | MIT                    | ≥ 4.9.1 wegen Open-Redirect bei `as-needed`                                                          |
| Daten           | drizzle-orm / drizzle-kit                                                              | 0.45.4 / 0.31.11                  | Apache-2.0 / MIT       | v1-RC nicht verwenden; ≥ 0.45.2 (CVE-2026-39356)                                                     |
|                 | pg (node-postgres)                                                                     | 8.23.x                            | MIT                    | Treiber im Betrieb (`drizzle-orm/node-postgres`); **nicht** `postgres` (Unlicense, nicht in G-09)    |
|                 | @electric-sql/pglite                                                                   | 0.6.1 (PostgreSQL 19)             | Apache-2.0             | Entwicklung, Tests, Bau-Datenbank und Vorführung (Alpha, eine Verbindung)                            |
| Auth            | better-auth                                                                            | 1.7.29                            | MIT                    | alle Advisories 2025–2026 < 1.7.7 behoben; Schema unverändert                                        |
|                 | @better-auth/passkey                                                                   | 1.7.29                            | MIT                    | eigenes Paket                                                                                        |
|                 | auth (CLI)                                                                             | 1.7.29                            | MIT                    | Nachfolger der veralteten `@better-auth/cli`, nur `pnpm auth:schema`                                 |
| Validierung     | zod                                                                                    | 4.6.x                             | MIT                    |                                                                                                      |
| UI              | tailwindcss / @tailwindcss/turbopack                                                   | 4.3.5                             | MIT                    | Turbopack-Loader wie create-next-app                                                                 |
|                 | shadcn (CLI), radix-ui                                                                 | 4.21.x / 1.8.x                    | MIT                    |                                                                                                      |
|                 | lucide-react                                                                           | 1.88.0                            | ISC                    | Bildkarten der Lern-App aus derselben Fassung                                                        |
|                 | class-variance-authority, clsx, tailwind-merge                                         | 0.7.1 / 2.1.1 / 3.7.x             | Apache-2.0 / MIT / MIT |                                                                                                      |
| Rich-Text       | @tiptap/core, react, pm, starter-kit, extension-link, extension-image, static-renderer | 3.35.2 (exakt gleich)             | MIT                    | nur MIT-Teile, keine Pro-Erweiterungen; ≥ 3.30.5                                                     |
| Fachlich        | adhan                                                                                  | 4.4.6                             | MIT                    |                                                                                                      |
|                 | rrule                                                                                  | 2.8.1                             | BSD-3-Clause           | alt, aber stabil                                                                                     |
|                 | ical-generator                                                                         | 11.1.x                            | MIT                    |                                                                                                      |
|                 | date-fns + @date-fns/tz                                                                | 4.4.x / 1.5.x                     | MIT                    |                                                                                                      |
|                 | papaparse                                                                              | 5.7.x                             | MIT                    | CSV-Import Gebetszeiten                                                                              |
| Mail            | nodemailer                                                                             | 10.6.4 (≥ 10.1.4)                 | **MIT-0**              | siehe Lizenz-Ausnahmen                                                                               |
|                 | react-email                                                                            | 6.11.x                            | MIT                    | `@react-email/components` ist deprecated                                                             |
|                 | @react-email/render                                                                    | 2.3.x                             | MIT                    | `await render()`                                                                                     |
| Spam-Schutz     | altcha (Widget) / altcha-lib                                                           | 3.8.x / 2.10.0                    | MIT                    | kein Obfuscation-Modus; Replay-Schutz selbst                                                         |
| Tests           | vitest + @vitest/coverage-v8                                                           | 5.1.2                             | MIT                    | braucht `vite` (8.4.x, ≥ 8.3.7) als Dev-Abhängigkeit                                                 |
|                 | @playwright/test                                                                       | 1.65.2                            | Apache-2.0             | lokal mit vorinstalliertem Chromium über Verweisordner bzw. `executablePath` (tests/e2e/LIESMICH.md) |
|                 | @axe-core/playwright                                                                   | 4.14.1                            | MPL-2.0                | `label-content-name-mismatch` jetzt unter wcag21a                                                    |
|                 | otpauth                                                                                | 9.6.x                             | MIT                    | nur Tests (TOTP aus Testgeheimnis)                                                                   |
| Qualität        | eslint / eslint-config-next                                                            | 10.16.x / 16.5.3                  | MIT                    | Peer-Freigabe für jsx-a11y/react/import in pnpm-workspace.yaml                                       |
|                 | eslint-plugin-jsx-a11y                                                                 | 6.10.2                            | MIT                    |                                                                                                      |
|                 | prettier / prettier-plugin-tailwindcss                                                 | 3.10.2 / 0.8.x                    | MIT                    |                                                                                                      |
|                 | lint-staged / simple-git-hooks                                                         | 17.7.x / 2.14.0                   | MIT                    | Hooks im Repo-Wurzel-.git                                                                            |
|                 | server-only                                                                            | 0.0.1                             | MIT                    |                                                                                                      |
| Messung         | lighthouse                                                                             | 13.7.x                            | Apache-2.0             | `pnpm messen`; `@lhci/cli` entfernt (unbenutzt)                                                      |
|                 | @next/bundle-analyzer                                                                  | 16.5.3                            | MIT                    |                                                                                                      |
| Werkzeug        | next-devtools-mcp                                                                      | 0.4.0 (über `npx` in `.mcp.json`) | MIT                    | keine Projektabhängigkeit                                                                            |

## Lizenz-Ausnahmen (mit Begründung, stehen in LIZENZEN.md und MENSCHEN.md M-060)

- **nodemailer – MIT-0:** MIT ohne Hinweispflicht, also freier als MIT; vom Auftrag ausdrücklich als bevorzugter Baustein genannt. Gewertet als MIT-gleichwertig.
- _*sharp → @img/sharp-libvips-* – LGPL-3.0-or-later:_* optionale Abhängigkeit von `next` für die Bildoptimierung (K-10 verlangt next/image). sharp selbst ist Apache-2.0; libvips wird als getrenntes, dynamisch geladenes Binärpaket unverändert genutzt. Gewertet als zulässig mit Hinweis; Alternative wäre `images.unoptimized` mit Vorab-Skalierung beim Upload.
- **Schriften (Atkinson Hyperlegible Next, Source Serif 4, Amiri) – SIL OFL 1.1:** keine npm-Pakete, sondern über next/font zur Buildzeit selbst gehostete Schriftdateien; OFL ist die übliche offene Schriftlizenz (ADR 0014).

## Folgen zweiter Ordnung

- Das Sicherheitsupdate vom 14.10.2026 (zwei kritische, eine hohe Lücke in Upstream-Abhängigkeiten) wird als Sofortpaket eingespielt; bis dahin gilt 16.4.0 als neueste Linie ohne bekannte offene Advisories.
- Mit TypeScript 5.9 statt 7 verzichten wir vorerst auf den schnelleren Go-Compiler; Wechsel, sobald typescript-eslint TS 7 unterstützt (Pflegehinweis in BETRIEB.md).
- `pg` statt `postgres` hält G-09 ein; Better Auth und Drizzle unterstützen beide.
- Drizzle v1 ist absehbar; Migration erst nach stabilem Release (Pflegehinweis).
- PGlite ist nur Entwicklungs-/Testdatenbank; Produktion und docker-compose nutzen PostgreSQL.

## Fortschreibung 23.10.2026 – Sicherheitsupdate Next.js 16.4.2

- `next`, `eslint-config-next` und `@next/bundle-analyzer` stehen auf **16.4.2** (veröffentlicht 15.10.2026). 16.4.0 ist von
  GHSA-2464-fhr4-w9xw (kritisch, Remote-Code-Ausführung in der Image Optimization API mit SVG), GHSA-673q-mjm6-r5xr (kritisch,
  Remote-Code-Ausführung in `use cache`-Funktionen mit Typed Arrays) und GHSA-p3m5-59mp-jv5r (hoch, Denial of Service bei Server
  Actions) betroffen; behoben ab 16.4.1. Das ist das oben angekündigte Sofortpaket.
- Die Mindestreife von 14 Tagen (L0-E10) gilt für Sicherheits-Fixes nicht (ENTSCHEIDUNGEN L3-E14).
- Der Patch gegen doppelte Kopfzeilen beim Cache-MISS (`patches/next@16.4.2.patch`, BETRIEB.md) ließ sich unverändert anwenden;
  der Fehler besteht in 16.4.2 fort.

## Fortschreibung 21.12.2026 – Stack-Upgrade und Sicherheitsupdate Next.js 16.5.3

- **Sicherheit:** `pnpm audit` meldete 63 Befunde (4 kritisch, 25 hoch). Nach dem Upgrade: keine. `next` 16.5.3 behebt die
  Meldungen bis 16.4.4 und die vom 15.12.2026 (bis 16.5.1, behoben ab 16.5.2); als Sicherheitsupdate vor Ablauf der Mindestreife
  (L3-E14), mit `eslint-config-next` und `@next/bundle-analyzer` derselben Ausgabe. Übrige Befunde kamen aus der veralteten
  `@better-auth/cli` (ersetzt durch `auth`), `@lhci/cli` (entfernt, unbenutzt), nodemailer < 10.1.4, zod < 4.6.6, vite < 8.3.7
  und transitiven Paketen (undici, ws, qs, body-parser, cross-spawn, minimatch, semver; per `pnpm update` innerhalb der Bereiche).
  Zwei Overrides in `pnpm-workspace.yaml`: `drizzle-kit>@esbuild-kit/esm-loader` entfällt (von drizzle-kit nicht mehr geladen),
  `@vercel/cli-config>zod` auf ^4.6.7.
- **Mindestreife als Richtlinie:** `minimumReleaseAge: 20160` (14 Tage, L0-E10) in `pnpm-workspace.yaml`, auch für indirekte
  Abhängigkeiten; Ausnahmen nur für Sicherheitsupdates (`minimumReleaseAgeExclude`: next, @next/*, eslint-config-next), nach
  14 Tagen wieder streichen. Deshalb überall die neueste _reife_ Fassung, nicht die allerneueste.
- **Bewusst zurückgestellt:** TypeScript 7 (typescript-eslint bricht ab, Peer < 6.1.0, die TS-API fehlt; gewählt 6.0.3);
  `ts-fsrs` 6 (verschiebt die Fälligkeit nach „schwer“ in Lernschritten um 30 s und entfernt `elapsed_days`; kein Sicherheits- oder
  Fachnutzen, Weg mit Rundungs-Shim liegt im Lauf-Bericht); `fast-check` 5, `@vercel/blob` 3, `@vercel/functions` 4 (noch keine
  14 Tage alt); `@types/node` bleibt 24.x (Laufzeit Node 24).
- **Next.js 16.5:** Patch P4 entfällt (upstream behoben, vercel/next.js#100960). `durableUseCacheEntries: false` (sonst übernimmt
  ein neues Deployment Einträge von `'use cache: remote'` des vorigen, obwohl sich Inhalte beim Bau ändern).
  `turbopackChunking.maxMergeChunkSize` 30000 → 12000, weil Turbopack seit 16.5 minifizierte Bytes misst.
- **better-auth 1.7.29** gibt einer ersetzten Sitzung den Beginn der alten (`createdAt`; 1.7.7: neuer Zeitpunkt). Unser
  Aufräumen nach der Einrichtung des zweiten Faktors („älter als jetzt“) beendete damit auch die neue Sitzung; die Person
  stand wieder vor der Anmeldung. Seit dem 21.12.2026 enden alle Sitzungen außer der neuen, erkannt am gesetzten Cookie
  (`src/lib/auth/sitzungen.ts`), mit Integrationstest gegen echtes Better Auth
  (`tests/integration/zwei-faktor-einrichten.test.ts`). Die Testadresse war
  nicht betroffen (Testzugang ohne Better Auth, ADR 0052).
- **PGlite 0.6** (PostgreSQL 19) öffnet Datenverzeichnisse von 0.5.x nicht: lokal `.pglite`, `.pglite-bau` und `.vorfuehrung`
  löschen und neu anlegen. Vercel und Docker legen die Bau-Datenbank bei jedem Bau neu an.
- **Lucide 1.88:** `bike` ist nur noch ein Verweis auf `person-cycling` (gleiches Motiv, neu gezeichnet); die Bildkarten der
  Lern-App sind mit `scripts/lernapp/symbole.mjs` neu erzeugt.

## Fortschreibung 24.12.2026 – domutils 4.1.2

Sechs Meldungen zu domutils bis 4.0.2 (zwei hoch: GHSA-42h4-gpjh-8xhf, GHSA-67qx-9g9r-35qr), hier nur über
`@react-email/render` → html-to-text → htmlparser2, also beim Textteil der eigenen Mails, nie mit fremden Eingaben. Behoben mit
der Übersteuerung `htmlparser2>domutils` in `pnpm-workspace.yaml` (älter als 14 Tage, keine Ausnahme nötig); sie entfällt, sobald
html-to-text htmlparser2 12 mitbringt. `pnpm audit` danach ohne Befunde.
