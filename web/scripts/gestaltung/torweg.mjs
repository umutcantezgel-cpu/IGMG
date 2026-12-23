/**
 * Rechnet die Bewegung im Torweg (`src/app/gestaltung/torweg.css`) und schreibt sie zwischen die Marken am Ende der Datei.
 *
 * Tor und Fenster (`.tor-fenster`, das Rechteck hinter der Türöffnung) wachsen zusammen um die Mitte der Tür. Das Bild im Fenster
 * wächst um genau so viel zurück, damit es ruhig steht. So bewegt der Browser nur Ebenen und malt beim Rollen nichts neu.
 * Der Weg zur Mitte ist kürzer als das Wachsen (`WEG`): Erst steht das Tor mitten im Bild, dann geht man hinein.
 * Zwischen zwei Stützstellen wächst das Tor gerade, das Bild also mit 1/s: Dafür steht je Abschnitt die eigene Kurve.
 *
 *   node scripts/gestaltung/torweg.mjs && pnpm exec prettier --write src/app/gestaltung/torweg.css
 */
import { readFileSync, writeFileSync } from 'node:fs';

const DATEI = new URL('../../src/app/gestaltung/torweg.css', import.meta.url);
const VON = 4;
const BIS = 88;
/** Anteil der Strecke, nach dem das Tor in der Mitte steht */
const WEG = 0.54;
const STUFEN = 16;
/** So groß wird das Tor: Der Bogen deckt dann auch sehr breite Fenster */
const GROSS = 15;
const KLEIN = 0.55;

const z = (n, k = 4) => String(+n.toFixed(k));
const weich = (u) => u * u * (3 - 2 * u);
const punkte = Array.from({ length: STUFEN + 1 }, (_, i) => {
  const u = i / STUFEN;
  const g = weich(Math.min(1, u / WEG));
  return { p: VON + (BIS - VON) * u, s: GROSS ** (u ** 1.5), g, q: g, w: KLEIN + (1 - KLEIN) * weich(u) };
});
const marke = (i) => (i === 0 ? `from, ${z(VON, 2)}%` : i === STUFEN ? `${z(BIS, 2)}%, to` : `${z(punkte[i].p, 2)}%`);

const tor = punkte.map(
  ({ s, g }, i) => `  ${marke(i)} { translate: calc(${z(g)} * (50cqw - var(--ox))) calc(${z(g)} * (52cqh - var(--oy))); scale: ${z(s)}; }`,
);
const welt = punkte.map(({ s, g, q, w }, i) => {
  const r = i < STUFEN ? punkte[i + 1].s / s : 0;
  const kurve = r ? ` animation-timing-function: cubic-bezier(0.3333, ${z(r / 3)}, 0.6667, ${z(1 - 1 / (3 * r))});` : '';
  const x = `calc(var(--ox) - var(--px) + (${z(q)} * (var(--px) + var(--mitte) - var(--ox)) - ${z(g)} * (50cqw - var(--ox))) / ${z(s)})`;
  const y = `calc(var(--oy) - 61cqh + (${z(q)} * (61cqh - var(--oy)) - ${z(g)} * (52cqh - var(--oy))) / ${z(s)})`;
  return `  ${marke(i)} { translate: ${x} ${y}; scale: ${z(w / s, 5)};${kurve} }`;
});

/** Kielbogen aus `Portal.tsx` als Vieleck in Teilen der Türöffnung, linke Hälfte von der Schwelle bis zur Spitze */
const LINKS = [
  [0, 1],
  [0, 0.368],
  [0.01037, 0.3074],
  [0.03963, 0.2535],
  [0.085, 0.2065],
  [0.1437, 0.1665],
  [0.213, 0.1336],
  [0.29, 0.108],
  [0.3417, 0.09278],
  [0.3867, 0.07716],
  [0.425, 0.0606],
  [0.4567, 0.04258],
  [0.4817, 0.02256],
];
/**
 * `--voll`: ab welchem Hundertstel der Strecke die Öffnung samt Laibung den ganzen Bildschirm deckt; danach gehen Stein, Tür und
 * Himmel aus. Gerechnet am ungünstigsten Bildschirm jeder Gruppe (Torgröße wie `--tor-e` in torweg.css), dazu `LUFT`. Breiter als
 * 2,45 : 1 deckt der Bogen nie ganz, dort bleibt alles stehen.
 */
const LUFT = 1.5;
const halb = (y) => {
  const linie = [...LINKS, [0.5, 0]];
  const i = linie.findIndex(([, b]) => b <= y);
  if (i < 0) return -1;
  if (i < 2) return 0.5;
  const [[xa, ya], [xb, yb]] = [linie[i - 1], linie[i]];
  return 0.5 - xa - ((xb - xa) * (ya - y)) / (ya - yb);
};
const deckt = (b, h) => {
  const e =
    b < 768
      ? Math.min((0.86 * b) / 480, (h - 128) / 760)
      : Math.min(Math.max(752 + Math.max(0, b - 1640) * 0.14, 0.72 * h), h - 168, 0.58 * b) / 760;
  for (let p = VON; p <= BIS; p += 0.1) {
    const i = Math.min(STUFEN - 1, Math.floor(((p - VON) / (BIS - VON)) * STUFEN));
    const [a, c] = [punkte[i], punkte[i + 1]];
    const s = a.s + ((c.s - a.s) * (p - a.p)) / (c.p - a.p);
    if (halb(0.5 - (0.52 * h) / (TUER.h * e * s)) - 5.2 / (TUER.b * e) >= b / 2 / (TUER.b * e * s)) return p;
  }
  return 200;
};
const TUER = { b: 196, h: 276 };
const GRUPPEN = [
  [
    '(max-aspect-ratio: 2.45)',
    [
      [3440, 1440],
      [3440, 1405],
      [3840, 1600],
      [2560, 1080],
    ],
  ],
  [
    '(max-aspect-ratio: 2.1)',
    [
      [2560, 1220],
      [1920, 915],
      [1536, 732],
      [1366, 651],
      [768, 1024],
      [820, 1180],
      [1024, 1366],
      [3840, 1830],
      [1024, 640],
    ],
  ],
  [
    '(width < 48rem)',
    [
      [320, 568],
      [360, 800],
      [390, 844],
      [430, 932],
      [360, 640],
      [412, 915],
      [600, 960],
      [767, 1200],
    ],
  ],
];
const voll = GRUPPEN.map(([media, liste]) => {
  const werte = liste.map(([b, h]) => [deckt(b, h), `${b}×${h}`]).sort((a, b) => b[0] - a[0]);
  console.log(media, werte.map(([p, n]) => `${n} ${z(p, 1)}`).join(', '));
  return `@media ${media} {\n  .tor-halt { --voll: ${z(Math.ceil(werte[0][0] + LUFT), 0)}; }\n}`;
});

const css = `/* prettier-ignore */
.tor-halt { --voll: 200; }
${voll.join('\n')}
/* prettier-ignore */
@keyframes torweg-tor {
${tor.join('\n')}
}
/* prettier-ignore */
@keyframes torweg-welt {
${welt.join('\n')}
}`;
const alt = readFileSync(DATEI, 'utf8');
const neu = alt.replace(/(\/\* erzeugt: scripts\/gestaltung\/torweg\.mjs \*\/\n)[\s\S]*?(\/\* Ende erzeugt \*\/)/, `$1${css}\n$2`);
if (neu === alt) console.log('Unverändert (oder Marken fehlen)');
writeFileSync(DATEI, neu);
