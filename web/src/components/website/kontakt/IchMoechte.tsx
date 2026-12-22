import { ArrowDown, ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';

/** Ziele der Satz-Navigation: Sprung auf dieser Seite (`#…`) oder eigene Seite. */
const ZIELE = {
  nachricht: '#nachricht',
  besuch: '#kontakt-besuch',
  weg: '#karte',
  gebetszeiten: '/gebetszeiten',
  kind: '/bildung/voranmeldung',
  mitglied: '/mitglied-werden',
  spenden: '/spenden',
} as const;
type Anliegen = keyof typeof ZIELE;

const ZEILE =
  'group flex min-h-16 druck items-center justify-between gap-6 border-t-2 border-tinte px-1 py-3 font-display text-24 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-kobalt hover:text-weiss md:px-4 md:py-4 md:text-36';

/**
 * Satz-Navigation (Musterkatalog 6): Man liest sein eigenes Anliegen statt der Gliederung der Gemeinde. Der Satzanfang
 * steht groß daneben und haftet; jede Zeile ist ein Weg. Türkisch bildet ganze Sätze („… istiyorum“), nicht deutsche
 * Bausteine. `weg` nur, wenn die Seite eine Anfahrt zeigt.
 */
export async function IchMoechte({ mitWeg }: { mitWeg: boolean }) {
  const t = await getTranslations('kontakt.moechte');
  const anliegen = (Object.keys(ZIELE) as Anliegen[]).filter((a) => a !== 'weg' || mitWeg);
  return (
    <nav
      aria-labelledby="kontakt-moechte"
      className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-6 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(min-content,5fr)_minmax(0,7fr)]"
    >
      <h2 id="kontakt-moechte" className="text-display-1 font-bold text-balance lg:sticky lg:top-32 lg:self-start">
        {t('titel')}
      </h2>
      <ul className="border-b-2 border-tinte">
        {anliegen.map((a) => {
          const ziel = ZIELE[a];
          return (
            <li key={a}>
              {ziel.startsWith('#') ? (
                <a href={ziel} className={ZEILE}>
                  {t(a)}
                  <ArrowDown aria-hidden className="size-7 shrink-0 md:size-9" />
                </a>
              ) : (
                <Link href={ziel as Exclude<typeof ziel, `#${string}`>} className={ZEILE}>
                  {t(a)}
                  <ArrowRight aria-hidden className="size-7 shrink-0 md:size-9" />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
