import '@/app/gestaltung/register.css';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import { NachrichtZeile } from './Aufmacher';

/**
 * Beiträge als Register nach Jahren (ADR 0055, Muster 14): ab lg haftet die Jahreszahl links, solange ihre Zeilen
 * vorbeiziehen. Beim Heranrollen gleitet sie an ihren Platz, und die Linie jeder Zeile zieht sich von links (`zeile-zieht`,
 * beitrag.css). In der Fuge gleitet ein Stern zur Zeile unter Zeiger oder Fokus (`randrose`, register.css).
 * Reihenfolge wie geliefert (neueste zuerst).
 */
export function NachrichtenRegister({ liste, sprache }: { liste: readonly NachrichtDaten[]; sprache: Sprache }) {
  const jahrVon = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric' });
  const jahre = new Map<string, NachrichtDaten[]>();
  for (const n of liste) {
    const j = jahrVon.format(new Date(n.veroeffentlichtAm));
    jahre.set(j, [...(jahre.get(j) ?? []), n]);
  }
  return (
    <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col gap-14 px-4 md:px-8 lg:gap-20">
      {[...jahre].map(([jahr, beitraege]) => (
        <section key={jahr} aria-labelledby={`jahr-${jahr}`} className="grid gap-x-12 gap-y-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]">
          <h2 id={`jahr-${jahr}`} data-gleitet={`jahr-${jahr}`} className="self-start zeit text-ziffer xl:sticky xl:top-28">
            {/* Das Kind gleitet, die Überschrift selbst haftet */}
            <span className="inline-block gleitet-herein">{jahr}</span>
          </h2>
          <div className="randrose-feld randrose-fuge">
            <ul className="border-b-2 border-tinte">
              {beitraege.map((n) => (
                <li key={n.id} data-gleitet={n.id} data-kategorie={n.kategorie} className="randrose-zeile">
                  <NachrichtZeile n={n} sprache={sprache} />
                </li>
              ))}
            </ul>
            <span aria-hidden className="randrose" />
          </div>
        </section>
      ))}
    </div>
  );
}
