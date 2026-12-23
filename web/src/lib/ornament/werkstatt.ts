import { pfad, type Punkt, zufall } from './stern';

/**
 * Fliesenwerkstatt (ADR 0055): eine Wand aus N × N Achtsternen mit je einem kleineren Stern darin und den Feldern
 * dazwischen. Reine Rechnung ohne DOM, damit Server und Browser dieselbe Wand zeichnen.
 *
 * Flächen sind fortlaufend gezählt: zuerst die Sterne, dann ihre Kerne, dann die Zwischenfelder an den Gitterecken. Die
 * Raster mit zehn und zwölf Zacken rechnet `raster.ts`; der Browser lädt sie erst, wenn jemand sie wählt.
 */
export const REIHEN = 7;
const ECKEN = REIHEN + 1;
const STERNE = REIHEN * REIHEN;
export const FLAECHEN = 2 * STERNE + ECKEN * ECKEN;
/** Kantenlänge einer Fliese in Einheiten der Zeichnung */
export const FLIESE = 100;
export const WAND = REIHEN * FLIESE;

/** Glasuren in der Reihenfolge der Farbwahl; der Platz in der Liste ist die Ziffer im geteilten Link. */
export const GLASUREN = ['papier', 'tuerkis-hell', 'tuerkis', 'kobalt', 'gruen-700', 'gruen-950', 'gold', 'koralle'] as const;
export type Glasur = (typeof GLASUREN)[number];

export type Art = 'stern' | 'kern' | 'feld';
export type Flaeche = { art: Art; zeile: number; spalte: number };

/** Raster der Wand nach der Zahl der Zacken */
export const RASTER = ['acht', 'zehn', 'zwoelf'] as const;
export type Raster = (typeof RASTER)[number];
export const ZACKEN: Record<Raster, number> = { acht: 8, zehn: 10, zwoelf: 12 };
/** Flächen je Raster; Zehn und Zwölf aus `raster.ts` (Prüfung in tests/unit/fliesenwerkstatt.test.ts) */
export const ANZAHL: Record<Raster, number> = { acht: FLAECHEN, zehn: 200, zwoelf: 166 };
/** Eine Fläche in Einheiten der Wand: Umriss `p`, Mitte `x`, `y` */
export type Zelle = { art: Art; x: number; y: number; p: readonly Punkt[] };

/** Zackenform: Verhältnis von Innen- zu Außenradius. 0,54 ist der spitze Stern {8/3}, 0,77 der aus zwei Quadraten {8/2}. */
export const FORM = { von: 0.54, bis: 0.88, start: 0.765 };

export function flaeche(nr: number): Flaeche {
  if (nr < 2 * STERNE) {
    const k = nr % STERNE;
    return { art: nr < STERNE ? 'stern' : 'kern', zeile: Math.floor(k / REIHEN), spalte: k % REIHEN };
  }
  const k = nr - 2 * STERNE;
  return { art: 'feld', zeile: Math.floor(k / ECKEN), spalte: k % ECKEN };
}

export function nummer({ art, zeile, spalte }: Flaeche): number {
  if (art === 'feld') return 2 * STERNE + zeile * ECKEN + spalte;
  return (art === 'kern' ? STERNE : 0) + zeile * REIHEN + spalte;
}

/** Alle Flächen, die durch Drehen um 90° und Spiegeln der Wand auf `nr` fallen (höchstens acht). */
export function spiegelungen(nr: number): number[] {
  const f = flaeche(nr);
  const n = (f.art === 'feld' ? ECKEN : REIHEN) - 1;
  const { zeile: z, spalte: s } = f;
  const orte = [
    [z, s],
    [z, n - s],
    [n - z, s],
    [n - z, n - s],
    [s, z],
    [s, n - z],
    [n - s, z],
    [n - s, n - z],
  ];
  return [...new Set(orte.map(([zeile, spalte]) => nummer({ art: f.art, zeile, spalte })))];
}

/** Abstand einer Fläche von der Mitte in Ringen (0 = Mitte); für die Welle beim neuen Muster. */
export function ring(nr: number): number {
  const f = flaeche(nr);
  const m = (f.art === 'feld' ? ECKEN - 1 : REIHEN - 1) / 2;
  return Math.max(Math.abs(f.zeile - m), Math.abs(f.spalte - m));
}

/** Mitte einer Fläche */
export function mitte({ art, zeile, spalte }: Flaeche): Punkt {
  const halb = art === 'feld' ? 0 : 0.5;
  return [(spalte + halb) * FLIESE, (zeile + halb) * FLIESE];
}

/** Pfad einer Fläche samt Lage (`x`, `y` = Mitte). */
export function form(nr: number, innen: number): { d: string; x: number; y: number } {
  const f = flaeche(nr);
  const [x, y] = mitte(f);
  return { d: pfad(umriss(f.art, innen)), x, y };
}

