import { zeitpunkt } from './naechstes';
import type { GebetszeitTag } from './typen';

/**
 * Freitag bei den Gebetszeiten (Welle 20, D2). Die Uhrzeit der Mittagsbahn bleibt immer die gelieferte; hier steht nur, wann die
 * Bahn den Namen des Freitagsgebets trägt und welche Zeile der Öffnungszeiten danebensteht. Reine Funktionen (K-12).
 */

/** Liegt der Kalendertag „JJJJ-MM-TT“ auf einem Freitag? */
export function istFreitag(datum: string): boolean {
  return new Date(`${datum}T12:00:00Z`).getUTCDay() === 5;
}

/**
 * Die Zeile der Öffnungszeiten, die allein für den Freitag gepflegt ist. „Mo.–Fr.“ zählt nicht: Das ist die Öffnung des Hauses und
 * sagt nichts über das Freitagsgebet (M-073). Ohne eine solche Zeile gibt es keine Angabe.
 */
export function freitagsangabe<T extends { von: readonly number[]; zeiten: string }>(zeilen: readonly T[]): T | null {
  return zeilen.find((z) => z.von.length === 1 && z.von[0] === 5 && z.zeiten.trim() !== '') ?? null;
}

/**
 * Trägt die Mittagsbahn dieses Tages den Namen des Freitagsgebets? An jedem Freitag bis zum gepflegten Ende; ohne Angabe, oder wenn
 * das Ende nicht nach der Mittagszeit liegt, bis zum Nachmittagsgebet. Danach heißt sie wieder wie sonst.
 */
export function freitagGilt(tag: GebetszeitTag, jetzt: Date | null, ende?: string | null): boolean {
  if (!istFreitag(tag.datum)) return false;
  const schluss = ende && ende > tag.ogle ? ende : tag.ikindi;
  return jetzt === null || jetzt < zeitpunkt(tag.datum, schluss);
}
