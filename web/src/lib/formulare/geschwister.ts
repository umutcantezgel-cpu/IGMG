import { rohwerte } from './rohwerte';

/**
 * „Geschwisterkind anmelden“ (Welle 20, A2): Nach der Voranmeldung steht auf der Dankesseite, was für alle Kinder der Familie gleich
 * ist, noch einmal in versteckten Feldern – nur in der offenen Seite, nie im Speicher des Browsers oder in der Adresse. Der Knopf
 * (`richtung=geschwister`) schickt es zurück, und das Formular beginnt bei Schritt 1. Es ist eine ganz neue Voranmeldung: volle
 * Prüfung, neue ALTCHA-Aufgabe, eigene Ratenbegrenzung.
 */
export const RICHTUNG_GESCHWISTER = 'geschwister';
/** Verstecktes Feld „ja“, solange ein weiteres Kind angemeldet wird; das Schema kennt es nicht, es wird nie gespeichert */
export const FELD_WEITERES_KIND = 'weiteresKind';

/** Positivliste: Alles andere fällt weg – Kind, Wunschkurs, Gesundheit und jede Einwilligung samt SEPA-Mandat. */
const VON_DEN_ELTERN = [
  'strasse',
  'plz',
  'ort',
  'eltern1Rolle',
  'eltern1Name',
  'eltern1Telefon',
  'eltern1Email',
  'eltern2Rolle',
  'eltern2Name',
  'eltern2Telefon',
  'eltern2Email',
  'kontoinhaber',
  'bank',
  'iban',
  'ausgefuelltVon',
] as const;

export function werteFuerGeschwister(fd: FormData): Record<string, string> {
  const werte = rohwerte(fd);
  return Object.fromEntries(
    VON_DEN_ELTERN.flatMap((feld) => {
      const wert = werte[feld];
      return typeof wert === 'string' && wert ? [[feld, wert]] : [];
    }),
  );
}

/** Schritte, in denen nur steht, was von der ersten Anmeldung schon da ist */
const BEKANNT = ['strasse', 'eltern1Name', 'kontoinhaber'];

/**
 * Weg für das Geschwisterkind: Adresse, Eltern und Bankverbindung sind schon ausgefüllt und werden übersprungen. Das SEPA-Mandat
 * wird nie übernommen; es rückt deshalb in den letzten Schritt zu den anderen Erklärungen, direkt unter das Angabenblatt mit dem Konto.
 */
export function geschwisterWeg(schritte: readonly (readonly string[])[]): { schritte: string[][]; bekannt: number[] } {
  const mandat = schritte.some((felder) => felder.includes('einwilligungSepa'));
  const letzter = schritte.length - 1;
  return {
    schritte: schritte.map((felder, i) => [
      ...felder.filter((f) => f !== 'einwilligungSepa'),
      ...(mandat && i === letzter ? ['einwilligungSepa'] : []),
    ]),
    bekannt: schritte.flatMap((felder, i) => (felder.some((f) => BEKANNT.includes(f)) ? [i] : [])),
  };
}
