import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';
import { ThemaBild, ThemaFliese } from './ThemaFliese';
import type { ThemaAnzeige } from './typen';

/**
 * Blättern am Ende der Themenseite: groß das nächste Thema als Reddâde (ADR 0055, Welle 6) – in Handschriften steht das
 * erste Wort der nächsten Seite schräg am unteren Rand –, darüber bzw. daneben sein Bild, das dort den Kopf bildet;
 * klein das vorige. Reihenfolge wie in der Übersicht; am Anfang und Ende fehlt eine Seite. `spalte`: als schmale Spalte
 * neben kurzen Themen ohne Erklärtext. Server-Komponente.
 */
export async function ThemaWeiter({
  vorher,
  naechster,
  spalte = false,
}: {
  vorher: ThemaAnzeige | null;
  naechster: ThemaAnzeige | null;
  spalte?: boolean;
}) {
  if (!vorher && !naechster) return null;
  const t = await getTranslations('wissenThema');
  return (
    <nav
      aria-label={t('weitereThemen')}
      className={klassen('flex flex-col-reverse gap-x-12 gap-y-10', !spalte && 'md:flex-row md:items-end md:justify-between')}
    >
      {vorher ? (
        <Link
          href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: vorher.schluessel } }}
          rel="prev"
          className="flex min-h-16 min-w-0 items-center gap-4 text-20 leading-tight font-bold text-tinte no-underline hover:text-gruen-700 md:max-w-96 md:shrink-0 md:text-24"
        >
          <ArrowLeft aria-hidden className="size-7 shrink-0 text-kobalt" />
          <ThemaFliese slug={vorher.schluessel} className="w-16 shrink-0" />
          <span className="flex min-w-0 flex-col">
            <span className="text-18 leading-normal font-normal text-tinte-2">{t('vorher')}</span>
            <span lang={vorher.label.lang} className="break-words">
              {vorher.label.text}
            </span>
          </span>
        </Link>
      ) : null}
      {naechster ? (
        <Link
          href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: naechster.schluessel } }}
          rel="next"
          className={klassen(
            'group flex flex-col text-gruen-700 no-underline hover:text-koralle',
            spalte ? 'gap-0' : 'flex-1 md:flex-row-reverse md:items-stretch md:justify-between',
          )}
        >
          <ThemaBild
            slug={naechster.schluessel}
            beschriftung={naechster.label.text}
            className={klassen('h-56 shrink-0', spalte ? 'md:h-72' : 'md:h-auto md:min-h-80 md:w-2/5')}
          />
          <span className="reddade-feld">
            <span className="reddade">
              <span className="text-18 font-bold">{t('naechster')}</span>
              <span className="flex items-center gap-4 md:gap-6">
                <span lang={naechster.label.lang} className={klassen('reddade-wort', naechster.label.text.length > 18 && 'reddade-lang')}>
                  {naechster.label.text}
                </span>
                <ArrowRight aria-hidden className="size-9 shrink-0 md:size-14" />
              </span>
            </span>
          </span>
        </Link>
      ) : null}
    </nav>
  );
}
