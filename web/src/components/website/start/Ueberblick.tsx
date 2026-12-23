import { ArrowUpRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { GEBETE } from '@/lib/gebetszeiten/typen';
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
 * eine geschlossene Fläche (ADR 0055). Am Telefon steht der Titel oben und die Platten schieben sich beim Rollen übereinander
 * (`plattenfaecher`, start.css): Am Ende stehen alle sechs Wege als Register da. Die Lern-App (Türkisch bleibt Türkisch, Deutsch und Englisch bekommen die deutsche
 * Oberfläche) steht nur mit dem Schalter `lernapp` da, sonst rückt „Kontakt“ nach. Fester Teil der Seite (kein Abschnitt
 * der sortierbaren Liste, F-40), ohne Programmcode im Browser; die ganze Platte ist der Link.
 */
export async function Ueberblick({ sprache }: { sprache: Locale }) {
  const [t, lernApp] = await Promise.all([getTranslations('start.ueberblick'), funktionAn('lernapp')]);
  const ziel = (z: Ziel) => pfadFuer(z, sprache);
  const langerTitel = (schluessel: string) => t(`${schluessel}.titel`).length > 16;
  const felder: Feld[] = [
    {
      schluessel: 'quran',
      href: ziel('/quran'),
      platz: 'min-h-92 md:col-span-6 md:min-h-96 lg:col-span-7 lg:row-span-2',
      glasur: 'bg-gruen-950 text-weiss',
      gitter: { art: 'acht', groesse: 180, winkel: 67.5, klasse: 'text-gold opacity-45' },
      wort: 'القرآن',
    },
    {
      ...(lernApp
        ? { schluessel: 'lernApp', href: `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}`, neu: true }
        : { schluessel: 'kontakt', href: ziel('/kontakt') }),
      platz: 'md:col-span-3 lg:col-span-5 min-h-60 md:min-h-72',
      glasur: 'bg-tuerkis-hell text-tinte',
      gitter: { art: 'feld36', groesse: 230, winkel: 63, klasse: 'text-gruen-800 opacity-25' },
    },
    {
      schluessel: 'elifbe',
      href: ziel('/elifbe'),
      platz: 'md:col-span-3 lg:col-span-5 min-h-60 md:min-h-72',
      glasur: 'bg-kobalt text-weiss',
      gitter: { art: 'acht', groesse: 96, winkel: 67.5, klasse: 'text-tuerkis-hell opacity-30' },
      wort: 'ا ب ت',
    },
    {
      schluessel: 'gebetszeiten',
      href: ziel('/gebetszeiten'),
      platz: 'min-h-60 md:col-span-2 lg:col-span-4 md:min-h-80',
      glasur: 'bg-licht-1 text-licht-text',
      gitter: { art: 'acht', groesse: 110, winkel: 67.5, klasse: 'text-licht-linie opacity-35' },
    },
    {
      schluessel: 'veranstaltungen',
      href: ziel('/veranstaltungen'),
      platz: 'min-h-60 md:col-span-2 lg:col-span-4 md:min-h-80',
      glasur: 'bg-koralle text-weiss',
      gitter: { art: 'zwoelf3', groesse: 150, winkel: 67.5, klasse: 'text-gold opacity-40' },
    },
    {
      schluessel: 'mitglied',
      href: ziel('/mitglied-werden'),
      platz: 'min-h-60 md:col-span-2 lg:col-span-4 md:min-h-80',
      glasur: 'bg-gold text-tinte',
      gitter: { art: 'acht', groesse: 131, winkel: 67.5, klasse: 'text-gold-tief opacity-40' },
    },
  ];
  return (
    <section aria-labelledby="ueberblick-titel" className="bg-papier">
      <div className="flex flex-col gap-8 pt-abschnitt md:gap-14">
        <Abschnittskopf
          id="ueberblick-titel"
          titel={t('titel')}
          text={t('text')}
          className="mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8"
        />
        {/* Die Wand läuft von Fensterrand zu Fensterrand, die Fugen sind Papier */}
        <ul className="plattenfaecher flex flex-col gap-1.5 md:grid md:grid-cols-6 md:gap-2 lg:grid-cols-12">
          {felder.map(({ schluessel, href, neu, platz, glasur, gitter, wort }, i) => (
            <li
              key={schluessel}
              style={{ '--platz': i } as CSSProperties}
              className={cn(
                'group relative isolate flex flex-col-reverse justify-between gap-5 overflow-hidden px-4 pb-6 md:flex-col md:gap-10 md:p-8 lg:p-10',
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
                  'platte-gitter absolute inset-0 -z-10 size-full platte-auslauf motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-110',
                  gitter.klasse,
                )}
              />
              {/* Telefon: Der Titel steht oben im Streifen, das Schriftbild unten; Pfeil und „Neu“ stehen im Streifen */}
              <div className="flex items-start justify-between gap-4 max-md:justify-end">
                {wort ? (
                  <span
                    aria-hidden
                    lang="ar"
                    dir="rtl"
                    className={cn(
                      'font-kufi! leading-tight! font-semibold',
                      schluessel === 'quran' ? 'text-buehne text-gold max-md:text-anzeige-96' : 'text-anzeige-64 whitespace-nowrap',
                    )}
                  >
                    {wort}
                  </span>
                ) : neu ? (
                  <span
                    className={cn(
                      'rounded-pill bg-tinte px-3 py-0.5 text-16 font-bold text-weiss',
                      // Neben einem langen Titel (tr „Öğrenme uygulaması“) ist im Streifen kein Platz: Dann steht das Schild unten
                      langerTitel(schluessel) ? 'max-md:mr-auto' : 'max-md:absolute max-md:top-3.5 max-md:right-17',
                    )}
                  >
                    {t('neu')}
                  </span>
                ) : (
                  <span className="max-md:hidden" />
                )}
                {schluessel === 'gebetszeiten' ? <Tagesband /> : null}
                <span
                  aria-hidden
                  className={cn(
                    'flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45',
                    'max-md:absolute max-md:top-2 max-md:right-4 max-md:size-10',
                  )}
                >
                  <ArrowUpRight className="size-6" />
                </span>
              </div>
              <div className="flex max-w-text flex-col gap-2 max-md:gap-0.5">
                <h3
                  className={cn(
                    'leading-none font-bold wrap-break-word hyphens-auto',
                    schluessel === 'quran' ? 'md:text-display-1' : 'md:text-[clamp(1.75rem,2.9vw,3.25rem)]',
                    'max-md:flex max-md:min-h-14 max-md:items-center max-md:pr-14',
                    langerTitel(schluessel) ? 'max-md:text-24' : 'max-md:text-30',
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
                <p className="text-18 text-pretty max-md:max-w-[17.5rem] md:text-20 md:leading-snug">{t(`${schluessel}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Telefon: die sechs Himmel des Tages als Band am Fuß der Platte „Gebetszeiten“ (Schmuck) */
function Tagesband() {
  return (
    <span aria-hidden className="absolute inset-x-0 bottom-0 flex h-20 md:hidden">
      {GEBETE.map((g) => (
        <span key={g} data-licht={g} className="grow buehne-himmel" />
      ))}
    </span>
  );
}
