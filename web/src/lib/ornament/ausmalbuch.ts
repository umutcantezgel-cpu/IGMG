import { buendle, type Buendel, type Flaechenteil } from './buendel';
import { type Fenster, farbeBei, farbenNachMenge, netzFuer, schwerpunkt, zellen } from './raster';
import type { Punkt } from './stern';
import { FORM, type Raster, zacken } from './werkstatt';

/**
 * Ausmalbuch der Fliesenwerkstatt: Blätter aus geschlossenen Flächen in Millimetern auf A4. Dieselben Flächen tragen die
 * Linien zum Drucken und die Farben, die ein ausgewähltes Blatt auf dem Bildschirm zeigt. Keine Figuren, reine Rechnung.
 */
export const BLATT = { b: 210, h: 297 } as const;
/** Innerer Rahmen; darunter bleibt eine Zeile für den Namen, von Hand geschrieben */
const RAHMEN = { x0: 14, y0: 14, x1: 196, y1: 264 } as const;
const MX = BLATT.b / 2;
const MY = (RAHMEN.y0 + RAHMEN.y1) / 2;

export const STUFEN = ['grob', 'mittel', 'fein'] as const;
export type Stufe = (typeof STUFEN)[number];
/** Strichbreite in Millimetern */
export const STRICH: Record<Stufe, number> = { grob: 1.5, mittel: 0.9, fein: 0.5 };

export const MOTIVE = ['wand', 'zahlen', 'rosette', 'laterne', 'teppich'] as const;
export type Motiv = (typeof MOTIVE)[number];

export type Wand = { raster: Raster; innen: number; farben: readonly number[] };
export type Zahl = { x: number; y: number; groesse: number; farbe: number };
export type Malblatt = { flaechen: Buendel[]; zahlen: Zahl[]; /** Glasuren der Legende */ legende: number[] };

const je = <T>(stufe: Stufe, grob: T, mittel: T, fein: T): T => ({ grob, mittel, fein })[stufe];
const rechteck = (x0: number, y0: number, x1: number, y1: number): Punkt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const schiebe = (p: readonly Punkt[], x: number, y: number, s = 1): Punkt[] => p.map((q) => [q[0] * s + x, q[1] * s + y]);
const sternUm = (n: number, x: number, y: number, r: number, innen: number, dreh?: number) => schiebe(zacken(n, r, r * innen, dreh), x, y);

/** Schneidet ein Vieleck an einem konvexen Vieleck ab (Sutherland-Hodgman); Umlauf wie `rechteck`. */
export function beschneide(p: readonly Punkt[], an: readonly Punkt[]): Punkt[] {
  let aus: Punkt[] = [...p];
  an.forEach((a, i) => {
    const b = an[(i + 1) % an.length]!;
    const seite = (q: Punkt) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    const ein = aus;
    aus = [];
    ein.forEach((q, k) => {
      const v = ein[(k + ein.length - 1) % ein.length]!;
      const [sq, sv] = [seite(q), seite(v)];
      if (sq >= 0 !== sv >= 0) {
        const t = sv / (sv - sq);
        aus.push([v[0] + (q[0] - v[0]) * t, v[1] + (q[1] - v[1]) * t]);
      }
      if (sq >= 0) aus.push(q);
    });
  });
  return aus;
}

