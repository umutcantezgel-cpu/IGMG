import { getLocale, getTranslations } from 'next-intl/server';
import { textMitSprache } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';

/** Glasuren der Wand: Grund mit Schrift, Farbe der Eckzwickel */
const GLASUR = [
  ['bg-zypresse text-weiss', 'bg-minze'],
  ['bg-gold text-tinte', 'bg-koralle'],
  ['bg-gruen-700 text-weiss', 'bg-gold'],
  ['bg-koralle text-weiss', 'bg-gold'],
  ['bg-minze text-tinte', 'bg-zypresse'],
  ['bg-salbei text-weiss', 'bg-minze'],
  ['bg-gruen-100 text-tinte', 'bg-gruen-700'],
] as const;
const ECKEN = ['-top-7 -left-7', '-top-7 -right-7', '-bottom-7 -left-7', '-bottom-7 -right-7'];
/** Der Titel füllt die erste Reihe auf, damit die Wand bei jeder Zahl von Angeboten ohne Lücke endet */
const BREITE_2 = ['col-span-2', 'col-span-1'];
const BREITE_4 = ['lg:col-span-4', 'lg:col-span-3', 'lg:col-span-2', 'lg:col-span-1'];
/** Browser trennen „Islamun-terricht“; das weiche Trennzeichen sitzt in der Wortfuge */
const anDerFuge = (text: string) => text.replaceAll('Islamunterricht', 'Islam\u00adunterricht');

/**
 * Angebote (Liste aus dem Seiteninhalt) als glasierte Wand: eine Fliese je Angebot, Kante an Kante, die Überschrift ist die
 * erste. Jede Fliese trägt nur Viertelsterne in den Ecken; erst in der Wand werden daraus ganze. Einträge mit Platzhaltern der
 * Gemeinde „[…]“ erscheinen nicht; ohne Angebote entfällt der Abschnitt.
 */
export async function Angebote({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('kontakt');
  const angebote = kontakt.angebote.map((angebot) => textMitSprache(angebot, sprache, { platzhalter: true })).filter((a) => a.text);
  if (angebote.length === 0) return null;
  const n = angebote.length;
  const ecken = (farbe: string) =>
    ECKEN.map((ort) => <span key={ort} aria-hidden className={cn('absolute size-14 sternform', ort, farbe)} />);
  return (
    <section aria-labelledby="kontakt-angebote" className="grid grid-cols-2 lg:auto-rows-fr lg:grid-cols-4">
      <div
        className={cn(
          'relative flex min-h-18 items-center overflow-clip bg-gruen-950 px-5 py-3 text-weiss md:min-h-56 md:p-10',
          BREITE_2[n % 2],
          BREITE_4[n % 4],
        )}
      >
        {ecken('bg-gruen-700')}
        <h2 id="kontakt-angebote" className="text-30 leading-none font-bold text-balance md:text-48">
          {t('angebote.titel')}
        </h2>
      </div>
      <ul className="contents">
        {angebote.map((angebot, i) => {
          const [grund, zwickel] = GLASUR[i % GLASUR.length];
          return (
            <li
              key={i}
              lang={angebot.lang}
              className={cn('relative flex min-h-18 items-center overflow-clip px-5 py-3 md:min-h-56 md:p-10', grund)}
            >
              {ecken(zwickel)}
              <span className="min-w-0 font-display text-18 leading-tight font-bold hyphens-auto md:text-24">
                {anDerFuge(angebot.text)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
