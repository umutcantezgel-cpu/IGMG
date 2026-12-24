// Bilder des Handbuchs aufnehmen (Welle 29): geht je Kennung der Bilderlisten (`scripts/handbuch/bilder/<band>.mjs`) zur Seite, führt den Schritt aus
// und nimmt den Ausschnitt auf. Die Ziffern liegen nicht im Bild: Ihre Lage steht in Prozent in `aufnahmen.generated.json`, die Seite setzt sie darüber.
// Voraussetzung: laufender Vorführ-Bau mit Testzugang (ADR 0052). Es werden nur Beispielkonten aufgenommen.
// Aufruf: node scripts/handbuch/aufnehmen.mjs [http://localhost:3000] [--probe=ordner] [kennung|band …]   (ohne Kennung: alle)
//   --probe legt die Bilder mit eingezeichneten Ziffern in einen Ordner und fasst weder public/ noch die Liste an.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { ladeBilder } from './bauen.mjs';

const wurzel = join(import.meta.dirname, '../..');
const LISTE = join(wurzel, 'src/lib/handbuch/aufnahmen.generated.json');
const BILDER = join(wurzel, 'public/handbuch');
const HOECHSTENS_KB = 90;
const argumente = process.argv.slice(2);
const probe = argumente.find((a) => a.startsWith('--probe='))?.slice(8);
const [basis = 'http://localhost:3000', ...auswahl] = argumente.filter((a) => !a.startsWith('--'));
const PASSWORT = readFileSync(join(wurzel, 'src/lib/vorfuehrung/konten.ts'), 'utf8').match(/VORFUEHRUNG_PASSWORT = '([^']+)'/)[1];

// Datums- und Zeitfelder zeichnet der Browser in seiner eigenen Sprache, nicht in der des Kontexts
const browser = await chromium.launch({
  ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
  args: ['--lang=de-DE'],
  env: { ...process.env, LANGUAGE: 'de_DE', LANG: 'de_DE.UTF-8' },
});
const anmeldungen = new Map([[null, undefined]]);
async function anmeldung(konto) {
  if (!anmeldungen.has(konto)) {
    const k = await browser.newContext({ locale: 'de-DE' });
    const s = await k.newPage();
    await s.goto(`${basis}/verwaltung/anmelden`);
    await s.locator('input[name=benutzername]').fill(konto);
    await s.locator('input[name=passwort]').fill(PASSWORT);
    await s.locator('form:has(input[name=benutzername]) button[type=submit]').first().click();
    await s.waitForURL((u) => !u.pathname.endsWith('/anmelden'), { timeout: 60_000 });
    anmeldungen.set(konto, await k.storageState());
    await k.close();
  }
  return anmeldungen.get(konto);
}

const ruhe = (s) =>
  s.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) => a.playState !== 'running' || !(a.timeline instanceof DocumentTimeline) || a.effect?.getTiming().iterations === Infinity,
      ),
  );