const drin = (p: readonly Punkt[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = [p[i]!, p[j]!];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
const abstand = (p: readonly Punkt[], x: number, y: number) =>
  Math.min(
    ...p.map((a, i) => {
      const b = p[(i + 1) % p.length]!;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
    }),
  );

/** Punkt mit dem meisten Platz ringsum, außerhalb von `loch` – dort steht die Zahl. */
export function freierPunkt(p: readonly Punkt[], loch?: readonly Punkt[]): { x: number; y: number; r: number } {
  const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
  let best = { x: xs[0] ?? 0, y: ys[0] ?? 0, r: 0 };
  const suche = (x0: number, x1: number, y0: number, y1: number) => {
    for (let i = 0; i <= 14; i++)
      for (let j = 0; j <= 14; j++) {
        const [x, y] = [x0 + ((x1 - x0) * i) / 14, y0 + ((y1 - y0) * j) / 14];
        if (!drin(p, x, y) || (loch && drin(loch, x, y))) continue;
        const r = Math.min(abstand(p, x, y), loch ? abstand(loch, x, y) : Infinity);
        if (r > best.r + 1e-6) best = { x, y, r };
      }
  };
  suche(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys));
  const s = (Math.max(...xs) - Math.min(...xs)) / 14;
  suche(best.x - s, best.x + s, best.y - s, best.y + s);
  return best;
}

/** Wellen, in denen ein ausgewähltes Blatt Farbe annimmt: von der Mitte nach außen */
const welle = (x: number, y: number) => Math.min(9, Math.floor(Math.hypot(x - MX, y - MY) / 16));
const mitWelle = (teile: readonly Flaechenteil[]): Flaechenteil[] =>
  teile.flatMap((t) => (t.p.length < 3 ? [] : [{ ...t, welle: welle(...schwerpunkt(t.p)) }]));

/** Muster der Wand in einem Vieleck des Blatts, `breite` Einheiten der Wand auf die Breite der Form. */
function gefuellt(
  w: Wand,
  form: readonly Punkt[],
  breite: number,
  mitteWand: Punkt = [350, 350],
): { p: Punkt[]; farbe: number; lage: number }[] {
  const [xs, ys] = [form.map((q) => q[0]), form.map((q) => q[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = (x1 - x0) / breite;
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const fenster: Fenster = {
    x0: mitteWand[0] - breite / 2,
    x1: mitteWand[0] + breite / 2,
    y0: mitteWand[1] - (y1 - y0) / s / 2,
    y1: mitteWand[1] + (y1 - y0) / s / 2,
  };
  const bei = farbeBei(netzFuer(w.raster), w.farben);
  const lage = { feld: 1, stern: 2, kern: 3 };
  return zellen(w.raster, w.innen, fenster).map((z) => ({
    p: beschneide(
      z.p.map((q): Punkt => [mx + (q[0] - mitteWand[0]) * s, my + (q[1] - mitteWand[1]) * s]),
      form,
    ),
    farbe: bei(z.art, z.x, z.y),
    lage: lage[z.art],
  }));
}

/** Doppelter Rahmen um das Bild */
const rahmen = (farbe: number): Flaechenteil[] => [
  { p: rechteck(RAHMEN.x0 - 4, RAHMEN.y0 - 4, RAHMEN.x1 + 4, RAHMEN.y1 + 4), farbe, lage: 0, welle: 9 },
];

/** Farben der Vorschau aus der eigenen Wand, mit Papier dazwischen und immer fünf an der Zahl */
export function palette(w: Wand): [number, number, number, number, number] {
  const eigene = farbenNachMenge(netzFuer(w.raster), w.farben);
  const f = [...new Set([...eigene, 3, 1, 6, 7, 2])];
  return [f[0]!, f[1]!, f[2]!, f[3]!, f[4]!];
}

function fertig(teile: readonly Flaechenteil[], zahlen: Zahl[] = [], legende: number[] = []): Malblatt {
  return { flaechen: buendle(mitWelle(teile)), zahlen, legende };
}

const FLIESEN: Record<Stufe, number> = { grob: 300, mittel: 500, fein: 700 };

function wandblatt(w: Wand, stufe: Stufe): Malblatt {
  return fertig([...rahmen(palette(w)[1]), ...gefuellt(w, rechteck(RAHMEN.x0, RAHMEN.y0, RAHMEN.x1, RAHMEN.y1), FLIESEN[stufe])]);
}

/** Malen nach Zahlen: dieselbe Wand, jede Fläche trägt die Nummer ihrer Glasur. */
function zahlenblatt(w: Wand, stufe: Stufe): Malblatt {
  const form = rechteck(RAHMEN.x0, RAHMEN.y0, RAHMEN.x1, 234);
  const teile = gefuellt(w, form, FLIESEN[stufe]).filter((t) => t.p.length > 2);
  const legende = [...new Set(teile.map((t) => t.farbe))].sort((a, b) => a - b);
  const zahlen = teile.flatMap((t): Zahl[] => {
    const m = schwerpunkt(t.p);
    const kern =
      t.lage === 2 ? teile.find((k) => k.lage === 3 && Math.hypot(schwerpunkt(k.p)[0] - m[0], schwerpunkt(k.p)[1] - m[1]) < 4) : null;
    const { x, y, r } = freierPunkt(t.p, kern?.p);
    return r < 1.5 ? [] : [{ x, y, groesse: Math.min(je(stufe, 8, 6.5, 5), r * 1.55), farbe: t.farbe }];
  });
  return fertig(
    [{ p: rechteck(RAHMEN.x0 - 4, RAHMEN.y0 - 4, RAHMEN.x1 + 4, 238), farbe: palette(w)[1], lage: 0 }, ...teile],
    zahlen,
    legende,
  );
}

/**
 * Rosette aus n Sehnen mit Schrittweite k: Die Schnittpunkte liegen auf Ringen, zwischen ihnen stehen Drachen. Von der
 * Mitte nach außen: Vieleck, dann k − 1 Ringe.
 */
export function rosette(n: number, k: number, r: number, x: number, y: number, dreh = -90): { p: Punkt[]; ring: number }[] {
  const g = Math.PI / n;
  const d = r * Math.cos(k * g);
  const radius = (j: number) => d / Math.cos(j * g);
  const ort = (j: number, w: number): Punkt => [
    x + radius(j) * Math.cos((dreh * Math.PI) / 180 + w * g),
    y + radius(j) * Math.sin((dreh * Math.PI) / 180 + w * g),
  ];
  const aus: { p: Punkt[]; ring: number }[] = [{ p: Array.from({ length: n }, (_, i) => ort(1, 2 * i + ((k + 1) % 2))), ring: 0 }];
  for (let j = 1; j < k; j++)
    for (let i = 0; i < n; i++) {
      // Spitzen des äußersten Rings zeigen nach oben (w = 0); jeder Ring steht um einen halben Schritt versetzt
      const w = 2 * i + ((k - j - 1) % 2);
      aus.push({ p: [ort(j - 1, w), ort(j, w - 1), ort(j + 1, w), ort(j, w + 1)], ring: j });
    }
  return aus;
}

/** Kreis als Vieleck, damit er sich wie alles andere beschneiden und bündeln lässt */
const kreis = (x: number, y: number, r: number, n = 40): Punkt[] =>
  Array.from({ length: n }, (_, i): Punkt => [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]);
/** Kranz aus `n` runden Blütenblättern zwischen zwei Radien */
const bluetenblatt = (x: number, y: number, r0: number, r1: number, n: number, i: number, rund = 1): Punkt[] => {
  const breite = Math.PI / n;
  const w0 = 2 * i * breite - Math.PI / 2;
  const ort = (r: number, w: number): Punkt => [x + r * Math.cos(w0 + w), y + r * Math.sin(w0 + w)];
  const bogen = Array.from({ length: 12 * rund + 1 }, (_, k): Punkt => {
    const v = (k / (6 * rund) - 1) * 0.98;
    return ort(r0 + (r1 - r0) * Math.sqrt(1 - v * v * 0.92), v * breite);
  });
  return [ort(r0, -breite * 0.98), ...bogen, ort(r0, breite * 0.98)];
};

/** Blütenkranz, Scheibe, Sternrosette und ein Stern als Mitte, beschnitten an `innen`; `rund` glättet große Bögen */
const kranzrosette =
  ([grund, a, b, c, e]: ReturnType<typeof palette>, innen: readonly Punkt[], rund = 1) =>
  (n: number, k: number, r: number, x: number, y: number, kranz: number): Flaechenteil[] => {
    const farben = [e, b, a, c, b, a, e, b, a];
    const scheibe = r * (1 - kranz);
    const teil = (p: readonly Punkt[], farbe: number, lage: number) => ({ p: beschneide(p, innen), farbe, lage });
    return [
      ...Array.from({ length: n }, (_, i) => teil(bluetenblatt(x, y, scheibe, r, n, i, rund), i % 2 ? a : b, 2)),
      ...(kranz > 0.25
        ? Array.from({ length: n }, (_, i) =>
            teil(bluetenblatt(x, y, scheibe, scheibe + (r - scheibe) * 0.55, n, i, rund), i % 2 ? e : c, 3),
          )
        : []),
      teil(kreis(x, y, scheibe, 72 * rund), grund, 4),
      ...rosette(n, k, scheibe, x, y).map((t) => teil(t.p, farben[t.ring] ?? a, 5)),
      teil(sternUm(n, x, y, scheibe * Math.cos((k * Math.PI) / n) * 0.86, 0.66), grund, 6),
      teil(kreis(x, y, scheibe * Math.cos((k * Math.PI) / n) * 0.34, 32 * rund), a, 7),
    ];
  };

/** Wie der Deckel einer alten Handschrift: Rosette in der Mitte, kleine darüber und darunter, Viertel in den Ecken */
function rosettenblatt(w: Wand, stufe: Stufe): Malblatt {
  const farben = palette(w);
  const [grund, , b, c, e] = farben;
  const innen = rechteck(RAHMEN.x0, RAHMEN.y0, RAHMEN.x1, RAHMEN.y1);
  const setze = kranzrosette(farben, innen);
  const [gn, gk] = je(stufe, [8, 2], [16, 5], [20, 7]);
  const [kn, kk] = je(stufe, [8, 2], [12, 4], [16, 5]);
  const ecken = [RAHMEN.x0, RAHMEN.x1].flatMap((x) => [RAHMEN.y0, RAHMEN.y1].map((y) => [x, y] as const));
  return fertig([
    ...rahmen(c),
    { p: innen, farbe: grund, lage: 1 },
    ...setze(gn, gk, 86, MX, MY, 0.27),
    ...ecken.flatMap(([x, y]) => setze(kn, kk, 44, x, y, 0.2)),
    ...[RAHMEN.y0 + 19, RAHMEN.y1 - 19].flatMap((y) =>
      stufe === 'grob'
        ? [15, 8].map((r, i) => ({ p: sternUm(8, MX, y, r, 0.66), farbe: i ? e : b, lage: 2 + i }))
        : setze(8, 2, 15, MX, y, 0.2),
    ),
  ]);
}

const trapez = (y0: number, b0: number, y1: number, b1: number, x = MX): Punkt[] => [
  [x - b0 / 2, y0],
  [x + b0 / 2, y0],
  [x + b1 / 2, y1],
  [x - b1 / 2, y1],
];
/** Trapez in `n` Streifen */
const streifen = (y0: number, b0: number, y1: number, b1: number, n: number): Punkt[][] =>
  Array.from({ length: n }, (_, i): Punkt[] => {
    const x = (b: number, j: number) => MX - b / 2 + (b * j) / n;
    return [
      [x(b0, i), y0],
      [x(b0, i + 1), y0],
      [x(b1, i + 1), y1],
      [x(b1, i), y1],
    ];
  });

/** Hängende Laterne: Ring, Dach in Stufen, drei Scheiben mit dem eigenen Muster, Fuß und Quasten */
function laternenblatt(w: Wand, stufe: Stufe): Malblatt {
  const [grund, a, b, c, e] = palette(w);
  const teile: Flaechenteil[] = [...rahmen(c), { p: rechteck(RAHMEN.x0, RAHMEN.y0, RAHMEN.x1, RAHMEN.y1), farbe: grund, lage: 0 }];
  const setze = (p: Punkt[], farbe: number, lage = 1) => teile.push({ p, farbe, lage });
  const wechsel = (n: number, x: number, y: number) => [x, y][n % 2]!;
  // Aufhängung
  for (const [y, r] of [
    [19, 4.5],
    [28, 4.5],
    [38, 6.5],
  ] as const) {
    setze(kreis(MX, y, r), e);
    setze(kreis(MX, y, r * 0.5), grund, 2);
  }
  setze(trapez(44, 14, 52, 22), a);
  const n = je(stufe, 3, 6, 9);
  streifen(52, 22, 76, 74, n).forEach((p, i) => setze(p, wechsel(i, b, c)));
  setze(trapez(76, 82, 83, 82), e);
  streifen(83, 74, 98, 116, n).forEach((p, i) => setze(p, wechsel(i, a, b)));
  // Kranz über den Scheiben
  const kranz = (y: number, h: number, breite: number, zahl: number) => {
    setze(trapez(y, breite, y + h, breite), e);
    const schritt = breite / zahl;
    for (let i = 0; i < zahl; i++) setze(sternUm(8, MX - breite / 2 + (i + 0.5) * schritt, y + h / 2, h * 0.36, 0.62), a, 2);
  };
  kranz(98, 15, 124, je(stufe, 5, 7, 9));
  // Drei Scheiben: die mittlere breit, die äußeren von der Seite gesehen
  const [oben, unten] = [113, 205];
  const ganz: Punkt[] = trapez(oben, 124, unten, 108);
  setze(ganz, c);
  const spalten = [
    [-0.47, -0.24],
    [-0.21, 0.21],
    [0.24, 0.47],
  ] as const;
  const breite = je(stufe, 100, 200, 300) * (w.raster === 'acht' ? 1 : 1.6);
  spalten.forEach(([l, r], i) => {
    const form: Punkt[] = [
      [MX + l * 124, oben + 5],
      [MX + r * 124, oben + 5],
      [MX + r * 108, unten - 5],
      [MX + l * 108, unten - 5],
    ];
    setze(form, b, 1);
    for (const t of gefuellt(w, form, i === 1 ? breite : breite * 0.55)) teile.push({ ...t, lage: t.lage + 1 });
  });
  kranz(205, 15, 116, je(stufe, 5, 7, 9));
  streifen(220, 104, 234, 52, n).forEach((p, i) => setze(p, wechsel(i, b, a)));
  setze(trapez(234, 40, 240, 40), e);
  // Quasten
  for (const [x, l] of [
    [-13, 11],
    [0, 16],
    [13, 11],
  ] as const)
    setze(
      [
        [MX + x - 1.5, 240],
        [MX + x + 1.5, 240],
        [MX + x + 4, 240 + l],
        [MX + x, 240 + l + 4],
        [MX + x - 4, 240 + l],
      ],
      wechsel(x === 0 ? 0 : 1, c, a),
    );
  // Sterne hängen an Fäden zu beiden Seiten
  const faeden: readonly (readonly [x: number, r: number, y: readonly number[]])[] = je(
    stufe,
    [[33, 15, [60]]],
    [[30, 10, [52, 116, 180, 236]]],
    [
      [23, 6.5, [44, 100, 156, 212]],
      [37, 6.5, [72, 128, 184, 240]],
    ],
  );
  for (const [x, r, ys] of faeden)
    for (const mx of [x, BLATT.b - x]) {
      setze(rechteck(mx - 0.01, RAHMEN.y0, mx + 0.01, Math.max(...ys)), a);
      ys.forEach((y, i) => {
        setze(sternUm(8, mx, y, r, 0.66), wechsel(i, a, b), 2);
        setze(sternUm(8, mx, y, r * 0.5, 0.66, -67.5), e, 3);
      });
    }
  return fertig(teile);
}

/** Raute mit Treppenkanten, wie sie beim Knüpfen entsteht; mindestens fünf Stufen, sonst läse sie sich als Kreuz */
export function treppe(x: number, y: number, b: number, h: number, stufen: number): Punkt[] {
  const viertel: Punkt[] = [];
  for (let i = 0; i < stufen; i++) {
    const [u0, u1] = [(b / 2) * ((i + 1) / stufen), (h / 2) * (1 - i / stufen)];
    viertel.push([(b / 2) * (i / stufen) + (i === 0 ? b / stufen / 4 : 0), -u1], [u0, -u1]);
    if (i === 0) viertel[0] = [0, -u1];
  }
  viertel.push([b / 2, 0]);
  const rechtsUnten = viertel
    .slice(0, -1)
    .map(([u, v]): Punkt => [u, -v])
    .reverse();
  const rechts = [...viertel, ...rechtsUnten];
  const links = rechts.map(([u, v]): Punkt => [-u, v]).reverse();
  return [...rechts, ...links].map(([u, v]): Punkt => [x + u, y + v]);
}

const raute = (x: number, y: number, b: number, h: number): Punkt[] => [
  [x, y - h / 2],
  [x + b / 2, y],
  [x, y + h / 2],
  [x - b / 2, y],
];

/** Teppich mit Fransen: Zickzackband, Sternband und gestufte Rauten im Feld */
function teppichblatt(w: Wand, stufe: Stufe): Malblatt {
  const [grund, a, b, c, e] = palette(w);
  const [x0, x1, y0, y1] = [22, 188, 22, 258];
  const teile: Flaechenteil[] = [];
  const setze = (p: Punkt[], farbe: number, lage = 1) => teile.push({ p, farbe, lage });
  const fransen = je(stufe, 14, 26, 42);
  const f = (x1 - x0) / fransen;
  for (let i = 0; i < fransen; i++)
    for (const [von, bis] of [
      [y0, y0 - 11],
      [y1, y1 + 11],
    ] as const)
      setze(
        [
          [x0 + (i + 0.15) * f, von],
          [x0 + (i + 0.85) * f, von],
          [x0 + (i + 0.65) * f, bis],
          [x0 + (i + 0.35) * f, bis],
        ],
        i % 2 ? a : e,
      );
  // Rand aus Dreiecken: `t` tief, ringsum mit ganzen Zacken
  const t = je(stufe, 13, 10, 8);
  setze(rechteck(x0, y0, x1, y1), a, 1);
  const zick = (von: Punkt, bis: Punkt, nachInnen: Punkt, zahl: number) => {
    const [dx, dy] = [(bis[0] - von[0]) / zahl, (bis[1] - von[1]) / zahl];
    for (let i = 0; i < zahl; i++) {
      const p: Punkt = [von[0] + dx * i, von[1] + dy * i];
      setze([p, [p[0] + dx, p[1] + dy], [p[0] + dx / 2 + nachInnen[0] * t, p[1] + dy / 2 + nachInnen[1] * t]], i % 2 ? c : e, 2);
    }
  };
  const [zx, zy] = je(stufe, [7, 11], [13, 19], [19, 27]);
  zick([x0 + t, y0], [x1 - t, y0], [0, 1], zx);
  zick([x0 + t, y1], [x1 - t, y1], [0, -1], zx);
  zick([x0, y0 + t], [x0, y1 - t], [1, 0], zy);
  zick([x1, y0 + t], [x1, y1 - t], [-1, 0], zy);
  // Band aus Sternen in Feldern
  const s = je(stufe, 22, 16, 11.5);
  const [ix0, ix1, iy0, iy1] = [x0 + t, x1 - t, y0 + t, y1 - t];
  const [nx, ny] = [Math.round((ix1 - ix0) / s), Math.round((iy1 - iy0) / s)];
  const [kx, ky] = [(ix1 - ix0) / nx, (iy1 - iy0) / ny];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      if (i > 0 && i < nx - 1 && j > 0 && j < ny - 1) continue;
      const [x, y] = [ix0 + i * kx, iy0 + j * ky];
      setze(rechteck(x, y, x + kx, y + ky), (i + j) % 2 ? b : grund, 2);
      if ((i + j) % 2) setze(sternUm(8, x + kx / 2, y + ky / 2, Math.min(kx, ky) * 0.4, 0.62), e, 3);
      else setze(raute(x + kx / 2, y + ky / 2, kx * 0.66, ky * 0.66), a, 3);
    }
  // Feld: gestufte Rauten, ineinander
  const [fx0, fx1, fy0, fy1] = [ix0 + kx, ix1 - kx, iy0 + ky, iy1 - ky];
  const feld = rechteck(fx0, fy0, fx1, fy1);
  setze(feld, grund, 3);
  const [mx, my] = je(stufe, [1, 2], [2, 3], [3, 5]);
  const [bx, by] = [(fx1 - fx0) / mx, (fy1 - fy0) / my];
  const ringe = je(stufe, [0.94, 0.6], [0.94, 0.7, 0.45], [0.94, 0.7, 0.45]);
  for (let i = 0; i < mx; i++)
    for (let j = 0; j < my; j++) {
      const [x, y] = [fx0 + (i + 0.5) * bx, fy0 + (j + 0.5) * by];
      ringe.forEach((g, r) =>
        setze(
          treppe(x, y, bx * g, by * g, je(stufe, 5, 6, 6)),
          [
            [b, a],
            [e, c],
            [a, b],
          ][r]![(i + j) % 2]!,
          4 + r,
        ),
      );
      setze(sternUm(8, x, y, Math.min(bx, by) * je(stufe, 0.17, 0.13, 0.13), 0.62), (i + j) % 2 ? e : grund, 8);
    }
  // Zwischen den Rauten
  for (let i = 0; i <= mx; i++)
    for (let j = 0; j <= my; j++) {
      const [x, y] = [fx0 + i * bx, fy0 + j * by];
      setze(beschneide(raute(x, y, bx * 0.42, by * 0.42), feld), c, 4);
      setze(beschneide(raute(x, y, bx * 0.2, by * 0.2), feld), e, 5);
    }
  return fertig(teile);
}

export function malblatt(motiv: Motiv, w: Wand, stufe: Stufe): Malblatt {
  return { wand: wandblatt, zahlen: zahlenblatt, rosette: rosettenblatt, laterne: laternenblatt, teppich: teppichblatt }[motiv](w, stufe);
}

/** Feld, in dem der Buchstabe steht; darunter Name und Schreibzeile */
export const BUCHSTABENFELD = { x: MX, y: 112, r: 74 } as const;

/** Blatt eines Buchstabens ohne ihn selbst: Sternfliesen ringsum, in der Mitte ein leerer Stern */
export function buchstabenblatt(w: Wand, stufe: Stufe): Malblatt {
  const [, , , c, e] = palette(w);
  const { x, y, r } = BUCHSTABENFELD;
  const form = rechteck(RAHMEN.x0, RAHMEN.y0, RAHMEN.x1, 210);
  return fertig([
    { p: rechteck(RAHMEN.x0 - 4, RAHMEN.y0 - 4, RAHMEN.x1 + 4, 214), farbe: c, lage: 0 },
    ...gefuellt({ ...w, innen: w.raster === 'acht' ? 0.66 : FORM.start }, form, je(stufe, 300, 500, 700)),
    { p: sternUm(8, x, y, r * 1.12, 0.78), farbe: e, lage: 6 },
    { p: sternUm(8, x, y, r * 1.12 - 5, 0.78), farbe: 0, lage: 7 },
  ]);
}

/* ---------- Klassenwand: ein Bild auf vielen Blättern ---------- */
export const KLASSEN = [12, 24, 48] as const;
export type Klasse = (typeof KLASSEN)[number];
export const KLASSENRASTER: Record<Klasse, { spalten: number; reihen: number }> = {
  12: { spalten: 4, reihen: 3 },
  24: { spalten: 6, reihen: 4 },
  48: { spalten: 8, reihen: 6 },
};
/** Ausschnitt eines Blatts nach dem Schneiden, sein Platz auf A4 und der Streifen, der unter das Nachbarblatt kommt (mm) */
export const KLASSENBLATT = { x: 12, y: 12, b: 180, h: 250, kleben: 5 } as const;
/** Ein Blatt der Wand: Platz und die Flächen, die es berühren – alle in Millimetern der ganzen Wand */
export type Wandblatt = { nr: number; spalte: number; reihe: number; flaechen: Buendel[] };

/** Das ganze Bild: Sternband, die eigene Wand als Feld, eine große Rosette in der Mitte und Viertel in den Ecken */
function klassenbild(w: Wand, klasse: Klasse, stufe: Stufe): Flaechenteil[] {
  const farben = palette(w);
  const [grund, a, b, c, e] = farben;
  const { spalten, reihen } = KLASSENRASTER[klasse];
  const [breite, hoehe] = [spalten * KLASSENBLATT.b, reihen * KLASSENBLATT.h];
  const teile: Flaechenteil[] = [{ p: rechteck(0, 0, breite, hoehe), farbe: c, lage: 0 }];
  // Band: ungerade Zahl an Feldern je Seite, damit in jeder Ecke ein Stern steht
  const ungerade = (l: number) => 2 * Math.round(l / 45 / 2 - 0.5) + 1;
  const [nx, ny] = [ungerade(breite), ungerade(hoehe)];
  const [kx, ky] = [breite / nx, hoehe / ny];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      if (i > 0 && i < nx - 1 && j > 0 && j < ny - 1) continue;
      const [x, y] = [(i + 0.5) * kx, (j + 0.5) * ky];
      const steht = (i + j) % 2 === 0;
      teile.push(
        { p: rechteck(i * kx, j * ky, (i + 1) * kx, (j + 1) * ky), farbe: steht ? b : grund, lage: 1 },
        steht
          ? { p: sternUm(8, x, y, Math.min(kx, ky) * 0.42, 0.66), farbe: e, lage: 2 }
          : { p: raute(x, y, kx * 0.62, ky * 0.62), farbe: a, lage: 2 },
      );
    }
  const feld = rechteck(kx, ky, breite - kx, hoehe - ky);
  const [fb, fh] = [breite - 2 * kx, hoehe - 2 * ky];
  for (const t of gefuellt(w, feld, (fb / je(stufe, 120, 90, 60)) * 100)) teile.push({ ...t, lage: t.lage + 2 });
  const setze = (n: number, k: number, r: number, x: number, y: number, lage = 6): Flaechenteil[] => [
    { p: beschneide(kreis(x, y, r * 1.05, 288), feld), farbe: b, lage },
    ...kranzrosette(farben, feld, 3)(n, k, r, x, y, 0.27).map((t) => ({ ...t, lage: (t.lage ?? 0) + lage })),
  ];
  const [n, k] = ({ 12: [16, 5], 24: [20, 6], 48: [24, 8] } as const)[klasse];
  const klein = Math.min(fb, fh);
  teile.push(...setze(n, k, klein * 0.37, breite / 2, hoehe / 2), ...setze(12, 4, klein * 0.085, breite / 2, hoehe / 2, 14));
  for (const x of [kx, breite - kx]) for (const y of [ky, hoehe - ky]) teile.push(...setze(16, 5, klein * 0.22, x, y));
  return teile;
}

/**
 * Klassenwand: dasselbe Bild, auf 12, 24 oder 48 Blätter verteilt. Jedes Blatt bekommt die unzerschnittenen Flächen, die es
 * samt Klebestreifen berühren, in den Koordinaten der ganzen Wand; geschnitten wird erst durch den Ausschnitt (`viewBox`).
 */
export function klassenwand(w: Wand, klasse: Klasse, stufe: Stufe): Wandblatt[] {
  const { spalten } = KLASSENRASTER[klasse];
  const { b, h, kleben } = KLASSENBLATT;
  const teile = klassenbild(w, klasse, stufe).flatMap((t) => {
    if (t.p.length < 3) return [];
    const [xs, ys] = [t.p.map((q) => q[0]), t.p.map((q) => q[1])];
    return [{ t, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }];
  });
  return Array.from({ length: klasse }, (_, i) => {
    const [spalte, reihe] = [i % spalten, Math.floor(i / spalten)];
    const [x, y] = [spalte * b, reihe * h];
    // Rand von 2 mm: Auch der Strich einer Fläche, die nebenan endet, gehört noch dazu
    const da = teile.filter((q) => q.x1 >= x - 2 && q.x0 <= x + b + kleben + 2 && q.y1 >= y - 2 && q.y0 <= y + h + kleben + 2);
    return { nr: i + 1, spalte, reihe, flaechen: buendle(da.map((q) => q.t)) };
  });
}
