/**
 * Seekarte für „Hadsch & Umra“ im Stil der Portolankarten (Piri Reis, 1513): Küsten, Wasserlinien, ein Netz aus
 * Windstrichen zwischen 16 Punkten und Windrosen aus Sternen. Auf Mercator ist jeder feste Kurs eine Gerade – darum läuft
 * die Reiseroute auf der Seite gerade von Station zu Station. Küsten: Natural Earth 1:50 Mio. (gemeinfrei) aus
 * `world-atlas/land-50m.json`; die Datei liegt nicht im Repo (npm pack world-atlas@2.0.2).
 *
 *   node scripts/ornament/seekarte.mjs <land-50m.json>   → src/components/website/hadsch-umra/seekarte.svg
 */
import { readFileSync, writeFileSync } from 'node:fs';

const WURZEL = new URL('../../', import.meta.url);
const css = readFileSync(new URL('src/app/globals.css', WURZEL), 'utf8');
const ton = (name) => new RegExp(`--color-${name}: (#[0-9a-f]{6})`).exec(css)[1];

/* Ausschnitt; dieselben Zahlen stehen in `src/components/website/hadsch-umra/route.ts` */
const [WEST, OST, SUED, NORD] = [-26, 64, 4, 63];
const G = Math.PI / 180;
const merc = (b) => Math.log(Math.tan(Math.PI / 4 + (b * G) / 2));
const x = (l) => (l - WEST) * G * 1000;
const y = (b) => (merc(NORD) - merc(b)) * 1000;
const [B, H] = [Math.round(x(OST)), Math.round(y(SUED))];

const topo = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { scale, translate } = topo.transform;
const boegen = topo.arcs.map((a) => {
  let [px, py] = [0, 0];
  return a.map(([dx, dy]) => [(px += dx) * scale[0] + translate[0], (py += dy) * scale[1] + translate[1]]);
});
const ring = (nrn) => nrn.flatMap((n, i) => (n < 0 ? boegen[~n].toReversed() : boegen[n]).slice(i ? 1 : 0));
const vielecke = topo.objects.land.geometries.flatMap((g) => (g.type === 'Polygon' ? [g.arcs] : g.arcs)).flatMap((p) => p.map(ring));

/** Vieleck am Rechteck abschneiden (Sutherland-Hodgman), mit Rand gegen sichtbare Kanten */
const RAND = 30;
function schneide(p) {
  const seiten = [
    [0, -RAND, 1],
    [0, B + RAND, -1],
    [1, -RAND, 1],
    [1, H + RAND, -1],
  ];
  for (const [achse, wert, vz] of seiten) {
    const innen = (q) => (q[achse] - wert) * vz >= 0;
    p = p.flatMap((q, i) => {
      const v = p.at(i - 1);
      const t = (wert - v[achse]) / (q[achse] - v[achse]);
      const s = [v[0] + (q[0] - v[0]) * t, v[1] + (q[1] - v[1]) * t];
      return innen(q) ? (innen(v) ? [q] : [s, q]) : innen(v) ? [s] : [];
    });
  }
  return p;
}
function duenne(p, eps) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy);
  let [m, k] = [0, 0];
  for (let i = 1; i < p.length - 1; i++) {
    const d = l < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / l;
    if (d > m) [m, k] = [d, i];
  }
  return m <= eps ? [a, b] : [...duenne(p.slice(0, k + 1), eps).slice(0, -1), ...duenne(p.slice(k), eps)];
}
const flaeche = (p) => Math.abs(p.reduce((s, q, i) => s + p.at(i - 1)[0] * q[1] - q[0] * p.at(i - 1)[1], 0)) / 2;
const zahl = (w) => String(Math.round(w * 10) / 10);
function pfad(p) {
  let [px, py] = [0, 0];
  let d = '';
  p.forEach((q, i) => {
    const [nx, ny] = q.map((w) => Math.round(w * 10) / 10);
    const [a, b] = [zahl(i ? nx - px : nx), zahl(i ? ny - py : ny)];
    d += (i === 0 ? 'M' : i === 1 ? 'l' : a[0] === '-' ? '' : ' ') + a + (b[0] === '-' ? '' : ' ') + b;
    [px, py] = [nx, ny];
  });
  return `${d}z`;
}
const land = vielecke
  .map((r) => schneide(r.map(([l, b]) => [x(l), y(Math.max(-80, Math.min(84, b)))])))
  .filter((r) => r.length > 3 && flaeche(r) > 3)
  .map((r) => {
    const h = r.length >> 1;
    return [...duenne(r.slice(0, h + 1), 0.45).slice(0, -1), ...duenne([...r.slice(h), r[0]], 0.45).slice(0, -1)];
  })
  .filter((r) => r.length > 3)
  .map(pfad)
  .join('');

