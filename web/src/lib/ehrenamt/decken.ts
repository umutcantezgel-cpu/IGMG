import { HOECHSTENS_TELLER, type Speise, SPEISEN } from './symbole';

/**
 * Der Tisch, während die Verwaltung ihn deckt (rein, ohne Datenbank). Jeder Teller behält seine Kennung: Kommt einer dazu, bleiben die
 * anderen liegen. `runde` ist die Änderung, mit der er kam, `nr` sein Platz in der Reihe dieser Änderung (sie kommen nacheinander).
 */
export type Platz = { id: number; muendlich: boolean; runde: number; nr: number };
export type Tisch = { runde: number; plaetze: Record<Speise, readonly Platz[]> };
export type Lage = 'konto' | 'muendlich' | 'leer';

/** Vorschläge für den leeren Tisch: nur Zahlen, die man danach ändert */
export const VORSCHLAEGE = {
  klein: { datteln: 1, suppe: 1, salat: 1, warmes: 2, brot: 1, suesses: 1, getraenke: 1 },
  fruehstueck: { datteln: 1, salat: 2, warmes: 2, brot: 4, suesses: 2, obst: 2, getraenke: 3 },
  gross: { datteln: 2, suppe: 4, salat: 4, warmes: 8, brot: 4, suesses: 4, obst: 2, getraenke: 4 },
} as const satisfies Record<string, Partial<Record<Speise, number>>>;
export type Vorschlag = keyof typeof VORSCHLAEGE;

const jeSpeise = <T>(wert: (s: Speise, i: number) => T) => Object.fromEntries(SPEISEN.map((s, i) => [s, wert(s, i)])) as Record<Speise, T>;

export function tischAus(gedecke: readonly { speise: Speise; teller: number; zusagen: number; ohneKonto: number }[]): Tisch {
  return {
    runde: 0,
    plaetze: jeSpeise((s) => {
      const g = gedecke.find((x) => x.speise === s);
      return Array.from({ length: g?.teller ?? 0 }, (_, i) => ({
        id: i,
        muendlich: i >= g!.zusagen && i < g!.zusagen + g!.ohneKonto,
        runde: 0,
        nr: 0,
      }));
    }),
  };
}

/** Wer mit Konto zugesagt hat, füllt die ersten Teller, die nicht mündlich vergeben sind */
export function lagen(plaetze: readonly Platz[], zusagen: number): Lage[] {
  let konto = zusagen;
  return plaetze.map((p) => (p.muendlich ? 'muendlich' : konto-- > 0 ? 'konto' : 'leer'));
}

export const muendliche = (plaetze: readonly Platz[]) => plaetze.reduce((n, p) => n + Number(p.muendlich), 0);
/** So viele Teller müssen stehen bleiben */
export const mindestens = (plaetze: readonly Platz[], zusagen: number) => Math.min(plaetze.length, zusagen + muendliche(plaetze));

/** So viele Teller hinstellen; weg kommen nur leere, der letzte zuerst. `versatz`: so viele Takte später als der erste. */
export function stelleTeller(plaetze: readonly Platz[], ziel: number, zusagen: number, runde: number, versatz = 0): readonly Platz[] {
  const zahl = Math.max(mindestens(plaetze, zusagen), Math.min(HOECHSTENS_TELLER, ziel));
  if (zahl >= plaetze.length) {
    const ab = Math.max(-1, ...plaetze.map((p) => p.id)) + 1;
    return [
      ...plaetze,
      ...Array.from({ length: zahl - plaetze.length }, (_, i) => ({ id: ab + i, muendlich: false, runde, nr: versatz + i })),
    ];
  }
  const lage = lagen(plaetze, zusagen);
  const weg = new Set(plaetze.filter((_, i) => lage[i] === 'leer').slice(zahl - plaetze.length));
  return plaetze.filter((p) => !weg.has(p));
}

/** Ein Tipp auf einen Teller: mündlich zugesagt oder wieder frei */
export const wendeTeller = (plaetze: readonly Platz[], id: number): readonly Platz[] =>
  plaetze.map((p) => (p.id === id ? { ...p, muendlich: !p.muendlich } : p));

/** So viele mündliche Zusagen: Es füllt sich der erste leere Teller, zuerst wieder frei wird der letzte */
export function setzeMuendliche(plaetze: readonly Platz[], ziel: number, zusagen: number): readonly Platz[] {
  let neu = plaetze;
  for (;;) {
    const jetzt = muendliche(neu);
    const lage = lagen(neu, zusagen);
    const i = jetzt < ziel ? lage.indexOf('leer') : jetzt > ziel ? lage.lastIndexOf('muendlich') : -1;
    if (i < 0) return neu;
    neu = wendeTeller(neu, neu[i]!.id);
  }
}

/** Den ganzen leeren Tisch auf einmal decken; je Speise einen Takt später */
export const deckeVor = (tisch: Tisch, vorschlag: Vorschlag): Tisch => ({
  runde: tisch.runde + 1,
  plaetze: jeSpeise((s, i) =>
    stelleTeller(tisch.plaetze[s], (VORSCHLAEGE[vorschlag] as Partial<Record<Speise, number>>)[s] ?? 0, 0, tisch.runde + 1, i),
  ),
});
export const raeumeAb = (tisch: Tisch): Tisch => ({ runde: tisch.runde + 1, plaetze: jeSpeise(() => []) });
export const tellerIn = (vorschlag: Vorschlag) => Object.values(VORSCHLAEGE[vorschlag]).reduce((n, x) => n + x, 0);
