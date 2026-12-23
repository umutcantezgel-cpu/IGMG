import { addiereTage, tageZwischen, wochenbeginn } from '@/lib/lernapp/ereignisse/serie';

/**
 * Wann wieder etwas zu wiederholen ist, aus den Karten auf dem Gerät gerechnet (`faellig` je Karte, `engine/fsrs`): nichts
 * geschätzt und nichts dazugedacht. Rein, ohne Intl und ohne Datenbank.
 */
export type Rundentag = { tag: string; anzahl: number; ab: string };

const zwei = (n: number) => String(n).padStart(2, '0');
/** Kalendertag am Ort des Geräts (`JJJJ-MM-TT`) */
export const ortstag = (d: Date): string => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;

/** Karten je Tag, der früheste zuerst; `ab`: Zeitpunkt der ersten Karte des Tages */
export function rundentage(karten: Iterable<{ faellig: string }>): Rundentag[] {
  const je = new Map<string, Rundentag>();
  for (const { faellig } of [...karten].sort((a, b) => Date.parse(a.faellig) - Date.parse(b.faellig))) {
    const tag = ortstag(new Date(faellig));
    const da = je.get(tag);
    if (da) da.anzahl++;
    else je.set(tag, { tag, anzahl: 1, ab: faellig });
  }
  return [...je.values()];
}

const WOCHEN = { mindestens: 3, hoechstens: 5 };

/** Volle Wochen ab Montag dieser Woche bis zum nächsten Rundentag; liegt er weiter weg, `null` (dann reicht das Datum) */
export function kalenderblatt(heute: string, naechster: string): string[] | null {
  const montag = wochenbeginn(heute);
  const wochen = Math.floor(tageZwischen(montag, naechster) / 7) + 1;
  if (wochen > WOCHEN.hoechstens) return null;
  return Array.from({ length: Math.max(WOCHEN.mindestens, wochen) * 7 }, (_, i) => addiereTage(montag, i));
}
