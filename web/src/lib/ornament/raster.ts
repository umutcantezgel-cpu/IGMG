import { type Feld, kachelFelder, type OrnamentArt } from './geometrie';
import { pfad, type Punkt } from './stern';
import {
  type Art,
  FLIESE,
  FORM,
  mitte,
  type Netz,
  netzAcht,
  netzAus,
  type Raster,
  REIHEN,
  type Teil,
  umriss,
  WAND,
  type Zelle,
} from './werkstatt';

/**
 * Weitere Raster der Fliesenwerkstatt aus dem Bestand (`VORLAGEN`): Sterne mit zehn und zwölf Zacken. Dazu die Farben eines
 * Rasters für ein anderes und das Muster über den Rand der Wand hinaus (Hintergrundbild, Ausmalblatt). Der Browser lädt diese
 * Datei erst, wenn jemand sie braucht.
 */
const VORBILD: Record<Exclude<Raster, 'acht'>, { art: OrnamentArt; breite: number; von: number; bis: number; quadrat: boolean }> = {
  zehn: { art: 'feld36', breite: 280, von: 58, bis: 76, quadrat: false },
  zwoelf: { art: 'zwoelf34', breite: WAND / 3, von: 62, bis: 78, quadrat: true },
};
/** Größe des kleinen Sterns im großen */
const KERN = 0.5;
const M = WAND / 2;

export type Fenster = { x0: number; y0: number; x1: number; y1: number };
const GANZ: Fenster = { x0: 0, y0: 0, x1: WAND, y1: WAND };

/** Kontaktwinkel zur Stellung des Reglers: spitze Zacken = steiler Winkel */
const winkelFuer = (raster: Exclude<Raster, 'acht'>, innen: number) => {
  const { von, bis } = VORBILD[raster];
  return bis - ((innen - FORM.von) / (FORM.bis - FORM.von)) * (bis - von);
};

export const schwerpunkt = (p: readonly Punkt[]): Punkt => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
];
/**
 * Beim Zwölfstern liegt zwischen vier Sternen ein Vierzack mit vier Spitzen. In einer Akzentfarbe läse er sich als Kreuz;
 * deshalb zählt er zu den Zwischenfeldern und trägt von sich aus den Grund.
 */
const artVon = (raster: Raster, f: Feld): Art => (f.haupt ? 'stern' : f.stern && raster !== 'zwoelf' ? 'kern' : 'feld');

const kacheln = new Map<string, ReturnType<typeof kachelFelder>>();
function kachelFuer(raster: Exclude<Raster, 'acht'>, innen: number) {
  const name = `${raster} ${innen}`;
  let k = kacheln.get(name);
  if (!k) {
    if (kacheln.size > 40) kacheln.clear();
    k = kachelFelder(VORBILD[raster].art, VORBILD[raster].breite, winkelFuer(raster, innen));
    kacheln.set(name, k);
  }
  return k;
}

/** Platz einer Fläche im Raster: Feld `f` der Kachel, um `i`, `j` Kacheln verschoben */
type Platz = { f: number; i: number; j: number; innen: boolean };

/**
 * Welche Flächen in das Fenster ragen. Gerechnet wird mit der mittleren Zackenform, damit Zählung und Farben beim Schieben
 * des Reglers bleiben.
 */
function plaetze(raster: Exclude<Raster, 'acht'>, w: Fenster): Platz[] {
  const k = kachelFuer(raster, FORM.start);
  const aus: Platz[] = [];
  for (let j = Math.floor((w.y0 - M) / k.hoehe) - 1; j <= Math.ceil((w.y1 - M) / k.hoehe) + 1; j++)
    for (let i = Math.floor((w.x0 - M) / k.breite) - 1; i <= Math.ceil((w.x1 - M) / k.breite) + 1; i++)
      k.felder.forEach((feld, f) => {
        const xs = feld.p.map((q) => q[0] + i * k.breite + M);
        const ys = feld.p.map((q) => q[1] + j * k.hoehe + M);
        if (Math.max(...xs) < w.x0 + 1 || Math.min(...xs) > w.x1 - 1 || Math.max(...ys) < w.y0 + 1 || Math.min(...ys) > w.y1 - 1) return;
        aus.push({ f, i, j, innen: false });
        if (feld.haupt) aus.push({ f, i, j, innen: true });
      });
  return aus;
}

