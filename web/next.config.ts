import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import {
  KONTO_SEGMENTE,
  PFAD_BERECHTIGUNGEN,
  cspOeffentlich,
  grundHeader,
  lernAppHeaderRegeln,
  noindexHeader,
  permissionsPolicy,
} from './src/lib/sicherheit/header';

/**
 * Pfade ohne öffentliche CSP: Verwaltung und Konto-Seiten (Nonce-CSP im Proxy), mit/ohne Sprachpräfix, und die Lern-App
 * nur ohne Sprachpräfix (eigene CSP aus `lernAppHeaderRegeln`, ADR 0042 Nr. 9). `/(de|tr|en)/lern-app/…` leitet der Proxy
 * weiter; erreicht ihn ein solcher Pfad nicht (Punkt im Pfad), gilt die öffentliche CSP – nie gar keine (S-L1 N-2).
 */
const CSP_AUSNAHMEN = [...['verwaltung', ...KONTO_SEGMENTE].map((s) => `(?:(?:de|tr|en)/)?${s}(?:/|$)`), 'lern-app(?:/|$)'].join('|');

/**
 * Beispielmodus auf Vercel (Bau ohne DATABASE_URL, ADR 0019): Die Inhalte stammen aus der PGlite-Bau-Datenbank und
 * können sich nicht ändern. Jede Erneuerung im Hintergrund scheitert dort („DATABASE_URL fehlt“ im Laufzeitprotokoll),
 * und nach `expire` (bei `hours` ein Tag) müsste eine Anfrage synchron neu erzeugen – mit Fehlerseite. Deshalb
 * gelten in diesem Modus alle Cache-Profile, auch die eingebauten Namen, als dauerhaft (ein Jahr). Mit Datenbank
 * (und unter Docker, das BAU_PGLITE ohne VERCEL nutzt) bleiben die Vorgaben von Next unverändert.
 */
const JAHR = 60 * 60 * 24 * 365;
const beispielmodus = process.env.VERCEL === '1' && process.env.BAU_PGLITE === '1';
const DAUERHAFT = { stale: 300, revalidate: JAHR, expire: 2 * JAHR };
/**
 * Vorführung mit Testzugang (ADR 0052): Kennzeichen aus `scripts/vercel-bau.mjs` (Bau ohne DATABASE_URL). Es wird fest
 * in den Bau geschrieben (`env`), damit Laufzeit, Proxy und Vorrendern dasselbe sehen – auf Vercel lässt sich zur Laufzeit
 * nichts setzen, ohne dass ein Mensch es einträgt. Der Schnappschuss der Datenbank (`.vorfuehrung/`) geht in jede Funktion.
 */
const vorfuehrung = process.env.VORFUEHRUNG === '1';
/**
 * Mit der eingebauten Datenbank der Vorführung gelingt die Erneuerung (ADR 0052 Nr. 10): Was vom Datum lebt (`hours`), ist
 * höchstens eine Stunde alt, alles andere eine Woche – so lange kann etwas aus dem Testzugang öffentlich stehen bleiben. Kein
 * Ablauf: Scheitert eine Erneuerung, bleibt die alte Seite stehen statt einer Fehlerseite.
 */
const WOECHENTLICH = { ...DAUERHAFT, revalidate: 60 * 60 * 24 * 7 };
const STUENDLICH = { ...DAUERHAFT, revalidate: 60 * 60 };
const PROFILE = ['default', 'seconds', 'minutes', 'hours', 'days', 'weeks', 'max'] as const;

/**
 * Next.js-Konfiguration (K-01, K-13, K-14, K-17, K-19).
 * Telemetrie ist zusätzlich über NEXT_TELEMETRY_DISABLED=1 in .env und Skripten aus.
 */
