import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { Besuchsweg } from './Besuchsweg';

/**
 * „Besucher willkommen“ als Bruch der Seite: vollbreites Gold, der Titel riesig, darunter der Weg von der Straße bis auf den Teppich.
 * `mitKarte`: Solange es keinen Abschnitt „Anfahrt“ gibt, beantwortet „Hinkommen“ die Frage nach dem Weg und trägt den Anker #karte.
 */
export async function Besuch({ kontakt, mitKarte }: { kontakt: SeitenInhalt<'kontakt'>; mitKarte: boolean }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tr] = await Promise.all([getTranslations('kontakt'), getTranslations('raum')]);
  return (
    <section aria-labelledby="kontakt-besuch" className="goldbuehne overflow-clip text-tinte">
      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-abschnitt max-md:pt-12 md:px-8">
        <div className="grid items-end gap-x-16 gap-y-5 pb-10 max-md:gap-y-3 max-md:pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-x-10 lg:pb-12">
          <h2 id="kontakt-besuch" className="scroll-mt-32 text-display-1 font-bold text-balance">
            {t('besuch.titel')}
          </h2>
          <div className="flex flex-col items-start gap-2">
            <Text
              feld={kontakt.besuchstext}
              sprache={sprache}
              als="p"
              platzhalter
              className="max-w-text text-20 leading-snug text-pretty md:text-24"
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
        <div id={mitKarte ? 'karte' : undefined} className="scroll-mt-32">
          <Besuchsweg kontakt={kontakt} />
        </div>
      </div>
    </section>
  );
}
