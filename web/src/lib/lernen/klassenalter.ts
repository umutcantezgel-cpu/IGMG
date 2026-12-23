import type { Klasse } from './schueler';

/**
 * Alter und Klasse (Welle 20, A1 und A2) – rein und klein: Diese Datei läuft auch im Browser und zieht kein `zod` nach sich
 * (deshalb nicht in `schueler.ts`). Grenzen wie im Anmeldeformular: Kindergarten 4½ bis 5, Vorbereitung 6 bis 9, Grundkurs ab 10.
 * Das Alter schlägt nur vor; anmelden kann man sein Kind für jede Klasse.
 */
export const KLASSENALTER = {
  kindergarten: [4, 5],
  vorbereitung: [6, 9],
  grundkurs: [10, 16],
} as const satisfies Record<Klasse, readonly [ab: number, bis: number]>;

/** Der Kindergarten beginnt mit 4½ Jahren */
export const KINDERGARTEN_AB_MONATEN = 54;
/** Enden des Altersreglers */
export const ALTER_VON = 4;
export const ALTER_BIS = 16;

const REIHE = Object.keys(KLASSENALTER) as Klasse[];

/** Klasse zu einem Alter in ganzen Jahren; wer älter ist als der Regler, gehört in den Grundkurs. */
export function klasseFuerAlter(jahre: number): Klasse {
  return REIHE.findLast((k) => jahre >= KLASSENALTER[k][0]) ?? 'kindergarten';
}

const DATUM = /^\d{4}-\d{2}-\d{2}$/;

/** Alter in vollen Monaten am Stichtag (beide JJJJ-MM-TT); null ohne gültiges Geburtsdatum. */
function monateAm(geburtsdatum: string | null | undefined, stichtag: string): number | null {
  if (!geburtsdatum || !DATUM.test(geburtsdatum) || !DATUM.test(stichtag)) return null;
  const [gj, gm, gt] = geburtsdatum.split('-').map(Number);
  const [sj, sm, st] = stichtag.split('-').map(Number);
  const monate = (sj - gj) * 12 + sm - gm - (st < gt ? 1 : 0);
  return monate >= 0 ? monate : null;
}

/** Alter in ganzen Jahren am Stichtag (JJJJ-MM-TT); null ohne gültiges Geburtsdatum. */
export function alterAm(geburtsdatum: string | null | undefined, stichtag: string): number | null {
  const monate = monateAm(geburtsdatum, stichtag);
  return monate === null ? null : Math.floor(monate / 12);
}

/**
 * Was zum Geburtsdatum passt. `zuJung`: noch keine 4½ Jahre, dann passt noch keine Klasse. null, solange das Datum nicht
 * vollständig ist, in der Zukunft liegt oder mehr als 18 Jahre zurück (dann meldet der Server das Feld).
 */
export function klasseFuerGeburt(
  geburtsdatum: string | undefined,
  stichtag: string,
): { klasse: Klasse; jahre: number; zuJung: boolean } | null {
  const monate = monateAm(geburtsdatum, stichtag);
  if (monate === null || monate > 18 * 12) return null;
  const jahre = Math.floor(monate / 12);
  return { klasse: klasseFuerAlter(jahre), jahre, zuJung: monate < KINDERGARTEN_AB_MONATEN };
}
