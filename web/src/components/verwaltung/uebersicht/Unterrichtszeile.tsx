import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { datumOhneWochentag } from '@/lib/i18n/format';
import type { Unterrichtstag } from '@/server/queries/verwaltung/uebersicht';

/**
 * „Heute im Unterricht“ (Welle 17): die Gruppen des Tages in einer Zeile, nach der Uhr geordnet; ist heute keiner, der nächste
 * Unterrichtstag. Jede Gruppe führt auf ihre Seite. Abgesagtes bleibt stehen und ist benannt.
 */
export async function Unterrichtszeile({ tag, heute }: { tag: Unterrichtstag; heute: string }) {
  const t = await getTranslations('verwaltung.uebersicht.unterricht');
  const mittag = new Date(`${tag.datum}T12:00:00Z`);
  const wochentag = new Intl.DateTimeFormat('de-DE', { weekday: 'long', timeZone: 'Europe/Berlin' }).format(mittag);
  return (
    <section aria-labelledby="unterrichtstag" className="unterrichtszeile">
      <h2 id="unterrichtstag" className="text-24 leading-tight font-bold md:text-30">
        {t(tag.datum === heute ? 'heute' : 'naechster')}
        <time dateTime={tag.datum} className="block font-text text-18 leading-snug font-normal text-tinte-2">
          {wochentag}, {datumOhneWochentag(mittag, 'de')}
        </time>
      </h2>
      <ol className="unterrichtszeile-gruppen">
        {tag.gruppen.map((g) => {
          const von = g.beginn?.slice(0, 5);
          const bis = g.ende?.slice(0, 5);
          return (
            <li key={`${g.id}-${von ?? ''}`} data-aus={g.ausgefallen ? '' : undefined}>
              <NextLink
                href={`/verwaltung/gruppen/${g.id}`}
                className="group flex min-h-12 flex-col gap-0.5 text-tinte no-underline hover:text-tinte"
              >
                {von ? (
                  <>
                    <span aria-hidden className="unterrichtszeile-zeit zeit">
                      {von}
                    </span>
                    <span className="sr-only">{bis ? t('zeit', { von, bis }) : t('ab', { von })}: </span>
                  </>
                ) : null}
                <span className="text-18 leading-tight font-bold underline-offset-4 group-hover:underline">{g.name}</span>
                <span className="text-16 leading-snug text-tinte-2">
                  {g.ausgefallen ? (
                    <strong className="font-bold text-warnung">{t('faelltAus')}</strong>
                  ) : (
                    (g.ort ?? (bis ? `– ${bis}` : null))
                  )}
                </span>
              </NextLink>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
