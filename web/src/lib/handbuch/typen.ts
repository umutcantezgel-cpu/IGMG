/**
 * Form der Bände, die `scripts/handbuch/bauen.mjs` aus `docs/handbuch/*.md` baut (`buecher*.generated.json`), und der Aufnahmen
 * aus `scripts/handbuch/aufnehmen.mjs` (`aufnahmen.generated.json`). Reine Typen: Server und Browser teilen sie.
 */

/** Ein Stück einer Zeile: Text, `Taste oder Adresse`, **fett** oder [Text](Ziel) */
export type Stueck = string | { taste: string } | { fett: Zeile } | { ziel: string; text: Zeile };
export type Zeile = readonly Stueck[];

export type Liste = { art: 'liste'; nummern: boolean; beginn?: number; punkte: readonly { text: Zeile; unter?: Liste }[] };
export type Tabelle = { art: 'tabelle'; kopf: readonly Zeile[]; zeilen: readonly (readonly Zeile[])[] };
export type Bildstelle = { art: 'bild'; bild: string; alt: string };
export type Block = { art: 'absatz' | 'hinweis'; text: Zeile } | Liste | Tabelle | Bildstelle;

export type Abschnitt = { titel: string; anker: string; bloecke: readonly Block[] };
export type Kapitel = Abschnitt & { abschnitte: readonly Abschnitt[] };

/** Wo der Band im Regal liegt; `beide` heißt Verwaltung und „Mein Bereich“ */
export type Bereich = 'verwaltung' | 'mein-bereich';
export type Band = {
  band: string;
  bereich: Bereich | 'beide';
  /** Rollen, für die er geschrieben ist */
  fuer: readonly string[];
  kurz: string;
  stand: string;
  /** Übersetzung, die noch niemand aus der Gemeinde gelesen hat */
  entwurf?: true;
  /** Steht nicht in der Quelle: In dieser Sprache fehlt der Band noch, es kommt der deutsche (`buecher.ts`) */
  nurDeutsch?: true;
  titel: string;
  vorspann: readonly Block[];
  kapitel: readonly Kapitel[];
};

export type Aufnahme = {
  breite: number;
  hoehe: number;
  telefon?: true;
  /** Lage der Ziffern in Prozent: [links, oben] */
  marken: readonly (readonly [number, number])[];
  /** Seite, von der das Bild stammt */
  pfad: string;
  /** Marken, wie die Seite sie selbst sucht: CSS oder `role=…[name="…"]` */
  ziele: readonly string[];
};
export type Aufnahmen = Readonly<Record<string, Aufnahme>>;

/** Eine Zeile im Verzeichnis: genug, um darin zu suchen, ohne die Bände zu laden */
export type Eintrag = {
  band: string;
  bandtitel: string;
  anker: string;
  titel: string;
  /** Titel des Kapitels, wenn der Eintrag ein Abschnitt darin ist */
  kapitel?: string;
  /** Wörter, die im Text hervorgehoben sind (Knöpfe, Felder), dann alle übrigen */
  fett: string;
  worte: string;
};

/** Adresse im Text → Ziel des Links. Was fehlt, darf diese Person nicht öffnen: Es bleibt ruhiger Text. */
export type Wege = Readonly<Record<string, string>>;

/** Was das Blatt „So geht das“ für ein Kapitel holt */
export type Blattdaten = {
  band: Pick<Band, 'band' | 'titel' | 'entwurf' | 'nurDeutsch'>;
  kapitel: Kapitel;
  aufnahmen: Aufnahmen;
  wege: Wege;
  /** `band` nur, wenn es ein anderer ist */
  nachbarn: readonly { anker: string; titel: string; band?: string }[];
};
