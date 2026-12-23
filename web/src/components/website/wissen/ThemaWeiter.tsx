import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import type { ThemaAnzeige } from './typen';

/**
 * Blättern am Ende der Themenseite: rechts groß das nächste Thema als Reddâde (ADR 0055, Welle 6) – in Handschriften steht
 * das erste Wort der nächsten Seite schräg am unteren Rand –, links klein das vorige. Reihenfolge wie in der Übersicht; am
 * Anfang und Ende fehlt eine Seite. Server-Komponente.
 */
export async function ThemaWeiter({ vorher, naechster }: { vorher: ThemaAnzeige | null; naechster: ThemaAnzeige | null }) {
  if (!vorher && !naechster) return null;
  const t = await getTranslations('wissenThema');
  return (
    <nav
      aria-label={t('weitereThemen')}
      className="flex flex-col-reverse gap-x-12 gap-y-10 border-t-6 border-double border-gold pt-8 md:flex-row md:items-end md:justify-between"
    >
      {vorher ? (
        <Link
          href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: vorher.schluessel } }}
          rel="prev"
          className="flex min-h-14 min-w-0 items-center gap-4 text-20 leading-tight font-bold text-tinte no-underline hover:text-kobalt md:max-w-80 md:shrink-0 md:text-24"
        >
          <ArrowLeft aria-hidden className="size-7 shrink-0 text-kobalt" />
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
          className="reddade group"
        >
          <span className="text-18 font-bold">{t('naechster')}</span>
          <span className="flex items-center gap-4 md:gap-6">
            <span lang={naechster.label.lang} className="reddade-wort">
              {naechster.label.text}
            </span>
            <ArrowRight aria-hidden className="size-9 shrink-0 md:size-14" />
          </span>
        </Link>
      ) : null}
    </nav>
  );
}
