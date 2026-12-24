/**
 * Texte der Handbuch-Bausteine. Die Bausteine laden sie nicht selbst: Die Verwaltung reicht deutsche hinein, „Mein Bereich“ die der
 * Sprache. `{nr}` und `{anzahl}` füllt der Baustein (`setze`), damit nur Text vom Server in den Browser geht.
 */
export type Kapiteltexte = {
  hinweis: string;
  /** „Schritt {nr} im Bild zeigen“ */
  imBild: string;
  vergroessern: string;
  schliessen: string;
  /** Nur auf tr und en: Die Aufnahmen zeigen die deutsche Seite */
  bildDeutsch?: string;
};

export type Blatttexte = {
  /** Aufschrift des Bands: „So geht das“ */
  band: string;
  schliessen: string;
  groesser: string;
  kleiner: string;
  laedt: string;
  fehler: string;
  nochmal: string;
  zeigen: string;
  wegnehmen: string;
  /** „Zur Stelle springen“ */
  zurStelle: string;
  /** „{anzahl} Stellen sind markiert“, je Zahl ein Satz: 0, 1, 2 … */
  markiert: readonly string[];
  mehr: string;
  zurueck: string;
  ganzerBand: string;
  taste: string;
  entwurf: string;
  /** Nur in „Mein Bereich“: Diesen Band gibt es bisher nur auf Deutsch */
  nurDeutsch?: string;
};

export const setze = (text: string, nr: number | string) => text.replace(/\{\w+\}/, String(nr));
