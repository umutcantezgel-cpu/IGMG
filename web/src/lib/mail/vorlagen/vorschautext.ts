import { satzende } from '@/lib/inhalt/platzhalter';

const LAENGE = 140;

/** Vorschautext: der erste Satz des Inhalts, höchstens 140 Zeichen in ganzen Wörtern. Es wird nichts hinzugefügt. */
export function vorschau(text: string): string {
  const zeile = text.trim();
  for (let i = 0; i < Math.min(zeile.length, LAENGE); i++) {
    if ('.!?'.includes(zeile[i]) && satzende(zeile, i)) return zeile.slice(0, i + 1);
  }
  if (zeile.length <= LAENGE) return zeile;
  return zeile.slice(0, LAENGE).replace(/\s\S*$/, '');
}
