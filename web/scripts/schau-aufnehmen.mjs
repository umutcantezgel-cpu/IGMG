// Schaufenster auf /webseite-fuer-moscheen: nimmt sechs Bildschirme mit Beispieldaten auf und legt sie unter `public/bilder/schau/` ab
// (`components/website/moschee-anfrage/Schaufenster.tsx`): quer in zwei Breiten und je einmal hochkant vom Telefon. Welche
// Motive eine Telefonfassung haben, steht danach in `telefonbilder.json` neben dem Baustein; ohne Eintrag zeigt auch das Telefon quer.
// Voraussetzung: laufender Vorführ-Bau mit Testzugang (ADR 0052), wie bei `rundgang-aufnehmen.mjs`. Danach neu bauen.
// Aufruf: node scripts/schau-aufnehmen.mjs [http://localhost:3000] [id …]   (CHROMIUM=… für einen anderen Browser)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, devices } from '@playwright/test';
import sharp from 'sharp';

const wurzel = join(import.meta.dirname, '..');
const [basis = 'http://localhost:3000', ...auswahl] = process.argv.slice(2);
const PASSWORT = readFileSync(join(wurzel, 'src/lib/vorfuehrung/konten.ts'), 'utf8').match(/VORFUEHRUNG_PASSWORT = '([^']+)'/)[1];
const ORDNER = join(wurzel, 'public/bilder/schau');
const TELEFONLISTE = join(wurzel, 'src/components/website/moschee-anfrage/telefonbilder.json');
mkdirSync(ORDNER, { recursive: true });

/** Je Bild: Konto und Adresse. Oben beginnt das Bild am Seitenkopf, ohne das Hinweisband der Vorführung */
const BILDER = {
  uebersicht: ['admin', '/verwaltung'],
  tabelle: ['admin', '/verwaltung/lernende/tabelle'],
  planer: ['admin', '/verwaltung/lehrplan/planer'],
  aushang: ['admin', '/verwaltung/aushang'],
  eltern: ['eltern', '/mein-bereich'],
  anzeige: [null, '/gebetszeiten/anzeige'],
};
/** Hinweisband der Vorführung über dem Seitenkopf: So viel ist das Fenster höher als das Bild */
const BAND = 60;
/** Ausschnitt und Ausgaben je Gerät; am Telefon 780 × 1400, wie `Schaufenster.tsx` es angibt */
const GERAETE = [
  {
    bild: { width: 1280, height: 800 },
    breiten: [1600, 800],
    name: (id, breite) => `${id}-${breite}.webp`,
    kontext: { deviceScaleFactor: 1.25 },
  },
  {
    telefon: true,
    bild: { width: 390, height: 700 },
    breiten: [780],
    name: (id) => `${id}-telefon.webp`,
    kontext: { deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent },
  },
];

const telefon = new Set(JSON.parse(readFileSync(TELEFONLISTE, 'utf8')));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
try {
  for (const [id, [konto, pfad]] of Object.entries(BILDER)) {
    if (auswahl.length && !auswahl.includes(id)) continue;
    for (const g of GERAETE) {
      const k = await browser.newContext({
        ...g.kontext,
        viewport: { ...g.bild, height: g.bild.height + (konto ? BAND : 0) },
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
      const kopf = konto ? await s.evaluate(() => Math.round(document.querySelector('header')?.getBoundingClientRect().top ?? 0)) : 0;
      // Am Telefon kann das Band zweizeilig sein: Das Fenster wächst mit, damit der Ausschnitt voll bleibt
      if (kopf > BAND) await s.setViewportSize({ width: g.bild.width, height: g.bild.height + kopf });
      const bild = await s.screenshot({ clip: { x: 0, y: kopf, ...g.bild } });
      for (const breite of g.breiten)
        await sharp(bild)
          .resize(breite)
          .webp({ quality: 78 })
          .toFile(join(ORDNER, g.name(id, breite)));
      if (g.telefon) telefon.add(id);
      console.log('ok', id, g.telefon ? 'Telefon' : 'Rechner', 'ab', kopf);
      await k.close();
    }
  }
  writeFileSync(TELEFONLISTE, `${JSON.stringify([...telefon].sort())}\n`);
} finally {
  await browser.close();
}
