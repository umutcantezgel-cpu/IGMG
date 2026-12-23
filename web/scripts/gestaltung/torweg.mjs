/**
 * Rechnet die Bewegung im Torweg (`src/app/gestaltung/torweg.css`) und schreibt sie zwischen die Marken am Ende der Datei.
 *
 * Tor und Fenster (`.tor-fenster`, der Türbogen als stehendes Vieleck) wachsen zusammen um die Mitte der Tür. Das Bild im Fenster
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
const bogen = [...LINKS, [0.5, 0], ...LINKS.map(([x, y]) => [1 - x, y]).reverse()];
const punkt = ([x, y], dx = 0, dy = 0) =>
  `calc(var(--tx) + ${z(x)} * var(--tb)${dx ? ` + ${z(dx, 2)}px` : ''}) calc(var(--ty) + ${z(y)} * var(--th)${dy ? ` + ${z(dy, 2)}px` : ''})`;
const vieleck = `polygon(${bogen.map((p) => punkt(p)).join(', ')})`;
/** Laibung: derselbe Bogen und ein um `STARK` engerer, dazwischen Gold */
const STARK = 2.6;
const innen = bogen.map(([x, y]) => punkt([x, y], (0.5 - x) * 2 * STARK, y === 1 ? 0 : STARK * (1.2 - 0.9 * Math.abs(0.5 - x)))).reverse();
const laibung = `polygon(${bogen.map((p) => punkt(p)).join(', ')}, ${innen.join(', ')})`;

const css = `/* prettier-ignore */
.tor-fenster { --bogen: ${vieleck}; --laibung: ${laibung}; }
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
