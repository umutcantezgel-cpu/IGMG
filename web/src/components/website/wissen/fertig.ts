import type { WissensThema } from '@/server/queries/wissen';
import type { WissenInhalt } from './inhalt';

/** Hat das Thema einen Text – einen Erklärtext oder einen ausgeschriebenen Artikel? Nur dann steht es als Nische an der Wand. */
export function hatText(thema: WissensThema, inhalt: WissenInhalt): boolean {
  return Boolean(thema.inhalt) || inhalt.artikel.some((a) => a.thema === thema.slug && a.text);
}
