import { ArrowRight, ArrowUp } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Raumbild } from '@/components/website/moschee/Raumbild';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';

/** „Besucher willkommen“ als Bruch der Seite: vollbreites Gold, der Titel riesig, rechts ein Blick in den gezeichneten Gebetsraum. */
export async function Besuch({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tr] = await Promise.all([getTranslations('kontakt'), getTranslations('raum')]);
  return (
    <section
      aria-labelledby="kontakt-besuch"
      className="goldbuehne grid overflow-clip text-tinte md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
    >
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
      <Link
        href="/moschee-entdecken"
        className="raum-buehne group relative block min-h-80 overflow-clip text-tinte no-underline md:min-h-full"
      >
        <Raumbild
          ausschnitt="1180 90 600 720"
          className="absolute inset-0 size-full transition-transform duration-(--dauer-moment) ease-standard motion-safe:group-hover:scale-103"
        />
        <span className="absolute right-4 bottom-4 inline-flex min-h-12 items-center gap-2 rounded-pill bg-gold px-6 text-18 font-bold transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-weiss">
          {tr('vorher')}
          <ArrowRight aria-hidden className="size-5" />
        </span>
      </Link>
    </section>
  );
}
