import { ArrowUp } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Text } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';

/** „Besucher willkommen“ als Bruch der Seite: vollbreites Gold, der Titel riesig, rechts eine Fliesenfläche bis zum Rand. */
export async function Besuch({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('kontakt');
  return (
    <section aria-labelledby="kontakt-besuch" className="grid overflow-clip bg-gold text-tinte lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {/* Textkante auf der Inhaltsbreite: Die Spalte misst 60 % der Seite */}
      <div className="flex flex-col items-start gap-6 px-4 py-abschnitt md:px-8 lg:pr-16 lg:pl-[max(2rem,calc((100%/0.6-var(--container-inhalt))/2+2rem))]">
        <h2 id="kontakt-besuch" className="scroll-mt-32 text-display-1 font-bold text-balance">
          {t('besuch.titel')}
        </h2>
        <Text feld={kontakt.besuchstext} sprache={sprache} als="p" platzhalter className="max-w-text text-24 leading-snug text-pretty" />
        <a
          href="#nachricht"
          className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss max-md:w-full max-md:justify-center"
        >
          {t('besuch.vereinbaren')}
          <ArrowUp aria-hidden className="size-5" />
        </a>
      </div>
      <div aria-hidden className="relative min-h-48 lg:min-h-full">
        <Fliese kennung="kontakt-besuch" ton="koralle" className="absolute inset-0 size-full" />
      </div>
    </section>
  );
}
