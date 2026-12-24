import { normalisiere } from '@/lib/lernapp/abgleich/vergleichsform';
import type { Antwort, Aufgabe } from '@/lib/lernapp/aufgaben/schema';
import type { UiSprache } from './typen';

/** Was geschrieben oder gelegt wurde, als Text wie die Lösung (bei der Lücke der ganze Satz); sonst `null`. */
export function eingabeText(a: Aufgabe, antwort: Antwort | null): string | null {
  if (!antwort || antwort.typ !== a.typ) return null;
  if ('kacheln' in antwort && 'kacheln' in a) return antwort.kacheln.map((i) => a.kacheln[i] ?? '').join(' ');
  if (antwort.typ === 'luecke' && a.typ === 'luecke')
    return `${a.vor}${'wahl' in antwort ? (a.optionen?.[antwort.wahl] ?? '') : antwort.text}${a.nach}`;
  return (antwort.typ === 'frei' || antwort.typ === 'hoeren_schreiben') && 'text' in antwort ? antwort.text : null;
}

/** Stellen in `soll`, die zur längsten gemeinsamen Wortfolge mit `ist` gehören */
function gemeinsam(soll: readonly string[], ist: readonly string[]): Set<number> {
  const laenge = Array.from({ length: soll.length + 1 }, () => Array<number>(ist.length + 1).fill(0));
  for (let i = soll.length - 1; i >= 0; i--)
    for (let j = ist.length - 1; j >= 0; j--)
      laenge[i]![j] = soll[i] === ist[j] ? laenge[i + 1]![j + 1]! + 1 : Math.max(laenge[i + 1]![j]!, laenge[i]![j + 1]!);
  const da = new Set<number>();
  for (let i = 0, j = 0; i < soll.length && j < ist.length;) {
    if (soll[i] === ist[j]) {
      da.add(i++);
      j++;
    } else if (laenge[i + 1]![j]! >= laenge[i]![j + 1]!) i++;
    else j++;
  }
  return da;
}

/**
 * Wörter der Lösung, die in der Antwort anders sind, fehlen oder an anderer Stelle stehen (Welle 23, A2), verglichen wie beim
 * Prüfen (ohne Satzzeichen, ohne Groß und Klein). Weichen sie nur in der Schreibung ab (Nomen klein), gilt der genaue Vergleich
 * ab dem zweiten Wort. Weicht alles ab oder nichts, ist nichts hervorzuheben.
 */
export function abweichung(loesung: string, eingabe: string, sprache: UiSprache): { wort: string; anders: boolean }[] {
  const soll = loesung.trim().split(/\s+/);
  const ist = eingabe.trim().split(/\s+/);
  const vergleiche = (form: (w: string, i: number) => string) => gemeinsam(soll.map(form), ist.map(form));
  let gleich = vergleiche((w) => normalisiere(w, sprache));
  if (gleich.size === soll.length && sprache !== 'ar')
    gleich = vergleiche((w, i) => (i ? w.replace(/[.,!?;:…]+$/, '') : normalisiere(w, sprache)));
  const zeigen = gleich.size > 0 && gleich.size < soll.length;
  return soll.map((wort, i) => ({ wort, anders: zeigen && !gleich.has(i) }));
}
