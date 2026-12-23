import { ArrowRight } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';

const WEGE = {
  gebetszeiten: '/gebetszeiten',
  veranstaltungen: '/veranstaltungen',
  quran: '/quran',
  kind: '/bildung/voranmeldung',
  besuch: { pathname: '/kontakt', hash: 'kontakt-besuch' },
  nachricht: { pathname: '/kontakt', hash: 'nachricht' },
  spenden: '/spenden',
} as const satisfies Record<string, ComponentProps<typeof Link>['href']>;
type Weg = keyof typeof WEGE;

/**
 * Suche ohne Begriff oder ohne Treffer (ADR 0055, Muster 6): ein Satz, darunter die häufigsten Anliegen als große Zeilen
 * „Ich möchte …“ – dieselben Sätze wie auf der Kontaktseite (`kontakt.moechte`), zwei eigene in `suche.moechte`.
 * `hinweis` ist die Hilfe zum Feld. `status` macht den Satz zur Ansage (aria-live an der Überschrift, nicht am Block – sonst würden die Wege mit angesagt).
 * Der Satz ist die einzige Überschrift Ebene 2 (tests/e2e/suche.spec.ts).
 */
export async function SucheLeer({ text, hinweis, status = false }: { text: string; hinweis?: ReactNode; status?: boolean }) {
  const [t, tk] = await Promise.all([getTranslations('suche.moechte'), getTranslations('kontakt.moechte')]);
  const satz = (w: Weg) => (w === 'quran' || w === 'veranstaltungen' ? t(w) : tk(w));
  return (
    <div className="flex flex-col gap-8 md:gap-20">
      <div className="flex flex-col gap-2 md:gap-4">
        <h2
          aria-live={status ? 'polite' : undefined}
          className="max-w-(--container-lesen) text-24 leading-tight font-bold text-balance md:text-36"
        >
          {text}
        </h2>
        {hinweis}
      </div>
      <nav
        aria-labelledby="suche-moechte"
        className="grid gap-x-16 gap-y-3 md:gap-y-8 lg:grid-cols-[minmax(min-content,5fr)_minmax(0,7fr)]"
      >
        <h3 id="suche-moechte" className="text-36 font-bold text-balance md:text-display-1 lg:sticky lg:top-28 lg:self-start">
          {tk('titel')}
        </h3>
        <ul className="border-b-2 border-tinte">
          {(Object.keys(WEGE) as Weg[]).map((w) => (
            <li key={w}>
              <Link
                href={WEGE[w]}
                className="group flex min-h-14 druck items-center justify-between gap-6 border-t-2 border-tinte px-1 py-2 text-20 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-kobalt hover:text-weiss md:px-4 md:py-4 md:text-36"
              >
                {satz(w)}
                <ArrowRight
                  aria-hidden="true"
                  className="size-7 shrink-0 motion-safe:transition motion-safe:group-hover:translate-x-1 md:size-9"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
