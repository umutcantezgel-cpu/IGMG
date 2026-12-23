import { Text } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { UeberUnsInhalt } from '@/lib/validierung/seiteninhalte/ueber-uns';
import { SYMBOL } from './symbole';

type Wert = UeberUnsInhalt['werte'][number];

/**
 * Werte als leise Zeilen auf farbiger Platte (ADR 0055): der Name sehr groß links, ein Satz rechts, dazwischen nur eine
 * Linie – keine Karten, das Sinnbild nur am Telefon. Sätze mit Platzhaltern der Gemeinde „[…]“ erscheinen nicht; Werte ohne Titel gibt die Seite
 * nicht herein. Am Telefon sind es helle Blätter zum Wischen; ohne Links darin, darum ist die Reihe selbst mit der Tastatur
 * erreichbar.
 */
export function Werte({ eintraege, sprache, titelId }: { eintraege: Wert[]; sprache: Sprache; titelId: string }) {
  return (
    <ul tabIndex={0} aria-labelledby={titelId} className="haus-wisch flex flex-col border-b-2 border-current outline-weiss [--karte:76vw]">
      {eintraege.map((w, i) => {
        const Icon = SYMBOL[w.symbol];
        return (
          <li key={i} className="border-current max-md:bg-weiss max-md:text-tinte md:border-t-2">
            <article className="grid items-baseline gap-x-10 gap-y-2 max-md:p-6 max-md:pb-8 md:grid-cols-2 md:py-9">
              <h3 className="flex items-baseline gap-4 text-30 leading-tight font-bold max-md:flex-col max-md:items-start max-md:gap-6 md:text-48">
                <Icon aria-hidden className="size-14 shrink-0 stroke-[1.5] text-koralle md:hidden" />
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
