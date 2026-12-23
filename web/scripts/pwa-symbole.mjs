// PWA-Symbole (D-P1): eine Fliese aus der Wand der Website (ADR 0055) – goldener Achtstern in türkisen Kreuzfliesen, darin das
// „W“ der Titelschrift (Kufam, OFL; Umriss mit fontTools aus `src/fonts/igmg-wetzlar-kufi-latin-wght.woff2`, Strichstärke 800).
// Neutral, ohne das IGMG-Logo nachzuzeichnen. Farben aus den Tokens. Ausgabe: public/symbole/*.png und src/app/favicon.ico
// (einmal erzeugen, mit einchecken). Aufruf: node scripts/pwa-symbole.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const TIEFGRUEN = '#0e3929';
const TUERKIS = '#08707f';
const TUERKIS_HELL = '#5fcbd6';
const GOLD = '#d7ae58';
const LAMPE = '#ffefc6';
const FUGE = '#f7fbfb';

/** „W“ der Titelschrift in Schrifteinheiten (Grundlinie 0, Versalhöhe 720, y nach oben) */
const W =
  'M688 -9Q645 -9 601 -3Q556 2 516 11L514 23Q516 48 516 73Q516 99 516 125Q515 152 513 179L463 720H648L687 247Q690 207 690 173Q690 139 688 114L615 160Q635 157 652 155Q669 154 686 154Q728 154 756 165Q785 176 801 199Q818 222 823 256L895 720H1090L1011 239Q996 153 952 98Q908 43 841 17Q774 -9 688 -9ZM226 -9Q191 -9 161 -4Q131 1 94 11L90 23Q92 45 91 75Q91 105 89 134Q88 163 86 183L39 720H234L273 247Q277 207 277 173Q276 139 277 114L240 159Q252 156 264 155Q276 154 288 154Q329 154 354 168Q380 183 394 208Q409 234 419 266L519 575L554 248L527 180Q505 120 463 78Q421 36 361 14Q302 -9 226 -9Z';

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
 * SVG 512×512: der Stern berührt die vier Kanten wie in der Wand, in den Ecken je ein Arm der Kreuzfliesen. `rand` =
 * Sicherheitsabstand für „maskable“ (Inhalt in der inneren 80-%-Zone); `klein`: ohne Ringlinie (16 und 32 px).
 */
function svg(rand, klein = false) {
  const r = 256 - rand;
  const weite = r * 1.02;
  const m = weite / 1051;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <clipPath id="r"><rect width="512" height="512" rx="${rand ? 0 : 96}"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="512" height="512" fill="${TUERKIS}"/>
    ${klein ? '' : `<polygon points="${stern(8, r + 52, (r + 52) * ACHT)}" fill="none" stroke="${TUERKIS_HELL}" stroke-width="7"/>`}
    <polygon points="${stern(8, r + 16, (r + 16) * ACHT)}" fill="${FUGE}"/>
    <polygon points="${stern(8, r, r * ACHT)}" fill="${GOLD}"/>
    ${klein ? '' : `<polygon points="${stern(8, r * 0.88, r * 0.88 * ACHT)}" fill="none" stroke="${LAMPE}" stroke-width="7"/>`}
    <path d="${W}" fill="${TIEFGRUEN}" transform="translate(${256 - 564 * m} ${256 + 356 * m}) scale(${m} ${-m})"/>
  </g>
</svg>`;
}

/** ICO aus PNG-Bildern (Vista-Format, alle heutigen Browser) */
function ico(bilder) {
  const kopf = Buffer.alloc(6 + 16 * bilder.length);
  kopf.writeUInt16LE(1, 2);
  kopf.writeUInt16LE(bilder.length, 4);
  let ort = kopf.length;
  bilder.forEach(({ groesse, png }, i) => {
    const a = 6 + 16 * i;
    kopf.writeUInt8(groesse, a);
    kopf.writeUInt8(groesse, a + 1);
    kopf.writeUInt16LE(1, a + 4);
    kopf.writeUInt16LE(32, a + 6);
    kopf.writeUInt32LE(png.length, a + 8);
    kopf.writeUInt32LE(ort, a + 12);
    ort += png.length;
  });
  return Buffer.concat([kopf, ...bilder.map((b) => b.png)]);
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
const klein = await Promise.all(
  [48, 32, 16].map(async (groesse) => ({
    groesse,
    png: await sharp(Buffer.from(svg(0, groesse < 48)))
      .resize(groesse, groesse)
      .png({ compressionLevel: 9 })
      .toBuffer(),
  })),
);
await writeFile('src/app/favicon.ico', ico(klein));
console.log('Symbole erzeugt:', ziele.map(([n]) => n).join(', '));