/** Ecken eines Sterns um den Ursprung */
export function zacken(n: number, r: number, innen: number, dreh = -90): Punkt[] {
  return Array.from({ length: 2 * n }, (_, i): Punkt => {
    const w = ((dreh + (180 * i) / n) * Math.PI) / 180;
    const l = i % 2 ? innen : r;
    return [l * Math.cos(w), l * Math.sin(w)];
  });
}

/** Umriss einer Fläche des Achtstern-Rasters um ihre Mitte */
export function umriss(art: Art, innen: number): Punkt[] {
  const r = FLIESE / 2;
  if (art === 'feld') return feld(innen);
  return art === 'stern' ? zacken(8, r, r * innen) : zacken(8, r * 0.56, r * 0.56 * innen, -67.5);
}

/** Zwischenfeld: Was vier Sterne um eine Gitterecke frei lassen. */
function feld(innen: number): Punkt[] {
  const r = FLIESE / 2;
  const punkte: Punkt[] = [];
  for (const [mx, my, ab] of [
    [-r, -r, 0],
    [-r, r, -90],
    [r, r, 180],
    [r, -r, 90],
  ] as const) {
    for (let i = 0; i < 4; i++) {
      const w = ((ab + i * 22.5) * Math.PI) / 180;
      const l = i % 2 ? r * innen : r;
      punkte.push([mx + l * Math.cos(w), my + l * Math.sin(w)]);
    }
  }
  return punkte;
}

/**
 * Wände, die immer zusammenpassen: Grund, zwei Sterne, zwei Kerne, Glanz in der Mitte (Plätze in `GLASUREN`). Ziegelrot ist
 * nie der Grund: Rote Zwischenfelder läsen sich als Kreuze.
 */
const KLAENGE = [
  [3, 1, 0, 6, 3, 6],
  [5, 2, 0, 6, 2, 6],
  [0, 3, 1, 1, 3, 7],
  [2, 0, 1, 3, 7, 6],
  [5, 6, 4, 5, 0, 7],
  [3, 0, 2, 7, 1, 6],
  [4, 0, 1, 7, 3, 6],
  [0, 2, 4, 6, 1, 3],
  [5, 1, 3, 7, 6, 0],
  [2, 6, 0, 2, 3, 7],
] as const;

/** Muster aus einer Kennung (Wort oder Zufallszahl): gleiche Kennung, gleiche Wand. Immer spiegelgleich. */
export function musterAus(kennung: string): number[] {
  const wuerfel = zufall(kennung);
  const wahl = <T>(liste: readonly T[]): T => liste[Math.floor(wuerfel() * liste.length)] as T;
  const [grund, a, b, ka, kb, glanz] = wahl(KLAENGE);
  const ordnung = wahl(['schach', 'ringe', 'raute', 'kreuzgang'] as const);
  const rand = wuerfel() < 0.5;
  const m = (REIHEN - 1) / 2;
  return Array.from({ length: FLAECHEN }, (_, nr) => {
    const f = flaeche(nr);
    const r = ring(nr);
    if (f.art === 'feld') return rand && r > m ? b : grund;
    const [dz, ds] = [Math.abs(f.zeile - m), Math.abs(f.spalte - m)];
    const erster = {
      schach: (dz + ds) % 2 === 0,
      ringe: r % 2 === 0,
      raute: (dz + ds) % 4 < 2,
      kreuzgang: dz % 2 === 0 && ds % 2 === 0,
    }[ordnung];
    if (f.art === 'stern') return r === 0 ? glanz : erster ? a : b;
    return r === 0 ? grund : erster ? ka : kb;
  });
}

const ZEICHEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Kennbuchstabe des Rasters im geteilten Link; ohne Buchstaben ist es der Achtstern (so sahen alle früheren Links aus) */
const KUERZEL: Record<Raster, string> = { acht: '', zehn: 'z', zwoelf: 'y' };

/** Wand als Text für den geteilten Link: zwei Flächen je Zeichen, davor Raster und Zackenform in Hundertsteln. */
export function alsText(farben: readonly number[], innen: number, raster: Raster = 'acht'): string {
  let text = `${KUERZEL[raster]}${Math.round(innen * 100)}.`;
  for (let i = 0; i < farben.length; i += 2) text += ZEICHEN[(farben[i] ?? 0) * 8 + (farben[i + 1] ?? 0)];
  return text;
}

