import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { TerminZeile } from './TerminZeile';

const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/**
 * Termine als Register nach Monaten (ADR 0055, Muster 14): ab lg haftet der Monatsname links, solange seine Zeilen
 * vorbeiziehen; darunter steht er als Zwischentitel. Reihenfolge wie geliefert (chronologisch nach nächstem Vorkommen).
 */
export function TerminRegister({ liste, sprache }: { liste: readonly VeranstaltungsDaten[]; sprache: Sprache }) {
  const monate = new Map<string, VeranstaltungsDaten[]>();
  const schluessel = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit' });
  for (const v of liste) {
    const m = schluessel.format(new Date(v.beginn));
    monate.set(m, [...(monate.get(m) ?? []), v]);
  }
  const name = new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'Europe/Berlin', month: 'long' });
  return (
    <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col gap-14 px-4 md:px-8">
      {[...monate].map(([monat, termine]) => (
        <section
          key={monat}
          aria-labelledby={`monat-${monat}`}
          className="grid gap-x-12 gap-y-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]"
        >
          <h3
            id={`monat-${monat}`}
            data-gleitet={monat}
            className="flex items-baseline gap-3 self-start xl:sticky xl:top-28 xl:flex-col xl:gap-1"
          >
            <span className="text-display-2 font-bold">{name.format(new Date(termine[0].beginn))}</span>
            <span className="zeit text-24 text-tinte-2">{monat.slice(0, 4)}</span>
          </h3>
          <ul className="border-b-2 border-tinte">
            {termine.map((v) => (
              <li key={v.id} data-gleitet={v.id} data-kategorie={v.kategorie}>
                <TerminZeile v={v} sprache={sprache} register />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
