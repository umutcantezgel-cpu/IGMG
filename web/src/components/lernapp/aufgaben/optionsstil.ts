import type { CSSProperties } from 'react';

/**
 * Aussehen einer Antwort in den Radiogruppen (`Auswahl`, `Optionsgruppe`, `Wahlgruppe`): eine Platte aus demselben Holz wie
 * die Tafel (`aufgabe.css`), links bzw. oben in einem eigenen Feld der Stern mit der Ziffer (`Plattenstern`).
 */
export const OPTION =
  'holzplatte border-2 text-20 md:text-24 transition-colors duration-(--dauer-rueckmeldung) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gruen-950';

/** Stand einer Platte: offen, gewählt, nach dem Prüfen richtig, daneben (gewählt, aber falsch) oder zurückgetreten */
export type Plattenstand = 'offen' | 'gewaehlt' | 'richtig' | 'daneben' | 'still';

export function plattenstand(gewaehlt: boolean, richtig: boolean | null): Plattenstand {
  if (richtig) return 'richtig';
  if (richtig === false) return gewaehlt ? 'daneben' : 'still';
  return gewaehlt ? 'gewaehlt' : 'offen';
}

export const PLATTE: Readonly<Record<Plattenstand, string>> = {
  offen: 'platte-offen border-zypresse bg-zypresse text-weiss',
  gewaehlt: 'platte-gewaehlt border-gold bg-gold text-tinte',
  richtig: 'platte-richtig border-gruen-700 bg-gruen-700 text-weiss',
  daneben: 'platte-daneben border-fehler bg-fehler-toenung text-fehler',
  still: 'platte-still border-linie text-tinte-2',
};

/** Bühne einer Aufgabe: ab `lg` links die Tafel, rechts gleich hoch die Antworten, darunter der Knopf (`aufgabe.css`) */
export const TAFELPAAR = 'tafelpaar';

/** Länge des längsten Worts für `--wort` (aufgabe.css): Danach richtet sich die Schrift, damit kein Wort getrennt wird */
export const wortmass = (...texte: string[]): CSSProperties =>
  ({ '--wort': Math.max(3, ...texte.flatMap((t) => t.split(/[\s-]+/)).map((w) => w.normalize('NFC').length)) }) as CSSProperties;

/**
 * Vorgabe auf der Tafel: ein Zeichen oder kurzes Wort steht groß wie an der Wand, ein Satz bleibt lesbar – und nie größer, als
 * das längste Wort auf die Tafel passt (`.tafelschrift` in aufgabe.css).
 */
export const tafelschrift = (text: string) => ({
  className: `tafelschrift ${text.length <= 8 ? 'tafelschrift-gross' : text.length < 16 ? 'tafelschrift-wort' : ''} font-bold text-balance`,
  style: wortmass(text),
});