/** Gegenstück zu `alsText`; Unlesbares ergibt `null`. */
export function ausText(text: string): { raster: Raster; farben: number[]; innen: number } | null {
  const m = /^([zy]?)(\d{2})\.([\w-]+)$/.exec(text);
  const raster = RASTER.find((r) => KUERZEL[r] === m?.[1]);
  if (!m?.[2] || !m[3] || !raster || m[3].length !== Math.ceil(ANZAHL[raster] / 2)) return null;
  const innen = Number(m[2]) / 100;
  if (innen < FORM.von || innen > FORM.bis) return null;
  const farben = [...m[3]].flatMap((z) => [ZEICHEN.indexOf(z) >> 3, ZEICHEN.indexOf(z) & 7]);
  return { raster, innen, farben: farben.slice(0, ANZAHL[raster]) };
}

/** Eine Fläche fertig zum Zeichnen: Pfad und Lage */
export type Teil = { d: string; x: number; y: number };

/**
 * Alles, was die Werkstatt über ein Raster wissen muss, gezählt nach Flächen: Lage, Zeichenfolge, Spiegelbilder, Reihen für
 * die Pfeiltasten und der kleine Stern im großen.
 */
export type Netz = {
  raster: Raster;
  orte: readonly { art: Art; x: number; y: number }[];
  teile: (innen: number) => Teil[];
  folge: readonly number[];
  gespiegelt: readonly (readonly number[])[];
  reihen: readonly (readonly number[])[];
  kernIn: ReadonlyMap<number, number>;
};

const TIEFE: Record<Art, number> = { feld: 0, stern: 1, kern: 2 };

/** `quadrat`: Das Raster bleibt auch beim Drehen um 90° gleich, dann gehören bis zu acht Plätze zusammen. */
export function netzAus(raster: Raster, orte: Netz['orte'], teile: Netz['teile'], quadrat: boolean): Netz {
  const m = WAND / 2;
  const name = (art: Art, x: number, y: number) => `${art} ${Math.round(x)} ${Math.round(y)}`;
  const nach = new Map(orte.map((o, nr) => [name(o.art, o.x - m, o.y - m), nr]));
  const gespiegelt = orte.map(({ art, x, y }) => {
    const [a, b] = [x - m, y - m];
    const bilder = [a, -a].flatMap((u) => [b, -b].flatMap((v) => (quadrat ? [name(art, u, v), name(art, v, u)] : [name(art, u, v)])));
    return [...new Set(bilder.flatMap((n) => nach.get(n) ?? []))];
  });
  const kernIn = new Map<number, number>();
  orte.forEach((o, nr) => {
    const kern = o.art === 'stern' ? nach.get(name('kern', o.x - m, o.y - m)) : undefined;
    if (kern !== undefined) kernIn.set(nr, kern);
  });
  const innere = new Set(kernIn.values());
  const nachY = new Map<number, number[]>();
  orte.forEach((o, nr) => {
    if (innere.has(nr) || o.x < 0 || o.x > WAND || o.y < 0 || o.y > WAND) return;
    const y = Math.round(o.y);
    nachY.set(y, [...(nachY.get(y) ?? []), nr]);
  });
  return {
    raster,
    orte,
    teile,
    folge: orte.map((_, nr) => nr).sort((a, b) => TIEFE[orte[a]!.art] - TIEFE[orte[b]!.art] || a - b),
    gespiegelt,
    reihen: [...nachY].sort((a, b) => a[0] - b[0]).map(([, reihe]) => reihe.sort((a, b) => orte[a]!.x - orte[b]!.x)),
    kernIn,
  };
}

let acht: Netz | undefined;
/** Das Raster der Achtsterne; einmal gerechnet, erst wenn es jemand braucht */
export function netzAcht(): Netz {
  const alle = Array.from({ length: FLAECHEN }, (_, nr) => nr);
  acht ??= netzAus(
    'acht',
    alle.map((nr) => {
      const f = flaeche(nr);
      const [x, y] = mitte(f);
      return { art: f.art, x, y };
    }),
    (innen) => alle.map((nr) => form(nr, innen)),
    true,
  );
  return acht;
}

/** Wand als eigenständiges SVG; `farbe` löst die Glasuren auf. Der Rahmen hält die halben Felder am Rand zusammen. */
export function alsSvg(netz: Netz, farben: readonly number[], innen: number, farbe: (g: Glasur) => string, linie: string): string {
  const teile = netz.teile(innen);
  const flaechen = netz.folge
    .map((nr) => {
      const { d, x, y } = teile[nr]!;
      return `<path transform="translate(${x} ${y})" d="${d}" fill="${farbe(GLASUREN[farben[nr] ?? 0] ?? 'papier')}"/>`;
    })
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${WAND + 8} ${WAND + 8}" width="1600" height="1600">` +
    `<defs><clipPath id="w"><path d="M0 0H${WAND}V${WAND}H0z"/></clipPath></defs>` +
    `<g clip-path="url(#w)" stroke="${linie}" stroke-width="2" stroke-linejoin="round">${flaechen}</g>` +
    `<path d="M0 0H${WAND}V${WAND}H0z" fill="none" stroke="${linie}" stroke-width="8"/></svg>`
  );
}
