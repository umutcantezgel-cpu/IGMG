import { zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { tagPlus } from '@/lib/lernen/termine';

/**
 * Wiederkehrende Dienste (rein, auch im Formular für die Vorschau): Aus Tag, Uhrzeit und Abstand entstehen einzelne Dienste, keine
 * Regel. Gerechnet wird in Ortszeit, deshalb bleibt 10 Uhr auch nach der Zeitumstellung 10 Uhr.
 */
export const ABSTAENDE = ['einmal', 'woche', 'zweiwochen'] as const;
export type Abstand = (typeof ABSTAENDE)[number];
const TAGE: Record<Abstand, number> = { einmal: 0, woche: 7, zweiwochen: 14 };

/** So viele Dienste entstehen höchstens auf einmal: ein halbes Jahr, Woche für Woche */
export const HOECHSTENS_IN_REIHE = 26;

export type DienstTag = { datum: string; beginn: Date; ende: Date };

/** Liegt „bis“ vor „von“, endet der Dienst am nächsten Tag (Aufräumen nach dem Nachtgebet) */
export const endetAmFolgetag = (von: string, bis: string): boolean => bis < von;

/** Beginn und Ende eines Dienstes in Ortszeit */
export function zeitraum(datum: string, von: string, bis: string): DienstTag {
  const beginn = zeitpunkt(datum, von);
  const ende = zeitpunkt(endetAmFolgetag(von, bis) ? tagPlus(datum, 1) : datum, bis);
  // In der Nacht der Zeitumstellung fehlt eine Stunde: Der Dienst behält dann wenigstens eine halbe
  return { datum, beginn, ende: ende > beginn ? ende : new Date(beginn.getTime() + 1_800_000) };
}

/** Alle Tage der Reihe; `letzter` zählt mit. Ohne Wiederholung genau ein Dienst. */
export function baueReihe(o: { datum: string; von: string; bis: string; abstand: Abstand; letzter?: string | null }): DienstTag[] {
  const reihe = [zeitraum(o.datum, o.von, o.bis)];
  const schritt = TAGE[o.abstand];
  if (!schritt || !o.letzter) return reihe;
  for (let d = tagPlus(o.datum, schritt); d <= o.letzter && reihe.length < HOECHSTENS_IN_REIHE; d = tagPlus(d, schritt))
    reihe.push(zeitraum(d, o.von, o.bis));
  return reihe;
}
