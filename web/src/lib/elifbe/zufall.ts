/**
 * Fester Zufall für Lesereihen und Aufgaben. Eigene Datei ohne Importe, damit eine Insel ihn nutzen kann, ohne das Alphabet
 * mitzuladen.
 */

/** Kleiner, fester Zufall (mulberry32): gleiche Lektion → gleiche Lesereihen, auf Server und im Browser. */
export function zufall(saat: number): () => number {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mischen<T>(liste: readonly T[], z: () => number): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(z() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}
