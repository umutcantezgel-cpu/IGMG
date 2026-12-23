// Rundgang (ADR 0051): nimmt alle Bildschirme hinter der Anmeldung neu auf – Computer 1440 px, Handy 390 px (1,5-fach) –
// und trägt Breite und Höhe in `src/components/verwaltung/rundgang/aufnahmen.ts` ein.
// Voraussetzung: laufender Vorführ-Bau mit Testzugang (ADR 0052; lokal nachstellen: CLAUDE.md, Nachtrag 23.11.2026).
// Aufruf: node scripts/rundgang-aufnehmen.mjs [http://localhost:3000] [id …]   (ohne id: alle)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const wurzel = join(import.meta.dirname, '..');
const [basis = 'http://localhost:3000', ...auswahl] = process.argv.slice(2);
const PASSWORT = readFileSync(join(wurzel, 'src/lib/vorfuehrung/konten.ts'), 'utf8').match(/VORFUEHRUNG_PASSWORT = '([^']+)'/)[1];
const LISTE = join(wurzel, 'src/components/verwaltung/rundgang/aufnahmen.ts');
const V = '/verwaltung';
const M = '/mein-bereich';

/** Je Bildschirm: Konto, Adresse und – für Detailseiten – Muster der Links, denen die Aufnahme folgt (jeweils der erste). */
const ID = '[\\w-]{16,}';
const SCHIRME = {
  'verwaltung-anmelden': [null, `${V}/anmelden`],
  uebersicht: ['admin', V],
  'gemeinde-im-blick': ['admin', `${V}/gemeinde-im-blick`],
  neuigkeiten: ['admin', `${V}/neuigkeiten`],
  neuigkeit: ['admin', `${V}/neuigkeiten`, `^${V}/neuigkeiten/${ID}`],
  veranstaltungen: ['admin', `${V}/veranstaltungen`],
  veranstaltung: ['admin', `${V}/veranstaltungen`, `^${V}/veranstaltungen/${ID}`],
  ankuendigungen: ['admin', `${V}/ankuendigungen`],
  aushang: ['admin', `${V}/aushang`],
  seiteninhalte: ['admin', `${V}/seiteninhalte`],
  'seiteninhalte-kontakt': ['admin', `${V}/seiteninhalte/kontakt`],
  seiten: ['admin', `${V}/seiten`],
  seite: ['admin', `${V}/seiten`, `^${V}/seiten/${ID}`],
  startseite: ['admin', `${V}/startseite`],
  menues: ['admin', `${V}/menues`],
  weiterleitungen: ['admin', `${V}/weiterleitungen`],
  medien: ['admin', `${V}/medien`],
  wissen: ['admin', `${V}/wissen`],
  freigaben: ['admin', `${V}/freigaben`],
  gebetszeiten: ['admin', `${V}/gebetszeiten`],
  'besondere-tage': ['admin', `${V}/besondere-tage`],
  koran: ['admin', `${V}/koran`],
  rezitationen: ['admin', `${V}/rezitationen`],
  hatim: ['admin', `${V}/hatim`],
  anzeige: ['admin', `${V}/anzeige`],
  kurse: ['admin', `${V}/kurse`],
  gruppen: ['admin', `${V}/gruppen`],
  gruppe: ['admin', `${V}/gruppen`, `^${V}/gruppen/${ID}`],
  lernende: ['admin', `${V}/lernende`],
  schuelertabelle: ['admin', `${V}/lernende/tabelle`],
  lernender: ['admin', `${V}/lernende`, `^${V}/lernende/${ID}`],
  lehrplan: ['admin', `${V}/lehrplan`],
  planer: ['admin', `${V}/lehrplan/planer`],
  lernapp: ['admin', `${V}/lernapp`],
  'lernapp-kurs': ['admin', `${V}/lernapp`, `^${V}/lernapp/kurse/`],
  'lernapp-sprachpruefung': ['admin', `${V}/lernapp/sprachpruefung`],
  'lernapp-audio': ['admin', `${V}/lernapp/audio`],
  eingaenge: ['admin', `${V}/eingaenge`],
  postfach: ['admin', `${V}/postfach`],
  tickets: ['admin', `${V}/tickets`],
  newsletter: ['admin', `${V}/newsletter`],
  benutzer: ['admin', `${V}/benutzer`],
  'gemeinde-konten': ['admin', `${V}/gemeinde-konten`],
  audit: ['admin', `${V}/audit`],
  startklar: ['admin', `${V}/startklar`],
  einstellungen: ['admin', `${V}/einstellungen`],
  styleguide: ['admin', `${V}/styleguide`],
  'verwaltung-konto': ['admin', `${V}/konto`],
  'konto-anmelden': [null, '/anmelden'],
  'konto-registrieren': [null, '/registrieren'],
  'konto-passwort': [null, '/passwort-vergessen'],
  'mein-bereich': ['eltern', M],
  'mein-kinder': ['eltern', `${M}/kinder`],
  'mein-kind': ['eltern', `${M}/kinder`, `^${M}/kinder/${ID}`],
  'mein-gruppe': ['kind', M, `^${M}/gruppen/${ID}$`],
  'mein-chat': ['kind', M, `^${M}/gruppen/${ID}$`, `^${M}/gruppen/${ID}/chat`],
  'mein-lesezeichen': ['eltern', `${M}/lesezeichen`],
  'mein-konto': ['eltern', `${M}/konto`],
  'kind-bereich': ['kind', M],
  unterricht: ['lehrkraft', `${M}/unterricht`],
  'unterricht-gruppe': ['lehrkraft', `${M}/unterricht`, `^${M}/unterricht/${ID}$`],
  'unterricht-anwesenheit': ['lehrkraft', `${M}/unterricht`, `^${M}/unterricht/${ID}/anwesenheit/`],
  'unterricht-fortschritt': ['lehrkraft', `${M}/unterricht`, `^${M}/unterricht/${ID}$`, `^${M}/unterricht/${ID}/fortschritt`],
  'unterricht-lernapp': ['lehrkraft', `${M}/unterricht`, `^${M}/unterricht/${ID}$`, `^${M}/unterricht/${ID}/lern-app`],
  'unterricht-moderation': ['lehrkraft', `${M}/unterricht`, `^${M}/unterricht/${ID}$`, `^${M}/unterricht/${ID}/moderation`],
};
const GERAETE = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, hoechstens: 2200 },
  telefon: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hoechstens: 2400, isMobile: true, hasTouch: true },
};

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const anmeldungen = new Map();
async function anmeldung(konto) {
  if (!konto) return undefined;
  if (!anmeldungen.has(konto)) {
    const k = await browser.newContext({ locale: 'de-DE' });
    const s = await k.newPage();
    await s.goto(`${basis}${V}/anmelden`);
    await s.locator('input[name=benutzername]').fill(konto);
    await s.locator('input[name=passwort]').fill(PASSWORT);
    await s.locator('form:has(input[name=benutzername]) button[type=submit]').first().click();
    await s.waitForURL((u) => !u.pathname.endsWith('/anmelden'), { timeout: 60_000 });
    anmeldungen.set(konto, await k.storageState());
    await k.close();
  }
  return anmeldungen.get(konto);
}

