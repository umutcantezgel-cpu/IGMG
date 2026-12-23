/**
 * Ramadankalender für Kinder (ADR 0055): Was hinter welchem Fenster steht. Reine Daten ohne Text – Titel und Sätze liegen in
 * `messages/bereiche/ramadankalender.json` unter `tag.<schluessel>`. Keine Verse, keine Hadithe, keine Regeln: nur
 * Buchstaben, Wörter, gute Taten und Wege zu Seiten der Website.
 */

/** Wörter für die Wortkarten: Grundformen aus dem Wortschatz der Lern-App (`inhalte/lernapp/sprache/ar`), als Codepunkte */
const WOERTER = {
  // ar.a1.e02.nafidha
  fenster: [0x0646, 0x064e, 0x0627, 0x0641, 0x0650, 0x0630, 0x064e, 0x0629],
  // ar.a2.e13.tamr
  datteln: [0x062a, 0x064e, 0x0645, 0x0652, 0x0631],
  // ar.a1.e10.shurba
  suppe: [0x0634, 0x064f, 0x0648, 0x0631, 0x0652, 0x0628, 0x064e, 0x0629],
  // ar.a1.e07.khubz
  brot: [0x062e, 0x064f, 0x0628, 0x0652, 0x0632],
  // ar.b1.e01.fanus
  laterne: [0x0641, 0x064e, 0x0627, 0x0646, 0x064f, 0x0648, 0x0633],
  // ar.a2.e04.najm
  stern: [0x0646, 0x064e, 0x062c, 0x0652, 0x0645],
} as const;
export type Wort = keyof typeof WOERTER;
export const arabisch = (wort: Wort) => String.fromCodePoint(...WOERTER[wort]);

export type Ziel = '/fliesenwerkstatt' | '/astrolabium' | '/grusskarte' | '/muster' | '/kalender' | '/urkunde' | 'lern-app';
export type Tag =
  | { schluessel: string; art: 'wort'; wort: Wort }
  | { schluessel: string; art: 'buchstabe'; buchstabe: string }
  | { schluessel: string; art: 'mond' }
  | { schluessel: string; art: 'tat'; ziel?: undefined }
  | { schluessel: string; art: 'weg'; ziel: Ziel };

const wort = (w: Wort): Tag => ({ schluessel: w, art: 'wort', wort: w });
const buchstabe = (slug: string): Tag => ({ schluessel: slug, art: 'buchstabe', buchstabe: slug });
const tat = (schluessel: string): Tag => ({ schluessel, art: 'tat' });
const weg = (schluessel: string, ziel: Ziel): Tag => ({ schluessel, art: 'weg', ziel });
const mond = (schluessel: string): Tag => ({ schluessel, art: 'mond' });

/** Der Reihe nach; die Monde passen zum Tag des Monats (schmale Sichel am 3., Vollmond am 14.). */
const REIHE: readonly Tag[] = [
  wort('fenster'),
  tat('tisch'),
  mond('sichel'),
  wort('datteln'),
  buchstabe('elif'),
  tat('telefon'),
  weg('werkstatt', '/fliesenwerkstatt'),
  buchstabe('be'),
  tat('nachbarn'),
  weg('himmel', '/astrolabium'),
  wort('suppe'),
  buchstabe('te'),
  tat('besen'),
  mond('vollmond'),
  weg('licht', '/grusskarte'),
  wort('brot'),
  buchstabe('cim'),
  tat('geschenk'),
  weg('papierstern', '/muster'),
  wort('laterne'),
  tat('danke'),
  buchstabe('sin'),
  wort('stern'),
  weg('lernwort', 'lern-app'),
  buchstabe('mim'),
  weg('bayramkarte', '/grusskarte'),
  tat('girlande'),
  // Nur in einem Ramadan mit dreißig Tagen
  tat('kochen'),
];
const NACHT = weg('nacht', '/kalender');
const SCHLUSS = weg('schluss', '/urkunde');

/** Je Tag des Ramadan ein Fenster: die Kadir-Nacht an ihrem Datum, der Schluss am letzten Tag, der Rest der Reihe nach. */
export function fensterTage(anzahl: number, kadir: number): Tag[] {
  const rest = REIHE.values();
  return Array.from({ length: anzahl }, (_, i) =>
    i + 1 === anzahl ? SCHLUSS : i + 1 === kadir ? NACHT : (rest.next().value ?? tat('kochen')),
  );
}
