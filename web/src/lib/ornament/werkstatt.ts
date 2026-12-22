import { pfad, type Punkt, stern, zufall } from './stern';

/**
 * Fliesenwerkstatt (ADR 0055): eine Wand aus N × N Achtsternen mit je einem kleineren Stern darin und den Feldern
 * dazwischen. Reine Rechnung ohne DOM, damit Server und Browser dieselbe Wand zeichnen.
 *
 * Flächen sind fortlaufend gezählt: zuerst die Sterne, dann ihre Kerne, dann die Zwischenfelder an den Gitterecken.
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

/** Pfad einer Fläche samt Lage (`x`, `y` = Mitte). */
export function form(nr: number, innen: number): { d: string; x: number; y: number } {
  const f = flaeche(nr);
  if (f.art === 'feld') return { d: feld(innen), x: f.spalte * FLIESE, y: f.zeile * FLIESE };
  const [x, y] = [(f.spalte + 0.5) * FLIESE, (f.zeile + 0.5) * FLIESE];
  const r = FLIESE / 2;
  return { d: f.art === 'stern' ? stern(8, r, r * innen) : stern(8, r * 0.56, r * 0.56 * innen, -67.5), x, y };
}

/** Zwischenfeld: Was vier Sterne um eine Gitterecke frei lassen. */
function feld(innen: number): string {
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
  return pfad(punkte);
}

/** Wände, die immer zusammenpassen: Grund, zwei Sterne, zwei Kerne, Glanz in der Mitte (Plätze in `GLASUREN`). */
const KLAENGE = [
  [3, 1, 0, 6, 3, 6],
  [5, 2, 0, 6, 2, 6],
  [0, 3, 1, 1, 3, 7],
  [2, 0, 1, 3, 7, 6],
  [5, 6, 4, 5, 0, 7],
  [3, 0, 2, 7, 1, 6],
  [7, 0, 1, 2, 3, 6],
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

/** Wand als Text für den geteilten Link: zwei Flächen je Zeichen, davor die Zackenform in Hundertsteln. */
export function alsText(farben: readonly number[], innen: number): string {
  let text = `${Math.round(innen * 100)}.`;
  for (let i = 0; i < FLAECHEN; i += 2) text += ZEICHEN[(farben[i] ?? 0) * 8 + (farben[i + 1] ?? 0)];
  return text;
}

/** Gegenstück zu `alsText`; Unlesbares ergibt `null`. */
export function ausText(text: string): { farben: number[]; innen: number } | null {
  const m = /^(\d{2})\.([\w-]+)$/.exec(text);
  if (!m?.[1] || !m[2] || m[2].length !== FLAECHEN / 2) return null;
  const innen = Number(m[1]) / 100;
  if (innen < FORM.von || innen > FORM.bis) return null;
  return { innen, farben: [...m[2]].flatMap((z) => [ZEICHEN.indexOf(z) >> 3, ZEICHEN.indexOf(z) & 7]) };
}

/**
 * Wand als eigenständiges SVG: farbig (`farbe` löst die Glasuren auf) oder nur als Umriss zum Ausmalen. Der Rahmen hält
 * die halben Felder am Rand zusammen.
 */
export function alsSvg(farben: readonly number[], innen: number, farbe: ((g: Glasur) => string) | null, linie: string): string {
  const flaechen = Array.from({ length: FLAECHEN }, (_, nr) => nr)
    .sort((a, b) => Number(flaeche(b).art === 'feld') - Number(flaeche(a).art === 'feld') || a - b)
    .map((nr) => {
      const { d, x, y } = form(nr, innen);
      const fuellung = farbe ? farbe(GLASUREN[farben[nr] ?? 0] ?? 'papier') : 'none';
      return `<path transform="translate(${x} ${y})" d="${d}" fill="${fuellung}"/>`;
    })
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${WAND + 8} ${WAND + 8}" width="1600" height="1600">` +
    `<defs><clipPath id="w"><path d="M0 0H${WAND}V${WAND}H0z"/></clipPath></defs>` +
    `<g clip-path="url(#w)" stroke="${linie}" stroke-width="${farbe ? 2 : 1.6}" stroke-linejoin="round">${flaechen}</g>` +
    `<path d="M0 0H${WAND}V${WAND}H0z" fill="none" stroke="${linie}" stroke-width="${farbe ? 8 : 3}"/></svg>`
  );
}
