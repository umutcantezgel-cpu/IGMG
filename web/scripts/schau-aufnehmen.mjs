// Schaufenster auf /webseite-fuer-moscheen: nimmt sechs Bildschirme mit Beispieldaten auf und legt sie in zwei Breiten unter
// `public/bilder/schau/` ab (`components/website/moschee-anfrage/Schaufenster.tsx`).
// Voraussetzung: laufender Vorführ-Bau mit Testzugang (ADR 0052), wie bei `rundgang-aufnehmen.mjs`.
// Aufruf: node scripts/schau-aufnehmen.mjs [http://localhost:3000] [id …]   (CHROMIUM=… für einen anderen Browser)
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const wurzel = join(import.meta.dirname, '..');
const [basis = 'http://localhost:3000', ...auswahl] = process.argv.slice(2);
const PASSWORT = readFileSync(join(wurzel, 'src/lib/vorfuehrung/konten.ts'), 'utf8').match(/VORFUEHRUNG_PASSWORT = '([^']+)'/)[1];
const ORDNER = join(wurzel, 'public/bilder/schau');
mkdirSync(ORDNER, { recursive: true });

/** Je Bild: Konto, Adresse, Element am oberen Rand (sonst Seitenanfang ohne Hinweisband der Vorführung) */
const BILDER = {
  uebersicht: ['admin', '/verwaltung'],
  tabelle: ['admin', '/verwaltung/lernende/tabelle'],
  planer: ['admin', '/verwaltung/lehrplan/planer'],
  aushang: ['admin', '/verwaltung/aushang'],
  eltern: ['eltern', '/mein-bereich'],
  anzeige: [null, '/gebetszeiten/anzeige'],
};
const GROESSE = { width: 1280, height: 800 };

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [id, [konto, pfad]] of Object.entries(BILDER)) {
  if (auswahl.length && !auswahl.includes(id)) continue;
  const k = await browser.newContext({
    viewport: { ...GROESSE, height: konto ? GROESSE.height + 60 : GROESSE.height },
    deviceScaleFactor: 1.25,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    reducedMotion: 'reduce',
  });
  const s = await k.newPage();
  await s.addInitScript(() => {
    localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    localStorage.setItem('igmg-nacht', 'aus');
  });
  if (konto) {
    await s.goto(`${basis}/verwaltung/anmelden`);
    await s.locator('input[name=benutzername]').fill(konto);
    await s.locator('input[name=passwort]').fill(PASSWORT);
    await s.locator('form:has(input[name=benutzername]) button[type=submit]').first().click();
    await s.waitForURL((u) => !u.pathname.endsWith('/anmelden'), { timeout: 60_000 });
  }
  await s.goto(basis + pfad, { waitUntil: 'load' });
  await s.waitForTimeout(1500);
  const oben = konto ? await s.evaluate(() => Math.round(document.querySelector('header')?.getBoundingClientRect().top ?? 0)) : 0;
  const bild = await s.screenshot({ clip: { x: 0, y: oben, ...GROESSE } });
  for (const breite of [1600, 800])
    await sharp(bild)
      .resize(breite)
      .webp({ quality: 78 })
      .toFile(join(ORDNER, `${id}-${breite}.webp`));
  console.log('ok', id, 'ab', oben);
  await k.close();
}
await browser.close();
