// PWA-Symbole (D-P1): neutrales Monogramm „W“ (Wetzlar) im Achtstern der Website (ADR 0055), ohne Schrift und ohne
// das IGMG-Logo nachzuzeichnen. Farben aus den Tokens (gruen-950, gold, tuerkis-hell). Ausgabe: public/symbole/*.png (einmal erzeugen, mit einchecken).
// Aufruf: node scripts/pwa-symbole.mjs
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const GRUND = '#0e3929';
const GOLD = '#d7ae58';
const LINIE = '#5fcbd6';

/** Ecken eines Sterns mit `n` Spitzen um die Mitte (256, 256), erste Spitze oben. */
const stern = (n, aussen, innen, dreh = 0) =>
  Array.from({ length: 2 * n }, (_, i) => {
    const w = (Math.PI * i) / n - Math.PI / 2 + dreh;
    const r = i % 2 ? innen : aussen;
    return `${(256 + r * Math.cos(w)).toFixed(1)},${(256 + r * Math.sin(w)).toFixed(1)}`;
  }).join(' ');
/** Achtstern aus zwei Quadraten: Innenradius = Außenradius · cos 45° / cos 22,5° */
const ACHT = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);

/**
 * SVG 512×512: goldener Achtstern mit „W“ auf Tiefgrün, dahinter eine türkise Linie derselben Form. `rand` = Sicherheitsabstand
 * für „maskable“ (Inhalt in der inneren 80-%-Zone).
 */
function svg(rand) {
  const s = 512;
  const m = (s - 2 * rand) / s;
  const punkt = (x, y) => `${256 + (x - 0.5) * 270 * m},${256 + (y - 0.5) * 270 * m}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" rx="${rand ? 0 : 92}" fill="${GRUND}"/>
  <polygon points="${stern(8, 236 * m, 236 * m * ACHT)}" fill="none" stroke="${LINIE}" stroke-width="${10 * m}" stroke-linejoin="miter"/>
  <polygon points="${stern(8, 204 * m, 204 * m * ACHT)}" fill="${GOLD}"/>
  <polyline points="${punkt(0.14, 0.26)} ${punkt(0.31, 0.76)} ${punkt(0.5, 0.36)} ${punkt(0.69, 0.76)} ${punkt(0.86, 0.26)}"
    fill="none" stroke="${GRUND}" stroke-width="${40 * m}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

await mkdir('public/symbole', { recursive: true });
const ziele = [
  ['symbol-192.png', 192, 0],
  ['symbol-512.png', 512, 0],
  ['symbol-maskable-512.png', 512, 51],
  ['apple-touch-icon.png', 180, 0],
];
for (const [name, groesse, rand] of ziele) {
  await sharp(Buffer.from(svg(rand)))
    .resize(groesse, groesse)
    .png({ compressionLevel: 9 })
    .toFile(`public/symbole/${name}`);
}
console.log('Symbole erzeugt:', ziele.map(([n]) => n).join(', '));
