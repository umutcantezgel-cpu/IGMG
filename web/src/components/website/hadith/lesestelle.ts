/** Letzte Lesestelle in der Hadith-Sammlung: nur auf diesem Gerät, geht nie an den Server. */
export const HADITH_STELLE = 'igmg-hadith-weiterlesen';

/** Buch, Teil des Buchs, Nummer der Quelle (Anker) und – falls die Quelle sie nennt – die Stelle im Buch */
export type HadithStelle = { buch: number; teil: number; nummer: string; hadith?: number };

/** Gespeicherten Text prüfen; Unlesbares oder Fremdes zählt wie „nichts gemerkt“. */
export function leseStelle(roh: string | null): HadithStelle | null {
  try {
    const s = roh ? (JSON.parse(roh) as Partial<HadithStelle>) : null;
    if (!s || !Number.isInteger(s.buch) || !Number.isInteger(s.teil) || s.buch! < 1 || s.teil! < 1) return null;
    if (typeof s.nummer !== 'string' || !/^\d+(\.\d+)?[a-z]?$/.test(s.nummer)) return null;
    const hadith = Number.isInteger(s.hadith) && s.hadith! > 0 ? s.hadith : undefined;
    return { buch: s.buch!, teil: s.teil!, nummer: s.nummer, hadith };
  } catch {
    return null;
  }
}
