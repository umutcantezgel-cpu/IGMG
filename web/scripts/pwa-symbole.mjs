// PWA-Symbole (D-P1): eine Fliese aus der Wand der Website (ADR 0055) – goldener Achtstern in türkisen Kreuzfliesen, darin das
// „W“ der Titelschrift (Kufam, OFL; Umriss mit fontTools aus `src/fonts/igmg-wetzlar-kufi-latin-wght.woff2`, Strichstärke 800).
// Neutral, ohne das IGMG-Logo nachzuzeichnen. Farben aus den Tokens. Ausgabe: public/symbole/*.png und src/app/favicon.ico
// (einmal erzeugen, mit einchecken). Aufruf: node scripts/pwa-symbole.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { fliese, GROESSEN } from './symbol-fliese.mjs';

const TIEFGRUEN = '#0e3929';
const FARBEN = { kreuz: '#08707f', linie: '#5fcbd6', flaeche: '#d7ae58', ring: '#ffefc6' };

/** „W“ der Titelschrift in Schrifteinheiten (Grundlinie 0, Versalhöhe 720, y nach oben) */
const W =
  'M688 -9Q645 -9 601 -3Q556 2 516 11L514 23Q516 48 516 73Q516 99 516 125Q515 152 513 179L463 720H648L687 247Q690 207 690 173Q690 139 688 114L615 160Q635 157 652 155Q669 154 686 154Q728 154 756 165Q785 176 801 199Q818 222 823 256L895 720H1090L1011 239Q996 153 952 98Q908 43 841 17Q774 -9 688 -9ZM226 -9Q191 -9 161 -4Q131 1 94 11L90 23Q92 45 91 75Q91 105 89 134Q88 163 86 183L39 720H234L273 247Q277 207 277 173Q276 139 277 114L240 159Q252 156 264 155Q276 154 288 154Q329 154 354 168Q380 183 394 208Q409 234 419 266L519 575L554 248L527 180Q505 120 463 78Q421 36 361 14Q302 -9 226 -9Z';

const zeichen = (r) => {
  const m = (r * 1.02) / 1051;
  return `<path d="${W}" fill="${TIEFGRUEN}" transform="translate(${256 - 564 * m} ${256 + 356 * m}) scale(${m} ${-m})"/>`;
};
const svg = (rand, klein = false) => fliese({ ...FARBEN, zeichen, rand, klein });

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
for (const [name, groesse, rand] of GROESSEN) {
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
console.log('Symbole erzeugt:', GROESSEN.map(([n]) => n).join(', '));
