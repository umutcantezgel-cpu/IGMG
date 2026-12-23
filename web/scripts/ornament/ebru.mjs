/**
 * Ebru (Marmorpapier) rechnen: Tropfen auf Wasser, dann Stab und Nadel als flächentreue Abbildungen nach der „mathematischen
 * Marmorierung“ (A. Jaffer; S. Lu u. a., 2012). Jeder Bildpunkt wird rückwärts durch alle Züge verfolgt, bis feststeht, in
 * welchen Tropfen er gehört – darum gibt es keine Ecken und keine Näherung. Farben aus den Tokens der Website.
 *
 *   node scripts/ornament/ebru.mjs   → src/components/website/organisation/handwerk/ebru.webp
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const WURZEL = new URL('../../', import.meta.url);
// sharp bringt Next.js mit
const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp');
const css = readFileSync(new URL('src/app/globals.css', WURZEL), 'utf8');
const ton = (name) =>
  new RegExp(`--color-${name}: #(..)(..)(..)`)
    .exec(css)
    .slice(1)
    .map((x) => parseInt(x, 16));

/** Bogen in Einheiten der Zeichnung und Bildpunkte je Einheit */
const B = 480;
const H = 640;
const MASS = 2;
const FEIN = 3;

let saat = 1408;
const zufall = () => {
  saat = (saat * 1664525 + 1013904223) >>> 0;
  return saat / 2 ** 32;
};

const FARBEN = ['org-kgt', 'gold', 'org-kgt-toenung', 'org-kgt', 'koralle', 'org-kgt-toenung', 'tuerkis-hell', 'org-kgt', 'gold'].map(ton);
const GRUND = ton('org-kgt');
const RAND = 90;
const tropfen = Array.from({ length: 110 }, (_, i) => ({
  r: 56 - i * 0.3 + zufall() * 10,
  x: -RAND + zufall() * (B + 2 * RAND),
  y: -RAND + zufall() * (H + 2 * RAND),
  farbe: FARBEN[i % FARBEN.length],
}));

/** Züge in der Reihenfolge des Handwerks; jeder kennt nur seinen Rückweg */
const zuege = [];
const stab = (x, y, ux, uy, staerke, weich) =>
  zuege.push((p) => {
    const s = staerke / Math.cosh(((p[1] - y) * ux - (p[0] - x) * uy) / weich);
    p[0] -= ux * s;
    p[1] -= uy * s;
  });
/** „Bülbül yuvası“ (Nachtigallennest): mit der Nadel im Kreis gedreht */
const nest = (x, y, r, staerke) =>
  zuege.push((p) => {
    const dx = p[0] - x;
    const dy = p[1] - y;
    const l = Math.hypot(dx, dy);
    if (l >= r) return;
    const w = -staerke * (1 - l / r) ** 1.6;
    p[0] = x + dx * Math.cos(w) - dy * Math.sin(w);
    p[1] = y + dx * Math.sin(w) + dy * Math.cos(w);
  });
// „Gelgit“: hin und her, erst senkrecht, dann waagerecht
for (let i = 0, x = -80; x < B + 80; x += 40, i++) stab(x, 0, 0, 1, i % 2 ? 70 : -70, 11);
for (let i = 0, y = -80; y < H + 80; y += 46, i++) stab(0, y, 1, 0, i % 2 ? 42 : -42, 12);
const T = 160;
for (let z = 0; z <= 4; z++)
  for (let s = -1; s <= 3; s++) nest(s * T + (z % 2 ? T / 2 : 0) + 40, z * T, T * 0.56, (z + s) % 2 ? 7.5 : -7.5);
zuege.reverse();
tropfen.reverse();

function farbeVon(p) {
  for (const z of zuege) z(p);
  for (const t of tropfen) {
    const dx = p[0] - t.x;
    const dy = p[1] - t.y;
    const q = dx * dx + dy * dy;
    if (q < t.r * t.r) return t.farbe;
    const f = Math.sqrt(1 - (t.r * t.r) / q);
    p[0] = t.x + dx * f;
    p[1] = t.y + dy * f;
  }
  return GRUND;
}

const [b, h] = [B * MASS, H * MASS];
const bild = Buffer.alloc(b * h * 3);
const p = [0, 0];
for (let y = 0; y < h; y++)
  for (let x = 0; x < b; x++) {
    const summe = [0, 0, 0];
    for (let i = 0; i < FEIN * FEIN; i++) {
      p[0] = (x + ((i % FEIN) + 0.5) / FEIN) / MASS;
      p[1] = (y + (Math.floor(i / FEIN) + 0.5) / FEIN) / MASS;
      const f = farbeVon(p);
      for (let k = 0; k < 3; k++) summe[k] += f[k];
    }
    for (let k = 0; k < 3; k++) bild[(y * b + x) * 3 + k] = Math.round(summe[k] / (FEIN * FEIN));
  }
const ziel = fileURLToPath(new URL('src/components/website/organisation/handwerk/ebru.webp', WURZEL));
const { size } = await sharp(bild, { raw: { width: b, height: h, channels: 3 } })
  .webp({ quality: 66, effort: 6, smartSubsample: true })
  .toFile(ziel);
console.log(`${b} × ${h}, ${Math.round(size / 1024)} kB`);
