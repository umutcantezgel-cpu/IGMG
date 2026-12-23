/**
 * Zwei Handwerke der Organisationsseiten als Bilddateien, Farben aus den Tokens der Website:
 * - Kilim: gewebter Streifenkilim, Knoten für Knoten gerechnet (gestufte Rauten, Widderhörner, Wasserlauf, Kamm).
 * - Kaatı: osmanischer Papierschnitt (Tulpen, Nelken, Hyazinthen, geschwungene Blätter) in drei Bögen übereinander.
 *
 *   node scripts/ornament/handwerk.mjs   → src/components/website/organisation/handwerk/{kilim,kaati-hinten,kaati-mitte,kaati-vorn}.svg
 */
import { readFileSync, writeFileSync } from 'node:fs';

const WURZEL = new URL('../../', import.meta.url);
const css = readFileSync(new URL('src/app/globals.css', WURZEL), 'utf8');
const ton = (name) => new RegExp(`--color-${name}: (#[0-9a-f]{6})`).exec(css)[1];
const schreibe = (name, breite, hoehe, inhalt) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}">${inhalt}</svg>\n`;
  writeFileSync(new URL(`src/components/website/organisation/handwerk/${name}.svg`, WURZEL), svg);
  console.log(name, `${(svg.length / 1024).toFixed(1)} kB`);
};

/* ---------- Kilim ---------- */
const K = 10;
const SP = 48;
const PETROL = ton('org-gt-text');
const [HIMMEL, GOLD, ZIEGEL, WOLLE, NACHT] = ['tuerkis-hell', 'gold', 'koralle', 'papier', 'gruen-950'].map(ton);

/** Streifen: Höhe in Knoten und Farbe je Knoten; `u` = Abstand von der Mittelachse (spiegelgleich) */
const tritt = (n, k) => Math.floor(n / k);
const STREIFEN = {
  linie: { h: 2, f: () => WOLLE },
  nacht: { h: 2, f: () => NACHT },
  // „Su yolu“ (Wasserlauf): Zickzack in Stufen
  wasser: { h: 8, f: (x, y) => (Math.abs((x % 12) - 6) + tritt(y, 1) < 7 ? HIMMEL : Math.abs((x % 12) - 6) + y < 9 ? WOLLE : PETROL) },
  // „Tarak“ (Kamm)
  kamm: { h: 8, f: (x, y) => (y < 2 ? GOLD : x % 6 < 2 && y < 7 - (tritt(x, 6) % 2) * 2 ? GOLD : ZIEGEL) },
  // Kleine gestufte Rauten Kante an Kante
  rauten: {
    h: 12,
    f: (x, y) => {
      const d = Math.abs((x % 12) - 5.5) + Math.abs(y - 5.5);
      return d < 3 ? GOLD : d < 5 ? ZIEGEL : d < 6 ? WOLLE : d > 9 ? ZIEGEL : NACHT;
    },
  },
  // Große Raute mit „Koçboynuzu“ (Widderhorn) an jeder Stufe
  raute: {
    h: 34,
    f: (x, y) => {
      const u = Math.abs(x - 23.5) - 0.5;
      const v = Math.abs(y - 16.5) - 0.5;
      const stufe = tritt(v, 2);
      const kante = 17 - stufe * 2;
      const innen = kante - u;
      if (innen > 0) {
        if (innen <= 2) return WOLLE;
        if (innen <= 5) return ZIEGEL;
        if (innen <= 6) return WOLLE;
        if (innen <= 10) return NACHT;
        if (innen <= 11) return GOLD;
        // Achtstern im Kern, in Stufen
        const [a, b] = [Math.max(u, v), Math.min(u, v)];
        return a < 2 ? ZIEGEL : a < 5 && a + b < 7 ? WOLLE : HIMMEL;
      }
      // Hörner außen
      const o = -innen;
      const q = v % 8;
      if (v < 14 && o < 7) {
        if (q >= 2 && q < 4 && o < 6) return GOLD;
        if (q >= 4 && q < 7 && o >= 4 && o < 6) return GOLD;
      }
      // Ecken: gegenläufige halbe Rauten
      const e = 23 - u + (16 - v);
      if (e < 4) return ZIEGEL;
      if (e < 6) return WOLLE;
      if (e < 9) return HIMMEL;
      return PETROL;
    },
  },
};
const FOLGE = ['nacht', 'wasser', 'linie', 'kamm', 'nacht', 'raute', 'nacht', 'rauten', 'linie', 'wasser', 'nacht'];
const flaechen = new Map();
let oben = 0;
for (const name of FOLGE) {
  const { h, f } = STREIFEN[name];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < SP;) {
      const farbe = f(x, y);
      let bis = x + 1;
      while (bis < SP && f(bis, y) === farbe) bis++;
      flaechen.set(farbe, (flaechen.get(farbe) ?? '') + `M${x} ${oben + y}h${bis - x}v1h-${bis - x}z`);
      x = bis;
    }
  oben += h;
}
// Schussfäden: feine Linien quer, damit es als Gewebe liest
schreibe(
  'kilim',
  SP * K,
  oben * K,
  `<g transform="scale(${K})" shape-rendering="crispEdges">${[...flaechen].map(([farbe, d]) => `<path fill="${farbe}" d="${d}"/>`).join('')}</g>` +
    `<defs><pattern id="s" width="10" height="5" patternUnits="userSpaceOnUse"><path d="M0 4.500h5M5 2h5" stroke="${NACHT}" stroke-opacity=".28"/></pattern></defs><path fill="url(#s)" d="M0 0h${SP * K}v${oben * K}H0z"/>`,
);

