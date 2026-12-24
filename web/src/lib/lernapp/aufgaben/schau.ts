import type { Aufgabe } from './schema';
import type { BuchstabeSlug } from './schrift_ar';

/**
 * Jede zweite Frage „erkennen“ geht andersherum: Name auf der Tafel, Zeichen auf den Platten. Die Richtung hängt fest am
 * Schlüssel der Aufgabe; was nach `~` steht (neue Mischung beim Wiederholen), ändert sie nicht.
 */
export const fragtZeichen = (a: { art: string; schluessel: string }): boolean =>
  a.art === 'erkennen' && /[02468]$/.test(a.schluessel.split('~')[0]!);

/** Höchstens so viele Buchstaben auf einem Blatt; mehr teilen sich gleichmäßig auf (sechs als 3 und 3, neun als 5 und 4) */
const JE_BLATT = 5;

/**
 * Erst zeigen, dann fragen (Welle 23, B3): Buchstaben, die der Spieler vor der Aufgabe `index` als Platten zeigt – leer, wenn
 * dort keine Schau steht. Eine Gruppe sind die Buchstaben, die bis zum nächsten Grammatik-Tipp zum ersten Mal in der Lektion
 * erkannt werden sollen; jedes Blatt steht vor der Aufgabe zu seinem ersten Buchstaben. Ein einzelner Buchstabe bekommt keine Schau.
 */
export function schauVor(aufgaben: readonly Aufgabe[], index: number): BuchstabeSlug[] {
  const ziel = (a: Aufgabe | undefined) => (a?.typ === 'schrift_ar' && a.art === 'erkennen' ? a.ziel : null);
  const hier = ziel(aufgaben[index]);
  const zuerst = (z: BuchstabeSlug) => aufgaben.findIndex((a) => ziel(a) === z);
  if (!hier || zuerst(hier) !== index) return [];
  const istTipp = (a: Aufgabe) => a.typ === 'grammatik_tipp';
  const anfang = aufgaben.slice(0, index).findLastIndex(istTipp) + 1;
  const laenge = aufgaben.slice(anfang).findIndex(istTipp);
  const ende = laenge < 0 ? aufgaben.length : anfang + laenge;
  const gruppe = aufgaben.slice(anfang, ende).flatMap((a, i) => {
    const z = ziel(a);
    return z && zuerst(z) === anfang + i ? [z] : [];
  });
  if (gruppe.length < 2) return [];
  const jeBlatt = Math.ceil(gruppe.length / Math.ceil(gruppe.length / JE_BLATT));
  const stelle = gruppe.indexOf(hier);
  return stelle % jeBlatt === 0 ? gruppe.slice(stelle, stelle + jeBlatt) : [];
}
