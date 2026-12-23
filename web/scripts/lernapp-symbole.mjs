// PWA-Symbole der Lern-App (ADR 0037 Nr. 8, 0055): dieselbe Fliese wie das Symbol der Website in anderer Glasur – minzgrüner
// Achtstern in Kreuzfliesen in Zypresse, darin ein aufgeschlagenes Buch.
// Kein Logo, keine Schrift. Farben aus den Tokens. Ausgabe: public/lern-app/symbole/*.png (einmal erzeugen, mit einchecken).
// Aufruf: node scripts/lernapp-symbole.mjs
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { fliese, GROESSEN } from './symbol-fliese.mjs';

const ZYPRESSE = '#1b5440';
const FARBEN = { kreuz: ZYPRESSE, linie: '#a5c9b8', flaeche: '#a5c9b8', ring: '#f8fbf9' };

/** Aufgeschlagenes Buch: zwei Seiten in Zypresse, unten die Buchdecke in Koralle (Einheiten: Halbmesser des Sterns, Mitte 0/0) */
const SEITE = 'M.03 .3V-.24C.2-.38 .42-.4 .62-.33V.2C.42 .13 .2 .16 .03 .3Z';
const DECKE = 'M0 .47C.2 .3 .44 .27 .66 .34V.45C.44 .38 .2 .41 0 .58Z';
const zeichen = (r) =>
  `<g transform="translate(256 ${256 - r * 0.02}) scale(${r * 0.98})">${[1, -1]
    .map((x) => `<g transform="scale(${x} 1)"><path d="${DECKE}" fill="#b23a1c"/><path d="${SEITE}" fill="${ZYPRESSE}"/></g>`)
    .join('')}</g>`;

await mkdir('public/lern-app/symbole', { recursive: true });
for (const [name, groesse, rand] of GROESSEN) {
  await sharp(Buffer.from(fliese({ ...FARBEN, zeichen, rand })))
    .resize(groesse, groesse)
    .png({ compressionLevel: 9 })
    .toFile(`public/lern-app/symbole/${name}`);
}
console.log('Symbole der Lern-App erzeugt:', GROESSEN.map(([n]) => n).join(', '));