/* ---------- Kaatı ---------- */
const [KB, KH] = [480, 640];
const zahl = (x) => String(Math.round(x * 10) / 10);
/** Setzt eine Form (nur absolute Befehle) um: Größe, Drehung in Grad, Lage; `spiegel` an der Mittelachse */
const setze = (d, x, y, s = 1, winkel = 0, spiegel = false) => {
  const w = (winkel * Math.PI) / 180;
  return d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, a, b) => {
    const nx = x + (a * Math.cos(w) - b * Math.sin(w)) * s;
    const ny = y + (a * Math.sin(w) + b * Math.cos(w)) * s;
    return `${zahl(spiegel ? KB - nx : nx)} ${zahl(ny)}`;
  });
};
const TULPE =
  'M0 0C-27 -5 -36 -34 -27 -63C-24 -76 -31 -92 -41 -106C-22 -101 -11 -87 -7 -71C-7 -91 -3 -108 0 -122C3 -108 7 -91 7 -71C11 -87 22 -101 41 -106C31 -92 24 -76 27 -63C36 -34 27 -5 0 0Z' +
  'M0 -20C-9 -31 -9 -45 0 -60C9 -45 9 -31 0 -20ZM-14 -20C-24 -32 -23 -48 -17 -62C-13 -48 -11 -34 -14 -20ZM14 -20C24 -32 23 -48 17 -62C13 -48 11 -34 14 -20Z';
/** Fläche hinter den Schnitten der Tulpe */
const KERN = 'M0 -8C-24 -14 -28 -40 -20 -62L0 -64L20 -62C28 -40 24 -14 0 -8Z';
const BLATT =
  'M0 0C-20 -18 -30 -52 -8 -88C0 -101 12 -110 26 -114C16 -98 18 -82 16 -62C13 -34 8 -14 0 0Z' +
  'M2 -18C-8 -36 -10 -56 4 -84C6 -62 6 -40 2 -18Z';
/** Nelke: Fächer mit gezacktem Rand, Schlitze zwischen den Blütenblättern, Kelch */
const NELKE = (() => {
  const polar = (r, g) => [r * Math.sin((g * Math.PI) / 180), -26 - r * Math.cos((g * Math.PI) / 180)].map(zahl).join(' ');
  const rand = Array.from({ length: 23 }, (_, i) => polar(i % 2 ? 72 : 60, -88 + i * 8)).join('L');
  const schlitze = [-66, -40, -13, 13, 40, 66]
    .map((g) => `M${polar(16, g)}L${polar(50, g - 4)}L${polar(54, g)}L${polar(50, g + 4)}Z`)
    .join('');
  return `M-9 -26L${rand}L9 -26C13 -16 8 -6 0 0C-8 -6 -13 -16 -9 -26Z${schlitze}`;
})();
/** Runde Blüte (Hatayi, vereinfacht): acht Blätter, acht Schlitze, runde Mitte */
const BLUETE = (() => {
  const p = (r, g) => [r * Math.cos((g * Math.PI) / 180), r * Math.sin((g * Math.PI) / 180)].map(zahl).join(' ');
  let d = `M${p(30, 22.5)}`;
  for (let i = 0; i < 8; i++)
    d += `C${p(56, 24 + i * 45)} ${p(50, 40 + i * 45)} ${p(58, 45 + i * 45)}C${p(50, 50 + i * 45)} ${p(56, 66 + i * 45)} ${p(30, 67.5 + i * 45)}`;
  d += 'Z';
  for (let i = 0; i < 8; i++)
    d += `M${p(22, 45 + i * 45)}C${p(32, 36 + i * 45)} ${p(38, 38 + i * 45)} ${p(44, 45 + i * 45)}C${p(38, 52 + i * 45)} ${p(32, 54 + i * 45)} ${p(22, 45 + i * 45)}Z`;
  return d;
})();
const GLOCKE = 'M0 0C-7 -3 -9 -12 -7 -19L-13 -25L-4 -23L0 -30L4 -23L13 -25L7 -19C9 -12 7 -3 0 0Z';
/** Dieselbe Form links und rechts der Mittelachse, wie aus gefaltetem Papier */
const paar = (d, x, y, s, winkel) => [setze(d, x, y, s, winkel), setze(d, x, y, s, winkel, true)];

