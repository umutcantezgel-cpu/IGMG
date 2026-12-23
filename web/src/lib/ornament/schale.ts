/**
 * Schalenrand (ADR 0055, Welle 6): ein Gruß läuft am Rand einer Schale um, die Schäfte gestreckt wie auf den samanidischen
 * Schriftschalen des 10. Jahrhunderts. Reine Rechnung ohne Messung, damit Server, Browser und Bilddatei dieselbe Schale zeigen.
 */

/** Dickten der Großbuchstaben in der Titelschrift bei Strichstärke 800, in Geviert */
const DICKTEN: Record<string, string> = {
  '0.34': 'Iİ1!.',
  '0.47': 'J-',
  '0.58': 'LF',
  '0.63': 'ESTŞ023456789',
  '0.66': 'CÇZY',
  '0.7': 'PBKX',
  '0.73': 'AGÄÂĞR',
  '0.77': 'UVÜÛDHN',
  '0.82': 'OQÖ',
  '0.89': 'M',
  '1.11': 'W',
};
const DICKTE = new Map(Object.entries(DICKTEN).flatMap(([b, zeichen]) => [...zeichen].map((z) => [z, Number(b)] as const)));
const LUECKE = 0.42;
/** Raum zwischen zwei Durchläufen des Grußes, darin der Trennpunkt */
const PAUSE = 1.25;
/** Höhe der Großbuchstaben in Geviert */
const VERSAL = 0.72;

export type Schalenschrift = {
  groesse: number;
  /** Streckung der Schäfte */
  streckung: number;
  /** Winkel in Grad, 0 = oben, im Uhrzeigersinn */
  zeichen: { z: string; w: number }[];
  punkte: number[];
  /** Radius der Trennpunkte (Mitte der Schrift) */
  mitte: number;
};

/** `text` in Großbuchstaben (`lesbar`); `r` = Radius der Grundlinie, `hoch` = gewünschte Höhe des Schriftbands. */
export function schalenschrift(text: string, r: number, hoch: number): Schalenschrift {
  const dickte = (z: string) => (z === ' ' ? LUECKE : (DICKTE.get(z) ?? 0.6));
  const wort = [...text].reduce((n, z) => n + dickte(z), 0);
  const umfang = 2 * Math.PI * r;
  // So oft, dass die Schrift höchstens so breit läuft wie das Band hoch ist
  const mal = Math.max(1, Math.ceil(umfang / ((wort + PAUSE) * hoch * 1.02)));
  const groesse = umfang / (mal * (wort + PAUSE));
  const streckung = Math.min(2, Math.max(1.2, hoch / (groesse * VERSAL)));
  const grad = (em: number) => (em * groesse * 180) / (Math.PI * r);
  const rund = (x: number) => Math.round(x * 100) / 100;
  const zeichen: Schalenschrift['zeichen'] = [];
  const punkte: number[] = [];
  for (let i = 0; i < mal; i++) {
    // Der erste Gruß steht mittig oben
    let em = -wort / 2;
    const ab = (360 / mal) * i;
    for (const z of text) {
      if (z !== ' ') zeichen.push({ z, w: rund(ab + grad(em + dickte(z) / 2)) });
      em += dickte(z);
    }
    punkte.push(rund(ab + 180 / mal));
  }
  return { groesse: rund(groesse), streckung: rund(streckung), zeichen, punkte, mitte: rund(r + (groesse * streckung * VERSAL) / 2) };
}