const nextConfig: NextConfig = {
  output: 'standalone',
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  env: { VORFUEHRUNG: vorfuehrung ? '1' : '' },
  ...(beispielmodus
    ? {
        cacheLife: Object.fromEntries(
          PROFILE.map((name) => [name, !vorfuehrung ? DAUERHAFT : name === 'hours' ? STUENDLICH : WOECHENTLICH]),
        ),
      }
    : {}),
  // Beispielmodus: Für „HTML-begrenzte“ Bots (WhatsApp, Slackbot, facebookexternalhit, Twitterbot, Bingbot …) umgeht
  // Next die vorgerenderte Hülle und rendert jede Anfrage neu – ohne Datenbank „DATABASE_URL fehlt“ und 500 für Linkvorschauen.
  // Die Hülle trägt Titel, Beschreibung und og:* schon im <head>; deshalb hier kein Bot als HTML-begrenzt (reines Literal ohne ^/$,
  // Next macht daraus „.*(?:…).*“ für den Vercel-Header-Matcher). Mit Datenbank: Vorgabe.
  ...(beispielmodus ? { htmlLimitedBots: /igmg-beispielmodus-ohne-html-begrenzte-bots/ } : {}),
  // PGlite (Bau-Datenbank, ADR 0017) nicht bündeln: Gebündelt sucht es pglite.data unter dem Turbopack-Platzhalter
  // /ROOT/node_modules/… statt im echten node_modules, und der Bau mit BAU_PGLITE=1 bricht beim Vorrendern ab.
  serverExternalPackages: ['@electric-sql/pglite'],
  // OG-Bilder (lib/seo/og-bild.tsx) lesen Monogramm und WOFF-Schriften zur Laufzeit von der Platte: in den Funktionsbau
  // (standalone, Vercel) mitnehmen, auch für erst zur Laufzeit erzeugte Bilder (K-05). Ohne Schriften nimmt next/og
  // seine eingebaute Schrift, ohne Monogramm schlüge das Bild fehl.
  // Suche ohne Datenbank (Beispielmodus): den beim Bau erzeugten Titel-Index (scripts/suchindex.ts) zur Laufzeit lesen.
  outputFileTracingIncludes: {
    ...Object.fromEntries(
      ['/**/opengraph-image*', '/**/opengraph-image*/**', '/api/verwaltung/aushang'].map((route) => [
        route,
        [
          'public/symbole/symbol-512.png',
          'public/bilder/raum/mihrab.jpg',
          'src/fonts/igmg-wetzlar-kufi-latin-800.woff',
          'node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin{,-ext}-{400,700}-normal.woff',
        ],
      ]),
    ),
    '/**/suche': ['.suchindex.json'],
    ...(vorfuehrung ? { '/**': ['.vorfuehrung/**/*'] } : {}),
    // Lern-App ohne Blob-Speicher (Beispielmodus, E2E): synthetische Testbündel aus dem Dateisystem (ADR 0039 Nr. 11); die
    // Route liefert sie nur, wenn der Testkurs importiert ist (Fortschreibung Stufe C Nr. 4)
    '/lern-app/audio/**': ['drizzle/seeds/lernapp-testaudio/**/*.lpa'],
    // Verwaltung der Lern-App (L3-06): Religionswächter für Eingaben (S-L1 M-3) und Quellenregister (QUELLE.md der Datensätze)
    '/**/verwaltung/lernapp/**': ['daten/tanzil/quran-uthmani.xml', 'daten/hadith/ara-bukhari.json', 'daten/*/QUELLE.md'],
    // IGMG-Abgleich (ADR 0048): Jahresdateien der IGMG mit QUELLE.md für Cron, Verwaltung und Startklar (nur mit Erlaubnis im Repo)
    '/api/wartung/gebetszeiten-abgleich': ['daten/igmg-gebetskalender/**'],
    '/**/verwaltung/gebetszeiten': ['daten/igmg-gebetskalender/**'],
    '/**/verwaltung/startklar': ['daten/igmg-gebetskalender/**'],
  },
  experimental: {
    agentFeedback: false,
    // Medien bis 10 MB (ADR 0007) plus Formular-Overhead. Standard wäre 1 MB für Actions und 10 MB gepufferter Body im
    // Proxy – größere Bilder kämen gekürzt an (Tor B/C SP-C2 B9). Öffentliche Formulare begrenzt der Reverse-Proxy
    // enger (BETRIEB.md 5b).
    serverActions: { bodySizeLimit: '11mb' },
    proxyClientMaxBodySize: '11mb',
    // Produktions-Builds ohne persistenten Turbopack-Zwischenspeicher (L-E09): Ein Build übernahm das alte
    // globals.css aus dem Zwischenspeicher, während die Klassen frisch eingelesen wurden (Tokens und Keyframes fehlten).
    // Vercel stellt `.next/cache` zwischen Deployments wieder her; deterministische Builds gehen vor Bauzeit.
    turbopackFileSystemCacheForBuild: false,
    // Nur auf Wunsch (`DEV_SPEICHER=knapp`): `next dev` gibt nach jedem Sichern den Speicher frei, statt über 9 GB zu wachsen
    ...(process.env.DEV_SPEICHER === 'knapp' ? { turbopackMemoryEviction: 'full' as const } : {}),
    // Z-08 (N1): Gemeinsame Chunks (Leiste, Seitenwechsel), die auch not-found lädt, nicht in die Chunks jeder Seite
    // mischen – sonst lädt jede Seite sie doppelt. Seit Next 16.5 misst Turbopack minifizierte Bytes
    // (`turbopackMinifyBeforeChunking`, Vorgabe 80000; bis 16.4 200000 unminifiziert, Faktor 2,5 laut Next-Doku):
    // 12000 entspricht den bisherigen 30000.
    turbopackChunking: { maxMergeChunkSize: 12000 },
    // Next 16.5 verwendet Einträge von `'use cache: remote'` über Deployments weiter, solange Code, Next-Version und
    // gelesene Umgebungsvariablen gleich sind (Schlüssel ohne Build-ID). Hier ändern sich Inhalte beim Bau ohne
    // Codeänderung (Inhalts- und Lern-App-Import, PGlite-Schnappschuss im Beispielmodus): Jeder Bau beginnt wie bis
    // 16.4 mit eigenen Einträgen.
    durableUseCacheEntries: false,
  },
  images: {
    // Medien kommen ausschließlich aus der eigenen Herkunft (ADR 0007).
    localPatterns: [
      { pathname: '/medien/**', search: '' },
      { pathname: '/bilder/**', search: '' },
    ],
    remotePatterns: [],
    formats: ['image/avif', 'image/webp'],
    // Vercel (Services-Modus, BETRIEB.md 9) bindet /_next/image nicht an – die Anfrage landet in der App und endet
    // mit 404, Logos und Bilder fehlen. Dort direkt ausliefern; Medien sind beim Hochladen bereits verkleinert (ADR 0007).
    unoptimized: process.env.VERCEL === '1',
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // „Bildung“ ist ein Menü ohne eigene Seite: Wer die Adresse kürzt oder eintippt, landet auf der Übersicht zum Lernen
  async redirects() {
    return [
      { source: '/bildung', destination: '/lernen', permanent: false },
      { source: '/tr/egitim', destination: '/tr/ogren', permanent: false },
      { source: '/en/education', destination: '/en/learn', permanent: false },
    ];
  },
  async headers() {
    const noindex = noindexHeader();
    return [
      { source: '/:pfad*', headers: grundHeader() },
      // Berechtigungen je Pfad (Standort nur Gebetszeiten, Mikrofon/Kamera nur Verwaltung)
      ...PFAD_BERECHTIGUNGEN.map(({ source, erlaubt }) => ({
        source,
        headers: [{ key: 'Permissions-Policy', value: permissionsPolicy(erlaubt) }],
      })),
      ...(noindex.length ? [{ source: '/:pfad*', headers: noindex }] : []),
      // Logos und Symbole (ADR 0023): Dateinamen ohne Versionsanteil → kein „immutable“, aber ein Tag Cache und eine
      // Woche „stale-while-revalidate“; ein neues Logo bekommt einen neuen Dateinamen (BETRIEB.md)
      {
        source: '/:ordner(bilder|symbole)/:pfad*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        // Öffentliche Seiten: statische CSP. Verwaltung und Konto-Seiten bekommen ihre Nonce-CSP im Proxy.
        source: `/:pfad((?!${CSP_AUSNAHMEN}).*)`,
        headers: [{ key: 'Content-Security-Policy', value: cspOeffentlich() }],
      },
      // Lern-App: COOP/COEP, eigene CSP, Modelle und Service Worker (nach der öffentlichen Regel)
      ...lernAppHeaderRegeln(),
    ];
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
