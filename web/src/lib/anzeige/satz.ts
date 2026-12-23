/**
 * Schriftgrößen der Plakate (ADR 0055, Welle 11): Titel und Text einer Folie teilen sich die Höhe des Textfelds, und gekürzt wird
 * nie. Der Browser misst nicht nach – alle Bildschirme sollen gleich setzen –, darum schätzt diese Datei Zeilen aus Zeichenbreiten,
 * eher zu breit als zu schmal. Einheiten wie im Entwurf (`--p`, anzeige.css). Reine Funktionen, auch im Browser.
 */
type Schrift = 'titel' | 'lauf';
type Breiten = { schmal: number; halb: number; breit: number; gross: number; leer: number; sonst: number };
/** Titelschrift (Kufi, Stärke 800) und Laufschrift, in Geviert je Zeichen; an den ausgelieferten Schriften gemessen */
const BREITEN: Record<Schrift, Breiten> = {
  titel: { schmal: 0.36, halb: 0.5, breit: 1.02, gross: 0.76, leer: 0.23, sonst: 0.66 },
  lauf: { schmal: 0.29, halb: 0.36, breit: 0.85, gross: 0.68, leer: 0.28, sonst: 0.57 },
};
/** Zeilenhöhen wie in anzeige.css (`.az-titel`, `.az-fliesstext`) */
const ZEILE: Record<Schrift, number> = { titel: 1.08, lauf: 1.28 };

/** Textfeld: Breite, und Höhe zwischen oberem Rand und Sternkante (im Querformat 523, hochkant 496) */
export const FELD = { breite: 740, hoehe: 496 };
/** Zwischen Titel und Text */
export const ABSTAND = 30;

function breite(wort: string, b: Breiten): number {
  let summe = 0;
  for (const z of wort)
    summe += /[ilıİIj.,:;!'’|()[\]]/.test(z)
      ? b.schmal
      : /[rftcçJ?]/.test(z)
        ? b.halb
        : /[mwMW—]/.test(z)
          ? b.breit
          : /\p{Lu}/u.test(z)
            ? b.gross
            : b.sonst;
  return summe;
}

/** Geschätzte Breite eines Wortes in Geviert */
export const wortbreite = (wort: string, schrift: Schrift): number => breite(wort, BREITEN[schrift]);

/** Höhe eines Textes bei dieser Schriftgröße; Umbrüche der Eingabe zählen mit. Passt ein Wort nicht: unendlich hoch. */
export function satzhoehe(text: string, groesse: number, platz: number, schrift: Schrift): number {
  const b = BREITEN[schrift];
  const max = platz / groesse;
  let anzahl = 0;
  for (const absatz of text.split('\n')) {
    anzahl += 1;
    let voll = 0;
    for (const wort of absatz.split(/[^\S\n]+/).filter(Boolean)) {
      const w = breite(wort, b);
      if (w > max) return Number.POSITIVE_INFINITY;
      if (voll && voll + b.leer + w > max) {
        anzahl += 1;
        voll = w;
      } else voll += (voll ? b.leer : 0) + w;
    }
  }
  return anzahl * groesse * ZEILE[schrift];
}

/** Größte Titelstufe, die in diese Höhe passt; sonst die kleinste */
export function titelGroesse(text: string, hoehe: number, stufen: readonly number[], platz = FELD.breite): number {
  return stufen.find((s) => satzhoehe(text, s, platz, 'titel') <= hoehe) ?? stufen.at(-1) ?? 40;
}

const STUFEN_ALLEIN = [168, 148, 128, 112, 98, 84, 72, 62, 54, 46];
const STUFEN = [128, 112, 98, 84, 72, 62, 54, 46, 40];
/** Laufschrift von gut lesbar bis gerade noch: erst wird der Titel kleiner, dann der Text */
const TEXTSTUFEN = [52, 48, 44, 40, 36, 32, 28, 24, 20, 17];

/** Textfolie: Titel so groß wie möglich, solange der Text daneben noch gut lesbar bleibt */
export function textfolie(titel: string, text: string | null): { titel: number; text: number } {
  if (!text) return { titel: titelGroesse(titel, FELD.hoehe, STUFEN_ALLEIN), text: 0 };
  for (const t of TEXTSTUFEN) {
    const rest = FELD.hoehe - ABSTAND - satzhoehe(text, t, FELD.breite, 'lauf');
    const s = STUFEN.find((g) => g >= t * 1.25 && satzhoehe(titel, g, FELD.breite, 'titel') <= rest);
    if (s) return { titel: s, text: t };
  }
  return { titel: 40, text: 17 };
}