/** Ein Bogen Papier: unten sein Schatten, darüber die Formen; Stiele als Striche derselben Farbe */
const bogen = (farbe, formen, stiele, breite, futter = '') =>
  `<defs><g id="b"><path fill="none" stroke-width="${breite}" stroke-linecap="round" d="${stiele}"/><g stroke="none" fill-rule="evenodd">${formen.map((d) => `<path d="${d}"/>`).join('')}</g></g></defs>` +
  `<use href="#b" fill="#12041f" stroke="#12041f" opacity=".45" transform="translate(5 9)"/>${futter}<use href="#b" fill="${farbe}" stroke="${farbe}"/>`;
const mische = (a, b, t) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const LILA = ton('org-kt');
const HELL = ton('org-kt-toenung');
/** Stiele: gegeben für die linke Hälfte, rechts gespiegelt */
const stiele = (...d) => d.map((x) => x + setze(x, 0, 0, 1, 0, true)).join('');

schreibe(
  'kaati-hinten',
  KB,
  KH,
  `<path fill="${mische(LILA, '#000000', 0.42)}" d="M0 0h${KB}v${KH}H0z"/>` +
    bogen(
      mische(LILA, HELL, 0.1),
      [
        ...paar(BLATT, 84, 640, 2.7, 6),
        ...paar(BLATT, 200, 660, 2.6, -16),
        ...paar(BLATT, 40, 450, 2.1, 22),
        ...paar(BLATT, 180, 400, 2, -34),
        ...paar(BLATT, 92, 260, 1.8, 24),
        ...paar(BLATT, 236, 330, 2.1, -62),
      ],
      stiele('M180 660C150 560 96 480 40 440', 'M200 660C200 500 190 420 92 250'),
      6,
    ),
);

/** Hyazinthe: Glocken zu beiden Seiten des Stiels, oben eine Knospe */
const glocken = (x, y, n, s) => [
  ...Array.from({ length: n }, (_, i) => [
    ...paar(GLOCKE, x - 7, y - i * 18, s, -62 + i * 3),
    ...paar(GLOCKE, x + 7, y - i * 18 - 9, s, 62 - i * 3),
  ]).flat(),
  ...paar(GLOCKE, x, y - n * 18, s * 1.2, 0),
];
schreibe(
  'kaati-mitte',
  KB,
  KH,
  bogen(
    mische(LILA, HELL, 0.62),
    [
      ...paar(NELKE, 78, 372, 1.05, -16),
      ...paar(NELKE, 170, 292, 0.92, 10),
      ...glocken(110, 214, 7, 1),
      ...paar(BLATT, 150, 560, 1.15, 34),
      ...paar(BLATT, 56, 540, 1.1, -30),
    ],
    stiele('M190 660C150 560 96 480 82 374', 'M214 660C232 520 190 400 169 294', 'M150 640C160 480 118 360 110 96'),
    5,
  ),
);

schreibe(
  'kaati-vorn',
  KB,
  KH,
  bogen(
    ton('weiss'),
    [
      ...paar(BLATT, 222, 660, 1.6, -26),
      ...paar(BLATT, 120, 680, 1.45, -34),
      setze(TULPE, 240, 250, 1.45),
      ...paar(TULPE, 150, 440, 1.15, -17),
      ...paar(TULPE, 46, 570, 0.95, -24),
      setze(BLUETE, 240, 430, 1.1, 22.5),
      ...paar(GLOCKE, 233, 330, 1.1, -58),
      ...paar(GLOCKE, 233, 306, 1, -58),
    ],
    'M240 660V250' + stiele('M236 660C226 580 176 540 152 440', 'M190 680C130 640 74 640 50 570'),
    7,
    // Gold hinter dem Papier: scheint durch die Schnitte der Tulpen und der Blüte
    `<path fill="${ton('gold')}" d="${setze(KERN, 240, 250, 1.45)}${paar(KERN, 150, 440, 1.15, -17).join('')}${paar(KERN, 46, 570, 0.95, -24).join('')}"/><circle cx="240" cy="430" r="50" fill="${ton('gold')}"/>`,
  ) + `<circle cx="240" cy="430" r="11" fill="${ton('gold')}"/>`,
);
