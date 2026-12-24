import '@/app/gestaltung/marken.css';
import { getLocale, getTranslations } from 'next-intl/server';
import { type DingName, dingFormen, Ding } from '@/components/website/ornament/Dinge';
import { Fliese } from '@/components/website/ornament/Fliese';
import { textMitSprache } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import { angabe } from '@/lib/inhalt/platzhalter';
import { cn } from '@/lib/utils';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { Markenrolle } from './Markenrolle';
import { Stempel } from './Stempel';

/** Welches Ding auf der Marke liegt, entscheidet ein Wort im deutschen Text; ohne Treffer trägt sie eine eigene Fliese */
const BILD: readonly [wort: RegExp, ding: DingName][] = [
  [/freitag|khutba|predigt/i, 'kanzel'],
  [/gebet/i, 'gebetsraum'],
  [/koran|elifbe/i, 'buch'],
  [/unterricht|kurs|schule/i, 'tafel'],
  [/hochzeit|zeremonie|nikah|fest/i, 'laterne'],
  [/beratung|seelsorge|gespräch/i, 'tee'],
  [/jugend|frauen|familie/i, 'zelt'],
  [/veranstaltung|kultur|ausflug/i, 'kalender'],
  [/bestattung|trauer/i, 'brunnen'],
  [/spende|hilfe/i, 'sadakastein'],
];
/** Browser trennen „Islamun-terricht“; das weiche Trennzeichen sitzt in der Wortfuge */
const anDerFuge = (text: string) => text.replaceAll('Islamunterricht', 'Islam\u00adunterricht');

export const hatMarken = (kontakt: SeitenInhalt<'kontakt'>) => kontakt.angebote.some((angebot) => angabe(angebot.de));

/**
 * Platz der Marke oben rechts auf dem Briefbogen; die Rolle klebt sie dorthin (sie füllt `#brief-marke`, sonst niemand). Ist der Brief
 * abgeschickt, kommt der Stempel darauf.
 */
export const Markenplatz = () => (
  <div aria-hidden className="markenplatz">
    <div id="brief-marke" className="markenplatz-feld" />
    <Stempel rund id="brief-stempel-bahn" className="markenstempel" />
  </div>
);

/**
 * Angebote der Gemeinde (Liste aus dem Seiteninhalt) als Rolle Briefmarken über dem Brief (Welle 27): Wer eine antippt, sieht sie auf
 * den Bogen fliegen, und der Betreff steht schon da. Einträge mit Platzhaltern der Gemeinde „[…]“ erscheinen nicht; ohne Angebote
 * entfallen Rolle und Platz.
 */
export async function Marken({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('kontakt.angebote');
  const angebote = kontakt.angebote
    .map((angebot) => ({ ...textMitSprache(angebot, sprache, { platzhalter: true }), wort: angebot.de ?? '' }))
    .filter((a) => a.text);
  if (angebote.length === 0) return null;
  return (
    <section aria-labelledby="kontakt-angebote" className="mx-auto flex max-w-(--container-inhalt) flex-col gap-6 pb-10 md:gap-8 md:pb-16">
      <div className="flex flex-col gap-3 px-4 text-weiss md:px-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2 id="kontakt-angebote" className="text-36 leading-none font-bold text-balance md:text-48">
          {t('titel')}
        </h2>
        <p id="kontakt-marken-hinweis" className="marken-hinweis max-w-einleitung text-20 leading-snug text-balance">
          {t('hinweis')}
        </p>
      </div>
      <Markenrolle
        marken={angebote.map(({ text, lang, wort }) => {
          const ding = BILD.find(([w]) => w.test(wort))?.[1];
          return {
            text,
            lang,
            gesagt: t('klebt', { thema: text }),
            gesicht: (
              <span className="marke-papier briefmarke" data-taglicht>
                <span className={cn('marke-bild', ding ? dingFormen(ding).grund : 'bg-gruen-700')}>
                  {ding ? (
                    <Ding name={ding} className="marke-ding" />
                  ) : (
                    <Fliese kennung={wort} ton="gruen" ausschnitt={260} className="size-full" />
                  )}
                </span>
                <span className="marke-wort">{anDerFuge(text)}</span>
              </span>
            ),
          };
        })}
      />
    </section>
  );
}
