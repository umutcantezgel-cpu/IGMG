// Das Tor der Startseite als Hintergrundbild (/gestaltung): Tag und Nacht, für Handy und Bildschirm.
// Braucht eine laufende Website. Aufruf: node scripts/gestaltung/torbilder.mjs [adresse] [zielordner]
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const [adresse = 'http://localhost:3000', ziel = 'public/gestaltung'] = process.argv.slice(2);
const FORMATE = [
  { name: 'handy', b: 430, h: 932, dichte: 3, mitte: 0.5, hoehe: 0.6, fuss: 0.93 },
  { name: 'bildschirm', b: 1920, h: 1080, dichte: 2, mitte: 0.74, hoehe: 0.86, fuss: 1 },
];

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const f of FORMATE)
  for (const nacht of [false, true]) {
    const seite = await browser.newPage({ viewport: { width: f.b, height: f.h }, deviceScaleFactor: f.dichte, reducedMotion: 'reduce' });
    await seite.addInitScript((n) => localStorage.setItem('igmg-nacht', n), nacht ? 'an' : 'aus');
    await seite.goto(`${adresse}/?licht=${nacht ? 'yatsi' : 'ogle'}`, { waitUntil: 'load' });
    await seite.waitForTimeout(1500);
    await seite.evaluate(({ b, h, mitte, hoehe, fuss }) => {
      const tor = document.querySelector('.portal');
      const raum = document.querySelector('#raum-mihrab')?.closest('svg');
      const himmel = document.querySelector('.buehne-himmel [style*="--reihen"]')?.closest('div.absolute, div[aria-hidden]');
      const blatt = document.createElement('div');
      blatt.className = 'buehne-himmel';
      blatt.style.cssText = `position:fixed;inset:0;z-index:9;overflow:clip;background:linear-gradient(var(--licht-1),var(--licht-2) 74%,var(--licht-3,var(--licht-2)));color:var(--licht-text)`;
      const e = (h * hoehe) / 760;
      if (himmel) blatt.append(himmel.cloneNode(true));
      const kiste = document.createElement('div');
      kiste.style.cssText = `position:absolute;left:${b * mitte - 240 * e}px;top:${h * fuss - 760 * e}px`;
      tor.style.cssText = `--e:${e}px;--auf:0.62;margin:0;transform:none;animation:none`;
      kiste.append(tor);
      const boden = document.createElement('div');
      boden.style.cssText = `position:absolute;inset:${h * fuss}px 0 0;background:var(--color-zypresse);border-top:2px solid var(--color-gold)`;
      blatt.append(boden, kiste);
      const lager = document.createElement('div');
      lager.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      lager.append(raum);
      document.body.replaceChildren(lager, blatt);
    }, f);
    await seite.waitForTimeout(600);
    const bild = await seite.screenshot({ type: 'png' });
    const datei = join(ziel, `tor-${f.name}-${nacht ? 'nacht' : 'tag'}.jpg`);
    const i = await sharp(bild).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(datei);
    // Vorschau für die Seite
    if (f.name === 'handy') await sharp(bild).resize({ width: 576 }).webp({ quality: 82 }).toFile(datei.replace('.jpg', '-klein.webp'));
    console.log(datei, `${i.width}×${i.height}`, `${Math.round(i.size / 1024)} kB`);
    await seite.close();
  }
await browser.close();