function zelle(raster: Exclude<Raster, 'acht'>, innen: number, { f, i, j, innen: kern }: Platz): Zelle {
  const k = kachelFuer(raster, innen);
  const feld = k.felder[f]!;
  const p = feld.p.map(([x, y]): Punkt => [x + i * k.breite + M, y + j * k.hoehe + M]);
  const [x, y] = schwerpunkt(p);
  if (!kern) return { art: artVon(raster, feld), x, y, p };
  return { art: 'kern', x, y, p: p.map((q): Punkt => [x + (q[0] - x) * KERN, y + (q[1] - y) * KERN]) };
}

/** Alle Flächen eines Rasters, die in das Fenster ragen – auch über die Wand hinaus; Zeichenfolge Felder, Sterne, Kerne. */
export function zellen(raster: Raster, innen: number, w: Fenster = GANZ): Zelle[] {
  const aus: Zelle[] = [];
  if (raster === 'acht') {
    const formen = { feld: umriss('feld', innen), stern: umriss('stern', innen), kern: umriss('kern', innen) };
    const spanne = (a: number, b: number) =>
      Array.from({ length: Math.ceil(b / FLIESE) - Math.floor(a / FLIESE) + 1 }, (_, i) => Math.floor(a / FLIESE) + i);
    for (const art of ['feld', 'stern', 'kern'] as const)
      for (const zeile of spanne(w.y0, w.y1))
        for (const spalte of spanne(w.x0, w.x1)) {
          const [x, y] = mitte({ art, zeile, spalte });
          if (x + FLIESE / 2 <= w.x0 || x - FLIESE / 2 >= w.x1 || y + FLIESE / 2 <= w.y0 || y - FLIESE / 2 >= w.y1) continue;
          aus.push({ art, x, y, p: formen[art].map((q): Punkt => [q[0] + x, q[1] + y]) });
        }
    return aus;
  }
  for (const platz of plaetze(raster, w)) aus.push(zelle(raster, innen, platz));
  const rang = { feld: 0, stern: 1, kern: 2 };
  return aus.sort((a, b) => rang[a.art] - rang[b.art]);
}

const netze = new Map<Raster, Netz>();

export function netzFuer(raster: Raster): Netz {
  if (raster === 'acht') return netzAcht();
  const da = netze.get(raster);
  if (da) return da;
  const orte = plaetze(raster, GANZ);
  const netz = netzAus(
    raster,
    orte.map((o) => {
      const { art, x, y } = zelle(raster, FORM.start, o);
      return { art, x, y };
    }),
    (innen) => orte.map((o): Teil => ({ d: pfad(zelle(raster, innen, o).p), x: 0, y: 0 })),
    VORBILD[raster].quadrat,
  );
  netze.set(raster, netz);
  return netz;
}

/** Über den Rand hinaus spiegelt sich die Wand. */
const falte = (x: number) => {
  const r = ((x % (2 * WAND)) + 2 * WAND) % (2 * WAND);
  return r > WAND ? 2 * WAND - r : r;
};

/** Farbe einer Wand an einem Ort: die der nächsten Fläche gleicher Art. Bei gleichem Abstand zählt die erste Glasur. */
export function farbeBei(netz: Netz, farben: readonly number[]): (art: Art, x: number, y: number) => number {
  const nach: Record<Art, { x: number; y: number; f: number }[]> = { stern: [], kern: [], feld: [] };
  netz.orte.forEach((o, nr) => nach[o.art].push({ x: o.x, y: o.y, f: farben[nr] ?? 0 }));
  return (art, x, y) => {
    const [u, v] = [falte(x), falte(y)];
    let nah = Infinity;
    let farbe = 0;
    for (const o of nach[art]) {
      const l = Math.hypot(o.x - u, o.y - v);
      if (l < nah - 0.5 || (l < nah + 0.5 && o.f < farbe)) [nah, farbe] = [Math.min(l, nah), o.f];
    }
    return farbe;
  };
}

/** Dieselbe Wand in einem anderen Raster: Farben bleiben, wo sie waren. */
export function uebertrage(farben: readonly number[], von: Raster, nach: Raster): number[] {
  if (von === nach) return [...farben];
  const bei = farbeBei(netzFuer(von), farben);
  return netzFuer(nach).orte.map((o) => bei(o.art, o.x, o.y));
}

/** Farben nach Menge, die Felder zuerst gewogen: Grund für Hintergrundbild und Vorschau der Ausmalblätter */
export function farbenNachMenge(netz: Netz, farben: readonly number[]): number[] {
  const menge = new Map<number, number>();
  netz.orte.forEach((o, nr) => {
    const f = farben[nr] ?? 0;
    menge.set(f, (menge.get(f) ?? 0) + { feld: (REIHEN * REIHEN) / 10, stern: 3, kern: 1 }[o.art]);
  });
  return [...menge].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([f]) => f);
}
