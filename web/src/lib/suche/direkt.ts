import { nenntSure, sucheNormal, versStelle } from '@/lib/quran/suche';

/**
 * Direkte Ziele der Suche mit Datenbank: Die Volltextsuche kennt nur Neuigkeiten, Veranstaltungen und Wissensthemen. Wer
 * „Ramadan“ oder „Yasin“ eingibt, will meist die Seite oder die Sure selbst – beides steht im Menü und in den Surendaten.
 * Reine Funktion ohne Datenbank (tests/unit/suche-direkt.test.ts).
 */
/** `schluessel` wie im Menü (`MenuePunkt`): bestimmt die Fliese der Seite. */
export type DirektSeite = { schluessel: string; titel: string; text?: string; href: string; bereich: string };
/** `quellname`: Umschrift der Quelle, falls die Seite einen anderen Namen zeigt (Türkisch); beide werden gefunden. */
export type DirektSure = { nr: number; nameAr: string; umschrift: string; quellname?: string; verseAnzahl?: number };
/** `vers`: Sprung zur Stelle („2:255“) */
export type DirektZiel = ({ art: 'seite' } & DirektSeite) | ({ art: 'sure'; vers?: number } & DirektSure);

/** Höchstens so viele Platten; bei kurzen Begriffen („al“) träfe sonst fast jede Sure. */
export const DIREKT_MAX = 6;

const woerter = (text: string) =>
  text
    .split(/[^\p{L}\p{N}]+/u)
    .map(sucheNormal)
    .filter(Boolean);

/** Rang: 0 Titel beginnt so, 1 Titel enthält es, 2 jedes Wort beginnt ein Wort in Titel oder Beschreibung; sonst kein Treffer. */
function rang(q: string, teile: readonly string[], titel: readonly string[], text = ''): number | null {
  const formen = titel.map(sucheNormal);
  if (formen.some((f) => f.startsWith(q))) return 0;
  if (formen.some((f) => f.includes(q))) return 1;
  const alle = woerter(`${titel.join(' ')} ${text}`);
  return teile.length > 0 && teile.every((t) => t.length >= 4 && alle.some((w) => w.startsWith(t))) ? 2 : null;
}

export function direktZiele(begriff: string, seiten: readonly DirektSeite[], suren: readonly DirektSure[]): DirektZiel[] {
  const q = sucheNormal(begriff);
  if (q.length < 3) return [];
  const stelle = versStelle(begriff);
  if (stelle) {
    const { sure } = stelle;
    const s = suren.find((x) =>
      typeof sure === 'number' ? x.nr === sure : [x.umschrift, x.quellname ?? '', x.nameAr].some((n) => nenntSure(sucheNormal(n), sure)),
    );
    if (s && stelle.vers >= 1 && stelle.vers <= (s.verseAnzahl ?? 0))
      return [{ art: 'sure', nr: s.nr, nameAr: s.nameAr, umschrift: s.umschrift, vers: stelle.vers }];
  }
  const teile = woerter(begriff);
  const gesehen = new Set<string>();
  const treffer: { ziel: DirektZiel; rang: number }[] = [];
  for (const s of seiten) {
    if (gesehen.has(s.href)) continue;
    gesehen.add(s.href);
    const r = rang(q, teile, [s.titel], s.text);
    if (r !== null) treffer.push({ ziel: { art: 'seite', ...s }, rang: r });
  }
  for (const s of suren) {
    const r = rang(q, teile, [s.umschrift, s.nameAr, s.quellname ?? '']);
    if (r !== null) treffer.push({ ziel: { art: 'sure', nr: s.nr, nameAr: s.nameAr, umschrift: s.umschrift }, rang: r });
  }
  // Stabile Sortierung: Bei gleichem Rang bleiben Seiten vor Suren, beide in ihrer Reihenfolge
  return treffer
    .sort((a, b) => a.rang - b.rang)
    .slice(0, DIREKT_MAX)
    .map((t) => t.ziel);
}
