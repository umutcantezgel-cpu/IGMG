// Bildschirme für den Film (`film.mjs`): echte Seiten im Quer- und Hochformat, ohne Hinweise und ohne Entwicklungsleiste.
// Aufruf: node scripts/film/aufnehmen.mjs <ordner> [http://localhost:3000] [--sprache=de|tr|en] [id …]
// (CHROMIUM=… für einen anderen Browser). Die Adressen der anderen Sprachen kommen aus den hreflang-Angaben der Seiten.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const angaben = process.argv.slice(2);
const sprache = angaben.find((a) => a.startsWith('--sprache='))?.slice(10) ?? 'de';
const [ordner, basis = 'http://localhost:3000', ...auswahl] = angaben.filter((a) => !a.startsWith('--'));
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

/** Lern-App: Oberflächen de, tr, ar */
const LERNAPP = { de: '/lern-app/de', tr: '/lern-app/tr', en: '/lern-app/de' };
async function adresse(pfad) {
  if (sprache === 'de') return pfad;
  if (pfad.startsWith('/lern-app')) return LERNAPP[sprache];
  const html = await (await fetch(basis + pfad)).text();
  const ziel = html.match(new RegExp(`<link rel="alternate" hrefLang="${sprache}" href="([^"]+)"`, 'i'))?.[1];
  if (!ziel) throw new Error(`Keine Fassung ${sprache} für ${pfad}`);
  return new URL(ziel).pathname;
}

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [art, ansicht, liste] of [
  ['quer', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, Object.keys(QUER)],
  ['hoch', { viewport: { width: 390, height: 780 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, HOCH],
]) {
  const k = await browser.newContext({
    ...ansicht,
    locale: { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' }[sprache],
    timezoneId: 'Europe/Berlin',
    reducedMotion: 'reduce',
  });
  // Immer Viertel nach drei: So stehen alle Sprachen und Seiten im selben Licht, gleich wann aufgenommen wird
  const uhr = new Date();
  uhr.setHours(15, 15, 0, 0);
  await k.clock.install({ time: uhr });
  await k.addInitScript(() => {
    localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    localStorage.setItem('igmg-nacht', 'aus');
  });
  for (const id of liste) {
    if (auswahl.length && !auswahl.includes(id)) continue;
    const [pfad, stelle] = QUER[id];
    const s = await k.newPage();
    await s.goto(basis + (await adresse(pfad)), { waitUntil: 'load' });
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
