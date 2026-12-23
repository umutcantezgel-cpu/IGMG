import { getLocale, getTranslations } from 'next-intl/server';
import { Stern8 } from '@/components/website/Icons';
import { textMitSprache } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';

/**
 * Angebote (Liste aus dem Seiteninhalt) als großer laufender Satz mit Achtsternen dazwischen statt einer Tabelle. Einträge mit Platzhaltern der
 * Gemeinde „[…]“ erscheinen nicht; ohne Angebote entfällt der Abschnitt.
 */
export async function Angebote({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('kontakt');
  const angebote = kontakt.angebote.map((angebot) => textMitSprache(angebot, sprache, { platzhalter: true })).filter((a) => a.text);
  if (angebote.length === 0) return null;
  return (
    <section aria-labelledby="kontakt-angebote" className="flex flex-col gap-8 max-md:gap-5">
      <h2 id="kontakt-angebote" className="text-display-2 font-bold text-balance">
        {t('angebote.titel')}
      </h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-2.5 font-display text-20 leading-tight font-medium md:gap-x-10 md:gap-y-5 md:max-xl:grid md:max-xl:grid-cols-2 md:max-xl:text-24 xl:text-36">
        {angebote.map((angebot, nummer) => (
          <li key={nummer} lang={angebot.lang} className="flex items-start gap-2 md:gap-4">
            <Stern8 aria-hidden className="size-4 shrink-0 translate-y-1 text-koralle md:max-xl:size-5 xl:size-7 xl:translate-y-2" />
            {angebot.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
