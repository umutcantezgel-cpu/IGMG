import { Text } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { UeberUnsInhalt } from '@/lib/validierung/seiteninhalte/ueber-uns';
import { SYMBOL } from './symbole';

type Wert = UeberUnsInhalt['werte'][number];

/**
 * Werte als leise Zeilen auf farbiger Platte (ADR 0055): der Name groß links, ein Satz rechts, dazwischen nur eine Linie –
 * keine Karten. Sätze mit Platzhaltern der Gemeinde „[…]“ erscheinen nicht; Werte ohne Titel gibt die Seite
 * nicht herein.
 */
export function Werte({ eintraege, sprache }: { eintraege: Wert[]; sprache: Sprache }) {
  return (
    <ul className="flex flex-col border-b-2 border-current">
      {eintraege.map((w, i) => {
        const Icon = SYMBOL[w.symbol];
        return (
          <li key={i} className="border-t-2 border-current">
            <article className="grid items-baseline gap-x-10 gap-y-2 py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:py-8">
              <h3 className="flex items-baseline gap-4 text-30 leading-tight font-bold md:text-36">
                <Icon aria-hidden className="size-7 shrink-0 translate-y-0.5" />
                <Text feld={w.titel} sprache={sprache} platzhalter />
              </h3>
              <Text feld={w.beschreibung} sprache={sprache} als="p" platzhalter className="max-w-text text-20 leading-normal text-pretty" />
            </article>
          </li>
        );
      })}
    </ul>
  );
}