async function nimmAuf(kennung, bild) {
  const breit = bild.breite !== 390;
  const k = await browser.newContext({
    viewport: { width: bild.breite ?? 1280, height: bild.hoehe ?? (breit ? 900 : 844) },
    deviceScaleFactor: 2,
    isMobile: !breit,
    hasTouch: !breit,
    storageState: await anmeldung(bild.konto ?? null),
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    reducedMotion: 'reduce',
  });
  try {
    const s = await k.newPage();
    s.setDefaultTimeout(15_000);
    await s.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
    await s.goto(basis + bild.pfad, { waitUntil: 'load' });
    await s.waitForTimeout(800);
    await bild.schritt?.(s);
    // Was nicht ins Bild gehört: die Marke des Entwicklungsservers und das Band „So geht das“ (aus ihm schlägt man das Bild ja auf)
    await s.addStyleTag({ content: 'nextjs-portal{display:none!important}.hb-aufhaenger{visibility:hidden}' });
    const ziel = s.locator(bild.ausschnitt ?? 'main').first();
    await ziel.scrollIntoViewIfNeeded();
    await s.waitForTimeout(400);
    await ruhe(s);
    const kasten = await ziel.boundingBox();
    if (!kasten) throw new Error(`Ausschnitt „${bild.ausschnitt ?? 'main'}“ ist nicht zu sehen`);
    const rand = bild.rand ?? 12;
    const fenster = await s.evaluate(() => ({
      w: document.documentElement.clientWidth,
      h: document.documentElement.scrollHeight,
      y: scrollY,
    }));
    const x = Math.max(0, kasten.x - rand);
    const y = Math.max(0, kasten.y + fenster.y - rand);
    const clip = {
      x,
      y,
      width: Math.min(fenster.w, kasten.x + kasten.width + rand) - x,
      height: Math.min(fenster.h - y, kasten.height + 2 * rand, bild.hoechstens ?? (breit ? 860 : 780)),
    };
    const marken = [];
    for (const [i, auswahlMarke] of (bild.marken ?? []).entries()) {
      const m = await s.locator(auswahlMarke).filter({ visible: true }).first().boundingBox();
      if (!m) throw new Error(`Marke ${i + 1} „${auswahlMarke}“ ist nicht zu sehen`);
      const mx = m.x - clip.x;
      const my = m.y + fenster.y - clip.y + m.height / 2;
      if (mx < -4 || my < 0 || my > clip.height) throw new Error(`Marke ${i + 1} „${auswahlMarke}“ liegt außerhalb des Ausschnitts`);
      marken.push([Math.round((Math.max(0, mx) / clip.width) * 1000) / 10, Math.round((my / clip.height) * 1000) / 10]);
    }
    const roh = await s.screenshot({ clip, fullPage: true });
    const hoechsteBreite = breit ? 1600 : 780;
    let datei;
    for (const quality of [82, 74, 64, 54, 44]) {
      datei = await sharp(roh)
        .resize({ width: hoechsteBreite, withoutEnlargement: true })
        .webp({ quality, smartSubsample: true })
        .toBuffer({ resolveWithObject: true });
      if (datei.data.length <= HOECHSTENS_KB * 1024) break;
    }
    if (datei.data.length > HOECHSTENS_KB * 1024)
      throw new Error(`${Math.round(datei.data.length / 1024)} kB, höchstens ${HOECHSTENS_KB}: Ausschnitt verkleinern`);
    return {
      bild: datei.data,
      eintrag: {
        breite: datei.info.width,
        hoehe: datei.info.height,
        ...(breit ? {} : { telefon: true }),
        marken,
        pfad: bild.pfad,
        ziele: bild.marken ?? [],
      },
    };
  } finally {
    await k.close();
  }
}

const bilder = await ladeBilder();
const gewaehlt = [...bilder].filter(([k, b]) => !auswahl.length || auswahl.includes(k) || auswahl.includes(b.band));
const fremd = auswahl.filter((a) => !bilder.has(a) && ![...bilder.values()].some((b) => b.band === a));
if (fremd.length) console.error(`Kennt keine Bilderliste: ${fremd.join(', ')}`);
const liste = existsSync(LISTE) ? JSON.parse(readFileSync(LISTE, 'utf8')) : {};
const fehler = [...fremd];
mkdirSync(probe ?? BILDER, { recursive: true });
for (const [kennung, bild] of gewaehlt) {
  try {
    const { bild: daten, eintrag } = await nimmAuf(kennung, bild);
    if (probe) {
      const r = 26;
      const punkte = eintrag.marken.map(([x, y], i) => {
        const cx = Math.max(r, (x / 100) * eintrag.breite);
        const cy = (y / 100) * eintrag.hoehe;
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#d7ae58" stroke="#0e3929" stroke-width="4"/><text x="${cx}" y="${cy + 11}" font-size="30" font-weight="700" text-anchor="middle" fill="#10231c">${i + 1}</text>`;
      });
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${eintrag.breite}" height="${eintrag.hoehe}">${punkte.join('')}</svg>`;
      await sharp(daten)
        .composite([{ input: Buffer.from(svg) }])
        .jpeg({ quality: 80 })
        .toFile(join(probe, `${kennung}.jpg`));
    } else {
      writeFileSync(join(BILDER, `${kennung}.webp`), daten);
      liste[kennung] = eintrag;
    }
    console.log(
      'ok',
      kennung,
      `${eintrag.breite}×${eintrag.hoehe}`,
      `${Math.round(daten.length / 1024)} kB`,
      `${eintrag.marken.length} Ziffern`,
    );
  } catch (e) {
    fehler.push(kennung);
    console.error('FEHLER', kennung, String(e).split('\n')[0]);
  }
}
if (!probe) {
  const sortiert = Object.fromEntries(
    Object.entries(liste)
      .filter(([k]) => bilder.has(k))
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
  writeFileSync(LISTE, `${JSON.stringify(sortiert, null, 1)}\n`);
}
await browser.close();
if (fehler.length) process.exit(1);