let liste = readFileSync(LISTE, 'utf8');
const fehler = [];
for (const [id, [konto, pfad, ...folgen]] of Object.entries(SCHIRME)) {
  if (auswahl.length && !auswahl.includes(id)) continue;
  const masse = {};
  try {
    const storageState = await anmeldung(konto);
    for (const [geraet, { hoechstens, ...ansicht }] of Object.entries(GERAETE)) {
      const k = await browser.newContext({
        ...ansicht,
        storageState,
        locale: 'de-DE',
        timezoneId: 'Europe/Berlin',
        reducedMotion: 'reduce',
      });
      const s = await k.newPage();
      await s.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
      await s.goto(basis + pfad, { waitUntil: 'load' });
      for (const muster of folgen) {
        const ziele = () => s.locator('main a[href]').evaluateAll((a) => a.map((e) => new URL(e.href).pathname));
        await s.waitForFunction(
          (m) => [...document.querySelectorAll('main a[href]')].some((a) => new RegExp(m).test(new URL(a.href).pathname)),
          muster,
          { timeout: 20_000 },
        );
        await s.goto(basis + (await ziele()).find((z) => new RegExp(muster).test(z)), { waitUntil: 'load' });
      }
      await s.waitForTimeout(1200);
      const hoehe = Math.min(hoechstens, await s.evaluate(() => document.documentElement.scrollHeight));
      await s.setViewportSize({ width: ansicht.viewport.width, height: Math.max(hoehe, ansicht.viewport.height) });
      await s.waitForTimeout(500);
      const bild = await sharp(await s.screenshot())
        .jpeg({ quality: 74, mozjpeg: true })
        .toFile(join(wurzel, 'public/vorfuehrung', `${id}-${geraet}.jpg`));
      masse[geraet] = `{ breite: ${bild.width}, hoehe: ${bild.height} }`;
      await k.close();
    }
    const zeile = `{ desktop: ${masse.desktop}, telefon: ${masse.telefon} }`;
    const kennung = /-/.test(id) ? `'${id}'` : id;
    const alt = new RegExp(`(\\n  ${kennung}: )\\{ desktop: .*\\},`);
    if (!alt.test(liste)) throw new Error('kein Eintrag in aufnahmen.ts');
    liste = liste.replace(alt, `$1${zeile},`);
    console.log('ok', id, masse.desktop, masse.telefon);
  } catch (e) {
    fehler.push(id);
    console.error('FEHLER', id, String(e).split('\n')[0]);
  }
}
writeFileSync(LISTE, liste);
await browser.close();
if (fehler.length) process.exit(1);
