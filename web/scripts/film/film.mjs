// Kurzer Film aus der Gestaltung selbst (ohne Ton): Ein Stern wird eine Wand, die Wand wird die Website. Alles kommt aus dem
// Bestand der laufenden Website: Farben und Schriften, die sechs Himmel, der Gebetsraum, die Lichterschrift; dazu Bildschirme
// aus `aufnehmen.mjs`. Jedes Bild wird aus der Zeit gerechnet (`buehne.js`), nichts läuft in Echtzeit.
// Aufruf: node scripts/film/film.mjs <schirme-ordner> <ziel.mp4> [--hoch] [--sprache=de|tr|en] [--basis=http://localhost:3000]
//         … --bogen=1,4,8    nur Standbilder dieser Sekunden (JPEG neben dem Ziel)
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const frei = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const wahl = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith('--'))
    .map((a) => a.slice(2).split('='))
    .map(([k, v = true]) => [k, v]),
);
const [ordner, ziel] = frei;
const { basis = 'http://localhost:3000', sprache = 'de', bogen } = wahl;
const hoch = Boolean(wahl.hoch);
const MASS = hoch ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
const BILDRATE = 30;

const TEXTE = {
  de: {
    moschee: ['Fatih-Moschee', 'Fatih-Moschee Wetzlar'],
    stern: ['Ein Stern.'],
    schilder: [
      ['Eine Wand.'],
      ['Eine Website.'],
      ['Sie folgt dem Licht', 'der Gebetszeiten.'],
      ['Ein Gebetsraum', 'zum Umschauen.'],
      ['Koran, Elifbe,', 'Kurse, Termine.'],
      ['Deutsch, Türkisch,', 'Englisch.'],
    ],
  },
  tr: {
    moschee: ['Fatih Camii', 'Wetzlar Fatih Camii'],
    stern: ['Bir yıldız.'],
    schilder: [
      ['Bir duvar.'],
      ['Bir web sitesi.'],
      ['Namaz vakitlerinin', 'ışığını izler.'],
      ['İçinde gezilen', 'bir mescit.'],
      ['Kur’an, Elifbe,', 'kurslar, etkinlikler.'],
      ['Türkçe, Almanca,', 'İngilizce.'],
    ],
  },
  en: {
    moschee: ['Fatih Mosque', 'Fatih Mosque Wetzlar'],
    stern: ['One star.'],
    schilder: [
      ['One wall.'],
      ['One website.'],
      ['It follows the light', 'of the prayer times.'],
      ['A prayer hall', 'to explore.'],
      ['Quran, alphabet,', 'courses, events.'],
      ['German, Turkish,', 'English.'],
    ],
  },
};
const PFADE = {
  de: ['/webseite-fuer-moscheen', '/moschee-entdecken'],
  tr: ['/tr/webseite-fuer-moscheen', '/tr/moschee-entdecken'],
  en: ['/en/webseite-fuer-moscheen', '/en/moschee-entdecken'],
};

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
// Ohne Service Worker: Er holte `/__film` sonst vom Server, und die Fehlerseite stünde hinter dem Film
const seite = await browser.newPage({ viewport: MASS, reducedMotion: 'reduce', serviceWorkers: 'block' });
seite.on('pageerror', (e) => console.error('Seite:', String(e).slice(0, 200)));

/** Teile der Website holen: Stylesheets und fertige Zeichnungen */
await seite.addInitScript(() => {
  localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
  localStorage.setItem('igmg-nacht', 'aus');
});
const lade = async (pfad, fn) => {
  const antwort = await seite.goto(basis + pfad, { waitUntil: 'load' });
  if (!antwort.ok()) throw new Error(`${pfad}: ${antwort.status()}`);
  return seite.evaluate(fn);
};
const teile = await lade(PFADE[sprache][0], () => ({
  klassen: document.documentElement.className,
  stile: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.outerHTML).join(''),
  himmel: [...document.querySelectorAll('.sechs-himmel > li')].map((li) => li.outerHTML),
  licht: document.querySelector('#schau-licht').closest('section').outerHTML,
}));
const raum = await lade(PFADE[sprache][1], () => document.querySelector('.raum-buehne svg').outerHTML);

await seite.route('**/__film', (r) =>
  r.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<!doctype html><html lang="${sprache}" class="${teile.klassen}" data-licht="aksam"><head>${teile.stile}</head><body></body></html>`,
  }),
);
await seite.route('**/__film/*.jpg', (r) =>
  r.fulfill({ contentType: 'image/jpeg', body: readFileSync(join(ordner, r.request().url().split('/').pop())) }),
);
await seite.goto(`${basis}/__film`, { waitUntil: 'load' });
await seite.addScriptTag({ path: join(import.meta.dirname, 'buehne.js') });
// Titelschrift zuerst: Die Bühne misst ihre Schilder
await seite.evaluate(() => {
  const e = document.createElement('p');
  e.style.cssText = 'font:800 80px var(--font-display)';
  e.textContent = 'Schrift ğışçöü';
  document.body.append(e);
  return document.fonts
    .load(getComputedStyle(e).font, e.textContent)
    .catch(() => document.fonts.ready)
    .then(() => e.remove());
});
const dauer = await seite.evaluate((a) => window.baueFilm(a), { ...teile, raum, hoch, texte: TEXTE[sprache] });
await seite.evaluate(() => document.fonts.ready);
await seite.waitForLoadState('networkidle');

/** Zeit setzen und warten, bis genau dieses Bild gemalt ist */
const stelle = (t) =>
  seite.evaluate((t) => {
    window.zeige(t);
    return new Promise((weiter) => requestAnimationFrame(() => requestAnimationFrame(() => weiter())));
  }, t);

if (bogen) {
  for (const t of String(bogen).split(',')) {
    await stelle(Number(t));
    await seite.waitForTimeout(250);
    await stelle(Number(t));
    await seite.screenshot({ path: ziel.replace(/\.mp4$/, `-${t}.jpg`), quality: 90 });
  }
} else {
  const ffmpeg = spawn(
    'ffmpeg',
    // prettier-ignore
    ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(BILDRATE), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264',
      '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', ziel],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  for (let i = 0; i < dauer * BILDRATE; i++) {
    await stelle(i / BILDRATE);
    const bild = await seite.screenshot({ type: 'jpeg', quality: 95 });
    if (!ffmpeg.stdin.write(bild)) await new Promise((weiter) => ffmpeg.stdin.once('drain', weiter));
    if (i % 90 === 0) console.log(`${i / BILDRATE} s`);
  }
  ffmpeg.stdin.end();
  await new Promise((fertig) => ffmpeg.on('close', fertig));
}
await browser.close();
