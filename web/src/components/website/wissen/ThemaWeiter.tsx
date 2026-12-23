import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';
import type { ThemaAnzeige } from './typen';

/**
 * Zwei große Zeilen unter dem Inhalt der Themenseite (ADR 0055): Links zum vorigen und nächsten Thema der Übersicht (Reihenfolge der Themen).
 * Fehlt eine Seite (erstes oder letztes Thema), nimmt die andere die ganze Breite. Über dem Namen steht klein „Vorheriges/Nächstes Thema“.
 * Server-Komponente.
 */
export async function ThemaWeiter({ vorher, naechster }: { vorher: ThemaAnzeige | null; naechster: ThemaAnzeige | null }) {
  if (!vorher && !naechster) return null;
  const t = await getTranslations('wissenThema');
  const linkKlasse =
    'flex min-w-0 items-center gap-5 border-t-2 border-tinte py-5 text-24 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand hover:text-tinte md:py-7 md:text-30';
  return (
    <nav
      aria-label={t('weitereThemen')}
      className={klassen('grid gap-x-12 border-b-2 border-tinte', vorher && naechster && 'md:grid-cols-2')}
    >
      {vorher ? (
        <Link href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: vorher.schluessel } }} rel="prev" className={linkKlasse}>
          <ArrowLeft aria-hidden className="size-8 shrink-0 text-kobalt" />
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
          className={`${linkKlasse} justify-between ${vorher ? 'md:justify-end md:text-right' : ''}`}
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-18 leading-normal font-normal text-tinte-2">{t('naechster')}</span>
            <span lang={naechster.label.lang} className="break-words">
              {naechster.label.text}
            </span>
          </span>
          <ArrowRight aria-hidden className="size-8 shrink-0 text-kobalt" />
        </Link>
      ) : null}
    </nav>
  );
}
