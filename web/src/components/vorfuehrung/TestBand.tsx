import { FlaskConical } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { gewaehlterTestzugang } from '@/lib/vorfuehrung/sitzung';

/**
 * Band der Vorführung mit Testzugang (ADR 0052) über den Bereichen hinter der Anmeldung: Beispieldaten, Änderungen
 * bleiben nicht – und der Weg zurück zur Wahl des Zugangs. Am Telefon eine Zeile, der ganze Satz öffnet sich auf Tipp.
 * Spricht die Sprache der Seite und druckt nicht mit. Außerhalb der Vorführung nichts.
 */
export async function TestBand() {
  if (!vorfuehrung()) return null;
  const t = await getTranslations('testband');
  const konto = await gewaehlterTestzugang();
  return (
    <aside className="bg-gold text-tinte print:hidden">
      <div className="mx-auto flex max-w-(--container-inhalt) items-center gap-x-4 px-4 text-16 md:gap-x-6 md:px-8 md:py-2 gross:flex-wrap">
        <button
          type="button"
          popoverTarget="testband-satz"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 font-bold underline decoration-dotted underline-offset-4 md:hidden"
        >
          <FlaskConical aria-hidden className="size-5 shrink-0" />
          {t('kurz')}
        </button>
        <p
          id="testband-satz"
          popover="auto"
          className="fixed inset-x-4 top-14 m-0 w-auto rounded-md border-2 border-tinte bg-gold p-4 font-bold text-tinte md:hidden"
        >
          {t('satz')}
        </p>
        <p className="hidden items-center gap-2 font-bold md:flex">
          <FlaskConical aria-hidden className="size-5 shrink-0" />
          {t('satz')}
        </p>
        {konto ? (
          <p className="min-w-0 truncate md:shrink-0 gross:sr-only">
            <span className="max-lg:sr-only">{t('angemeldetAls')} </span>
            {t(`konten.${konto.schluessel}.name`)}
          </p>
        ) : null}
        <NextLink
          href="/verwaltung/anmelden"
          prefetch={false}
          className="inline-flex min-h-11 shrink-0 items-center font-bold text-tinte hover:text-tinte max-md:ms-auto"
        >
          <span className="md:hidden">{t('wechselnKurz')}</span>
          <span className="max-md:sr-only">{t('wechseln')}</span>
        </NextLink>
      </div>
    </aside>
  );
}
