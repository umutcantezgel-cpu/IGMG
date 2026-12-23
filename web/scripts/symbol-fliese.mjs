// Gemeinsame Zeichnung der App-Symbole (Website und Lern-App, ADR 0055): eine Fliese aus der Wand – ein Achtstern, der die
// vier Kanten berührt, in den Ecken je ein Arm der Kreuzfliesen.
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
 * SVG 512×512. `rand` = Sicherheitsabstand für „maskable“ (Inhalt in der inneren 80-%-Zone); `klein`: ohne Ringlinien (16 und
 * 32 px). `zeichen(r)` liefert das Zeichen im Stern (Mitte 256/256, `r` = Halbmesser des Sterns).
 */
export function fliese({ kreuz, linie, flaeche, ring, fuge = '#f7fbfb', zeichen, rand = 0, klein = false }) {
  const r = 256 - rand;
  const umriss = (weite) => stern(8, weite, weite * ACHT);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <clipPath id="r"><rect width="512" height="512" rx="${rand ? 0 : 96}"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="512" height="512" fill="${kreuz}"/>
    ${klein ? '' : `<polygon points="${umriss(r + 52)}" fill="none" stroke="${linie}" stroke-width="7"/>`}
    <polygon points="${umriss(r + 16)}" fill="${fuge}"/>
    <polygon points="${umriss(r)}" fill="${flaeche}"/>
    ${klein ? '' : `<polygon points="${umriss(r * 0.88)}" fill="none" stroke="${ring}" stroke-width="7"/>`}
    ${zeichen(r)}
  </g>
</svg>`;
}

/** Größen eines App-Symbols: [Datei, Kantenlänge, Sicherheitsabstand] */
export const GROESSEN = [
  ['symbol-192.png', 192, 0],
  ['symbol-512.png', 512, 0],
  ['symbol-maskable-512.png', 512, 51],
  ['apple-touch-icon.png', 180, 0],
];