/* Windstriche: 16 Punkte auf einem Kreis um das Mittelmeer, jeder mit jedem verbunden */
const [MX, MY, R] = [x(19), y(36.5), 560];
const knoten = Array.from({ length: 16 }, (_, i) => [MX + R * Math.cos((i * 22.5 + 11.25) * G), MY + R * Math.sin((i * 22.5 + 11.25) * G)]);
const lang = ([ax, ay], [bx, by]) => {
  const l = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [((bx - ax) / l) * 1600, ((by - ay) / l) * 1600];
  return `M${zahl(ax - ux)} ${zahl(ay - uy)}L${zahl(bx + ux)} ${zahl(by + uy)}`;
};
const striche = [[], []];
for (let i = 0; i < 16; i++)
  for (let k = i + 1; k < 16; k++) striche[(k - i) % 4 === 0 || (k - i) % 8 === 0 ? 1 : 0].push(lang(knoten[i], knoten[k]));

/** Windrose: Sterne mit 16, 8 und 8 Zacken übereinander */
const stern = (n, r, innen, dreh) =>
  `M${Array.from({ length: 2 * n }, (_, i) => {
    const w = (dreh + (180 * i) / n) * G;
    return [r, innen][i % 2] === r
      ? `${zahl(r * Math.cos(w))} ${zahl(r * Math.sin(w))}`
      : `${zahl(innen * Math.cos(w))} ${zahl(innen * Math.sin(w))}`;
  }).join('L')}z`;
const [KOBALT, TUERKIS, PAPIER, GOLD, KORALLE, TIEF, SAND] = [
  'kobalt',
  'tuerkis-hell',
  'papier',
  'gold',
  'koralle',
  'gruen-950',
  'lampe',
].map(ton);
const rose = (g) =>
  `<g id="r"><circle r="62" fill="${TIEF}"/><circle r="57" fill="none" stroke="${GOLD}" stroke-width="2"/><path fill="${TUERKIS}" d="${stern(16, 52, 26, 0)}"/><path fill="${PAPIER}" d="${stern(8, 46, 18, 22.5)}"/><path fill="${KORALLE}" d="${stern(8, 54, 13, 0)}"/><circle r="9" fill="${GOLD}"/></g>`.repeat(
    g,
  );
const rosen = [
  [x(-15), y(47.5), 0.95],
  [x(17.6), y(35.6), 0.6],
  [x(61), y(16), 0.95],
  [x(-14.5), y(30.5), 0.7],
];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}"><defs>${rose(1)}<path id="l" d="${land}"/></defs><path fill="${KOBALT}" d="M0 0h${B}v${H}H0z"/>${[
  [30, 0.1],
  [18, 0.16],
  [8, 0.3],
]
  .map(([w, o]) => `<use href="#l" fill="none" stroke="${TUERKIS}" stroke-width="${w}" stroke-opacity="${o}" stroke-linejoin="round"/>`)
  .join(
    '',
  )}<use href="#l" fill="${SAND}" stroke="${TIEF}" stroke-width="1.6" stroke-linejoin="round"/><g fill="none" stroke-width=".9"><path stroke="${TUERKIS}" stroke-opacity=".55" d="${striche[0].join('')}"/><path stroke="${KORALLE}" stroke-opacity=".5" d="${striche[1].join('')}"/></g>${knoten
  .map(([kx, ky]) => `<circle cx="${zahl(kx)}" cy="${zahl(ky)}" r="4" fill="${KORALLE}"/>`)
  .join('')}${rosen.map(([a, b, s]) => `<use href="#r" transform="translate(${zahl(a)} ${zahl(b)}) scale(${s})"/>`).join('')}</svg>\n`;
writeFileSync(new URL('src/components/website/hadsch-umra/seekarte.svg', WURZEL), svg);
console.log(B, H, `${Math.round(svg.length / 1024)} kB`);
