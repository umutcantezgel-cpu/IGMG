// Dateien zum Mitnehmen für /gestaltung: Muster als nahtlose SVG-Kachel und als PNG, Farbfelder für Grafikprogramme (ASE).
// Aufruf: pnpm exec tsx scripts/gestaltung/ausgeben.mts [zielordner]     (Vorgabe: public/gestaltung)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { flechtband, kachelFelder, stern } from '../../src/lib/ornament/geometrie';
import { FARBEN, MUSTER, type FarbId } from '../../src/lib/gestaltung/marke';

const ziel = process.argv[2] ?? 'public/gestaltung';
mkdirSync(ziel, { recursive: true });
const wert = Object.fromEntries(FARBEN.map((f) => [f.id, f.hex])) as Record<FarbId, string>;

/** Farbwerte müssen dieselben sein wie in globals.css (Quelle der Wahrheit). */
const css = readFileSync('src/app/globals.css', 'utf8');
for (const f of FARBEN) if (!css.includes(`${f.token}: ${f.hex};`)) throw new Error(`${f.token} weicht von globals.css ab`);

const zahl = (n: number) => String(Math.round(n * 100) / 100);
type Kachelbild = { b: number; h: number; kern: string };

/** Fliesenwand: vier Spalten, vier Zeilen; jede Zeile rückt die Glasuren weiter. */
function sterne(m: Extract<(typeof MUSTER)[number], { bau: 'sterne' }>): Kachelbild {
  const [seite, r] = [100, 50 / Math.cos(Math.PI / 8)];
  const n = m.sterne.length;
  let kern = `<rect width="${n * seite}" height="${n * seite}" fill="${wert[m.grund]}"/>`;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [aussen, innen] = m.sterne[(x + y * 2 + (y > 1 ? 1 : 0)) % n];
      const platz = `translate(${(x + 0.5) * seite} ${(y + 0.5) * seite})`;
      kern += `<g transform="${platz}"><path d="${stern(8, r * 0.92, r * 0.704)}" fill="${wert[aussen]}"/><path d="${stern(8, r * 0.48, r * 0.34)}" fill="${wert[innen]}"/></g>`;
    }
  return { b: n * seite, h: n * seite, kern };
}

function band(m: Extract<(typeof MUSTER)[number], { bau: 'band' }>): Kachelbild {
  const breite = 26;
  const k = flechtband(m.art, m.art === 'acht' ? 220 : 400, breite);
  const linie = (staerke: number, farbe: FarbId) =>
    `<path d="${k.linien}" fill="none" stroke="${wert[farbe]}" stroke-width="${staerke}" stroke-linejoin="round"/>`;
  return {
    b: k.breite,
    h: k.hoehe,
    kern: `<rect width="${k.breite}" height="${k.hoehe}" fill="${wert[m.grund]}"/>${linie(breite, m.rand)}${linie(breite * 0.6, m.band)}`,
  };
}

function felder(m: Extract<(typeof MUSTER)[number], { bau: 'felder' }>): Kachelbild {
  const { breite: b, hoehe: h, felder: alle } = kachelFelder(m.art, 400, m.winkel);
  const nachbarn = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x * b, y * h] as const));
  const flaechen = alle.map((f) => {
    const d = nachbarn
      .filter(([x, y]) => f.p.some((p) => p[0] + x > -1 && p[0] + x < b + 1 && p[1] + y > -1 && p[1] + y < h + 1))
      .map(([x, y]) => `M${f.p.map((p) => `${zahl(p[0] + x)} ${zahl(p[1] + y)}`).join('L')}Z`)
      .join('');
    return `<path d="${d}" fill="${wert[f.haupt ? m.haupt : f.stern ? m.stern : m.grund]}"/>`;
  });
  return { b, h, kern: `<g stroke="${wert[m.fuge]}" stroke-width="3.6" stroke-linejoin="round">${flaechen.join('')}</g>` };
}

for (const m of MUSTER) {
  const { b, h, kern } = m.bau === 'sterne' ? sterne(m) : m.bau === 'band' ? band(m) : felder(m);
  const kopf = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${zahl(b)} ${zahl(h)}" width="${zahl(b)}" height="${zahl(h)}">`;
  writeFileSync(join(ziel, `muster-${m.id}.svg`), `${kopf}<title>IGMG Wetzlar, Muster ${m.id}</title>${kern}</svg>\n`);
  const [w2, h2] = [3000, 2000];
  const bild = `<svg xmlns="http://www.w3.org/2000/svg" width="${w2}" height="${h2}"><defs><pattern id="m" width="${b}" height="${h}" patternUnits="userSpaceOnUse">${kern}</pattern></defs><rect width="100%" height="100%" fill="url(#m)"/></svg>`;
  await sharp(Buffer.from(bild))
    .png({ palette: true, colours: 64, compressionLevel: 9 })
    .toFile(join(ziel, `muster-${m.id}.png`));
}

/** Adobe Swatch Exchange: Kopf, dann je Farbe ein Block (Name UTF-16BE, Farbraum „RGB “, drei Gleitkommazahlen, Typ global). */
const bloecke = FARBEN.map((f) => {
  const name = Buffer.alloc((f.id.length + 1) * 2);
  [...f.id].forEach((z, i) => name.writeUInt16BE(z.charCodeAt(0), i * 2));
  const daten = Buffer.alloc(2 + name.length + 4 + 12 + 2);
  daten.writeUInt16BE(f.id.length + 1, 0);
  name.copy(daten, 2);
  daten.write('RGB ', 2 + name.length, 'ascii');
  [1, 3, 5].forEach((s, i) => daten.writeFloatBE(parseInt(f.hex.slice(s, s + 2), 16) / 255, 6 + name.length + i * 4));
  const kopf = Buffer.alloc(6);
  kopf.writeUInt16BE(0x0001, 0);
  kopf.writeUInt32BE(daten.length, 2);
  return Buffer.concat([kopf, daten]);
});
const ase = Buffer.alloc(12);
ase.write('ASEF', 0, 'ascii');
ase.writeUInt16BE(1, 4);
ase.writeUInt32BE(FARBEN.length, 8);
writeFileSync(join(ziel, 'igmg-wetzlar-farben.ase'), Buffer.concat([ase, ...bloecke]));
