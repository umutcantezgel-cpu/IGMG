// Bildschirme für den Film (`film.mjs`): echte Seiten im Quer- und Hochformat, ohne Hinweise und ohne Entwicklungsleiste.
// Aufruf: node scripts/film/aufnehmen.mjs <ordner> [http://localhost:3000] [id …]   (CHROMIUM=… für einen anderen Browser)
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [ordner, basis = 'http://localhost:3000', ...auswahl] = process.argv.slice(2);
mkdirSync(ordner, { recursive: true });

/** Je Bild: Adresse und Rollstelle (Bildpunkte oder Element am oberen Rand; nur im Querformat) */
const QUER = {
  start: ['/'],
  zeiten: ['/gebetszeiten'],
  koran: ['/quran/36'],
  elifbe: ['/elifbe'],
  lernapp: ['/lern-app/de', 470],
  muster: ['/muster', 1150],
  ramadan: ['/ramadankalender', 560],
  kalender: ['/kalender', 500],
  hadsch: ['/hadsch-umra', '.reise'],
  werkstatt: ['/fliesenwerkstatt'],
  astrolabium: ['/astrolabium', 500],
  jahr: ['/unser-jahr', 900],
  projekte: ['/projekte'],
  kontakt: ['/kontakt', 260],
  kurse: ['/bildung/korankurse', 480],
};
const HOCH = [
  'start',
  'zeiten',
  'koran',
  'elifbe',
  'lernapp',
  'ramadan',
  'kalender',
  'werkstatt',
  'kontakt',
  'kurse',
  'astrolabium',
  'jahr',
];

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [art, ansicht, liste] of [
  ['quer', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, Object.keys(QUER)],
  ['hoch', { viewport: { width: 390, height: 780 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, HOCH],
]) {
  const k = await browser.newContext({ ...ansicht, locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce' });
  await k.addInitScript(() => {
    localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    localStorage.setItem('igmg-nacht', 'aus');
  });
  for (const id of liste) {
    if (auswahl.length && !auswahl.includes(id)) continue;
    const [pfad, stelle] = QUER[id];
    const s = await k.newPage();
    await s.goto(basis + pfad, { waitUntil: 'load' });
    await s.addStyleTag({ content: 'nextjs-portal,[data-assistent]{display:none!important}html{scroll-behavior:auto!important}' });
    if (art === 'quer' && typeof stelle === 'number') await s.evaluate((y) => window.scrollTo(0, y), stelle);
    else if (art === 'quer' && stelle)
      await s
        .locator(stelle)
        .first()
        .evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY));
    await s.waitForTimeout(1300);
    await s.screenshot({ path: `${ordner}/${art}-${id}.jpg`, quality: 88 });
    await s.close();
  }
  await k.close();
}
await browser.close();
