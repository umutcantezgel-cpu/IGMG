import type { VorratSilbe } from '@/lib/elifbe/lektionsvorrat';
import type { FormArt, UebungsArt, UebungsDaten } from '@/lib/elifbe/uebung';

/** Texte der Übungsinsel (vom Server; Platzhalter {nr}, {anzahl}, {antwort}, {name} ersetzt die Insel selbst). */
export type UebenTexte = Record<
  | 'wahl'
  | 'alle'
  | 'alleText'
  | 'frageErkennen'
  | 'frageZuordnen'
  | 'frageLesen'
  | 'frageNachspuren'
  | 'richtig'
  | 'falsch'
  | 'spurNochmal'
  | 'spurEins'
  | 'spurUeberspringen'
  | 'spurGeschafft'
  | 'weiter'
  | 'fertigTitel'
  | 'nochEineRunde'
  | 'andereUebung'
  | 'aufgabe'
  | 'sterne'
  | 'laden'
  | 'zeichenfeld',
  string
> & {
  arten: Record<UebungsArt, { titel: string; text: string }>;
  formen: Record<FormArt, string>;
  /** Abschlusstext je Zahl richtiger Antworten (Index 0 … Rundenlänge). */
  fertig: string[];
  /** Übungsblatt (Karalama); `runde`: Satz je Zahl der Buchstaben auf dem Blatt (Index 0 … 40) */
  blatt: Record<
    | 'zeile'
    | 'leer'
    | 'zeichnen'
    | 'ansehen'
    | 'voll'
    | 'erklaerung'
    | 'sichern'
    | 'drucken'
    | 'neu'
    | 'neuFrage'
    | 'neuJa'
    | 'neuNein'
    | 'bild'
    | 'fehler'
    | 'dateiname',
    string
  > & { runde: string[] };
};

/** Glyphe zum Nachspuren: Umriss, Punkte und Hauptzüge im Koordinatensystem von glyphen.json. */
export type SpurGlyphe = {
  slug: string;
  name: string;
  viewBox: string;
  /** Umriss samt Punkten [links, oben, rechts, unten]: Er bestimmt den Platz auf dem Übungsblatt */
  box: number[];
  rumpf: string;
  punkte: string[];
  zuege: { d: string; breite: number }[];
};

/** Runde zu einer Lektion (`#lektion-1`): nur ihre Silben, danach geht es zur nächsten */
export type LektionsRunde = {
  slug: string;
  /** „Lektion 1 · Fatha (Üstün)“ */
  zeile: string;
  silben: VorratSilbe[];
  danach: { href: string; knopf: string; titel?: string; zeichen?: string };
};

export type UebenDaten = UebungsDaten & { spur: SpurGlyphe[]; lektionen: LektionsRunde[] };

/** Länge einer Runde. */
export const RUNDE = 8;

/** Platzhalter `{name}` in einem Text ersetzen (ohne next-intl im Browser). */
export function fuelle(text: string, werte: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in werte ? String(werte[k]) : m));
}
