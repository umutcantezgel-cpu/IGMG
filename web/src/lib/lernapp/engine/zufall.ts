/**
 * Deterministischer Zufall für die Anzeige (Mischen von Optionen, Kacheln, Paaren): gleicher Schlüssel ergibt dieselbe
 * Reihenfolge – stabil über Neuzeichnen, Neuladen und Geräte, prüfbar im Test. Kein `Math.random` im Spieler.
 */

/** 32-Bit-Hash (FNV-1a) eines Textes als Startwert. */
export function saatAus(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Zufallsfolge (mulberry32) in [0, 1). */
export function zufallAus(saat: number): () => number {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates mit festem Startwert. */
export function mische<T>(liste: readonly T[], saat: number | string): T[] {
  const z = zufallAus(typeof saat === 'string' ? saatAus(saat) : saat);
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(z() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** Indizes 0…n−1 in fester Mischung. */
const indizes = (n: number, saat: number | string): number[] =>
  mische(
    Array.from({ length: n }, (_, i) => i),
    saat,
  );

/**
 * Reihenfolge für Aufgaben, bei denen die Reihenfolge selbst die Lösung ist (Satzbau, Reihenfolge, Paare, Zuordnen,
 * Wortbank): bei mehr als einem Element nie die Ausgangsreihenfolge, sonst stünde die Lösung schon da.
 */
export function gemischteIndizes(n: number, saat: number | string): number[] {
  const m = indizes(n, saat);
  return n > 1 && m.every((x, i) => x === i) ? [...m.slice(1), m[0] as number] : m;
}

/**
 * Reihenfolge der Antworten einer Auswahlfrage: jede Lage ist gleich wahrscheinlich, auch die Ausgangsreihenfolge. Das
 * Verbot von `gemischteIndizes` verriete hier die Lösung (bei zwei Antworten stünde die erste immer an zweiter Stelle).
 */
export const auswahlIndizes = (n: number, saat: number | string): number[] => indizes(n, saat);
