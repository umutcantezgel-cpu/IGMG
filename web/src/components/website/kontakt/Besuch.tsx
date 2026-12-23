import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { Besuchsweg } from './Besuchsweg';

/** „Besucher willkommen“ als Bruch der Seite: vollbreites Gold, der Titel riesig, darunter der Weg von der Straße bis auf den Teppich. */
export async function Besuch({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tr] = await Promise.all([getTranslations('kontakt'), getTranslations('raum')]);
  return (
    <section aria-labelledby="kontakt-besuch" className="goldbuehne overflow-clip text-tinte">
      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-abschnitt md:px-8">
        <div className="grid items-end gap-x-16 gap-y-5 pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-x-10 lg:pb-12">
          <h2 id="kontakt-besuch" className="scroll-mt-32 text-display-1 font-bold text-balance">
            {t('besuch.titel')}
          </h2>
          <div className="flex flex-col items-start gap-2">
            <Text
              feld={kontakt.besuchstext}
              sprache={sprache}
              als="p"
              platzhalter
              className="max-w-text text-24 leading-snug text-pretty"
            />
            <Link
              href="/moschee-entdecken"
              className="inline-flex min-h-12 items-center gap-2 text-20 font-bold text-current underline decoration-current decoration-2 underline-offset-6 hover:text-current hover:decoration-4"
            >
              {tr('vorher')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
        <Besuchsweg kontakt={kontakt} />
      </div>
    </section>
  );
}
