import { ArrowUpRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

type Feld = {
  schluessel: string;
  href: string;
  neu?: boolean;
  /** Platz im Verbund (12 Spalten) */
  platz: string;
  /** Glasur: Fläche und Schrift */
  glasur: string;
  gitter: { art: OrnamentArt; groesse: number; winkel?: number; klasse: string };
  /** Arabisches Wort als Schriftbild (kein Korantext) */
  wort?: string;
};

/**
 * „Was Sie hier finden“ (Startseite, direkt unter der Bühne): sechs Einstiege als Verbund glasierter Platten – wie die
 * ineinandergreifenden Felder einer Kündekâri-Tür: verschieden groß, jede mit eigener Glasur und eigenem Gitter, zusammen
 * eine geschlossene Fläche (ADR 0055). Die Lern-App (Türkisch bleibt Türkisch, Deutsch und Englisch bekommen die deutsche
 * Oberfläche) steht nur mit dem Schalter `lernapp` da, sonst rückt „Kontakt“ nach. Fester Teil der Seite (kein Abschnitt
 * der sortierbaren Liste, F-40), ohne Programmcode im Browser; die ganze Platte ist der Link.
 */
export async function Ueberblick({ sprache }: { sprache: Locale }) {
  const [t, lernApp] = await Promise.all([getTranslations('start.ueberblick'), funktionAn('lernapp')]);
  const ziel = (z: Ziel) => pfadFuer(z, sprache);
  const felder: Feld[] = [
    {
      schluessel: 'quran',
      href: ziel('/quran'),
      platz: 'col-span-2 md:col-span-6 lg:col-span-7 lg:row-span-2 min-h-96',
      glasur: 'bg-gruen-950 text-weiss',
      gitter: { art: 'zwoelf', groesse: 300, winkel: 60, klasse: 'text-gold opacity-45' },
      wort: 'القرآن',
    },
    {
      ...(lernApp
        ? { schluessel: 'lernApp', href: `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}`, neu: true }
        : { schluessel: 'kontakt', href: ziel('/kontakt') }),
      platz: 'md:col-span-3 lg:col-span-5 min-h-56 md:min-h-72',
      glasur: 'bg-tuerkis-hell text-tinte',
      gitter: { art: 'feld36', groesse: 230, winkel: 63, klasse: 'text-gruen-800 opacity-25' },
    },
    {
      schluessel: 'elifbe',
      href: ziel('/elifbe'),
      platz: 'md:col-span-3 lg:col-span-5 min-h-56 md:min-h-72',
      glasur: 'bg-kobalt text-weiss',
      gitter: { art: 'acht', groesse: 96, winkel: 67.5, klasse: 'text-tuerkis-hell opacity-30' },
      wort: 'ا ب ت',
    },
    {
      schluessel: 'gebetszeiten',
      href: ziel('/gebetszeiten'),
      platz: 'max-md:col-span-2 md:col-span-2 lg:col-span-4 md:min-h-80',
      glasur: 'bg-licht-1 text-licht-text',
      gitter: { art: 'acht', groesse: 110, winkel: 70, klasse: 'text-licht-linie opacity-35' },
    },
    {
      schluessel: 'veranstaltungen',
      href: ziel('/veranstaltungen'),
      platz: 'max-md:col-span-2 md:col-span-2 lg:col-span-4 md:min-h-80',
      glasur: 'bg-koralle text-weiss',
      gitter: { art: 'zwoelf3', groesse: 150, winkel: 67.5, klasse: 'text-gold opacity-40' },
    },
    {
      schluessel: 'mitglied',
      href: ziel('/mitglied-werden'),
      platz: 'max-md:col-span-2 md:col-span-2 lg:col-span-4 md:min-h-80',
      glasur: 'bg-gold text-tinte',
      gitter: { art: 'zwoelf', groesse: 210, winkel: 70, klasse: 'text-gold-tief opacity-40' },
    },
  ];
  return (
    <section aria-labelledby="ueberblick-titel" className="bg-papier">
      <div className="flex flex-col gap-10 pt-abschnitt md:gap-14">
        <Abschnittskopf
          id="ueberblick-titel"
          titel={t('titel')}
          text={t('text')}
          className="mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8"
        />
        {/* Die Wand läuft von Fensterrand zu Fensterrand, die Fugen sind Papier */}
        <ul className="grid grid-cols-2 gap-1.5 md:grid-cols-6 md:gap-2 lg:grid-cols-12">
          {felder.map(({ schluessel, href, neu, platz, glasur, gitter, wort }) => (
            <li
              key={schluessel}
              className={cn(
                'group relative isolate flex flex-col justify-between gap-6 overflow-hidden p-5 md:gap-10 md:p-8 lg:p-10',
                platz,
                glasur,
              )}
            >
              <Gitter
                art={gitter.art}
                groesse={gitter.groesse}
                winkel={gitter.winkel}
                strich={1.6}
                className={cn(
                  'absolute inset-0 -z-10 size-full platte-auslauf motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-110',
                  gitter.klasse,
                )}
              />
              <div className="flex items-start justify-between gap-4">
                {wort ? (
                  <span
                    aria-hidden
                    lang="ar"
                    dir="rtl"
                    className={cn(
                      'font-kufi! leading-tight! font-semibold',
                      schluessel === 'quran' ? 'text-buehne text-gold' : 'text-36 whitespace-nowrap md:text-anzeige-64',
                    )}
                  >
                    {wort}
                  </span>
                ) : neu ? (
                  <span className="rounded-pill bg-tinte px-3 py-0.5 text-16 font-bold text-weiss">{t('neu')}</span>
                ) : (
                  <span />
                )}
                <span
                  aria-hidden
                  className={cn(
                    'flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45',
                    // Halbe Platte am Telefon: Buchstaben und Pfeil passen nicht nebeneinander
                    schluessel === 'elifbe' && 'max-md:hidden',
                  )}
                >
                  <ArrowUpRight className="size-6" />
                </span>
              </div>
              <div className="flex max-w-text flex-col gap-2">
                <h3
                  className={cn(
                    'leading-none font-bold wrap-break-word hyphens-auto',
                    schluessel === 'quran' ? 'text-display-1' : 'text-[clamp(1.75rem,2.9vw,3.25rem)]',
                    // Am Telefon stehen Lern-App und Elifbe nebeneinander
                    (schluessel === 'lernApp' || schluessel === 'elifbe' || schluessel === 'kontakt') && 'max-md:text-24',
                  )}
                >
                  <NextLink
                    href={href}
                    prefetch={false}
                    className="text-current no-underline outline-current after:absolute after:inset-0 hover:text-current"
                  >
                    {t(`${schluessel}.titel`)}
                  </NextLink>
                </h3>
                <p className="text-18 text-pretty md:text-20 md:leading-snug">{t(`${schluessel}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
