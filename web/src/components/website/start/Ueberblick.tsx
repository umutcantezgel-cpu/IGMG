import '@/app/gestaltung/kacheln.css';
import { ArrowUpRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';
import {
  FreierPlatz,
  Klassentuerchen,
  KoranLeseband,
  Lernkarten,
  NaechsterTerminBlatt,
  NaechsteZeit,
  Schreibzeile,
  SurenPfeiler,
} from './Kachelbilder';

type Feld = {
  schluessel: string;
  href: string;
  neu?: boolean;
  /** Platz im Verbund: 12 Spalten im Inhalt, dazu am Rechner je eine Randspalte (`.plattenfaecher`, kacheln.css) */
  platz: string;
  /** Glasur: Fläche und Schrift */
  glasur: string;
  gitter: { art: OrnamentArt; groesse: number; winkel?: number; klasse: string };
  /** Gegenstand der Kachel (`Kachelbilder.tsx`) */
  bild?: ReactNode;
  /** Der Gegenstand steht auf der Unterkante der Kachel; der Text rückt um seine Höhe nach oben */
  sockel?: string;
  /** Auch am Rechner steht der Titel oben und der Gegenstand unten (untere Reihe: drei Titel auf einer Linie) */
  oben?: boolean;
};

/**
 * „Was Sie hier finden“ (Startseite, direkt unter der Bühne): sieben Einstiege als Verbund glasierter Platten – wie die
 * ineinandergreifenden Felder einer Kündekâri-Tür: verschieden groß, jede mit eigener Glasur und eigenem Gitter, zusammen
 * eine geschlossene Fläche (ADR 0055). Am Telefon steht der Titel oben und die Platten schieben sich beim Rollen übereinander
 * (`plattenfaecher`, kacheln.css): Am Ende stehen alle Wege als Register da. Unten schließt „Unterricht für Kinder“ mit den drei Klassentüren die Wand über die ganze Breite ab. Die Lern-App (Türkisch bleibt Türkisch, Deutsch und Englisch bekommen die deutsche
 * Oberfläche) steht nur mit dem Schalter `lernapp` da, sonst rückt „Kontakt“ nach. Fester Teil der Seite (kein Abschnitt
 * der sortierbaren Liste, F-40), ohne Programmcode im Browser; die ganze Platte ist der Link.
 */
export async function Ueberblick({ sprache }: { sprache: Locale }) {
  const [t, tk, lernApp] = await Promise.all([
    getTranslations('start.ueberblick'),
    getTranslations('korankurse.platte'),
    funktionAn('lernapp'),
  ]);
  const ziel = (z: Ziel) => pfadFuer(z, sprache);
  /** Die Platte „Unterricht“ hat ihre Texte beim Bereich Korankurse (`messages/bereiche/korankurse.json`) */
  const text = (schluessel: string, teil: 'titel' | 'text') => (schluessel === 'unterricht' ? tk(teil) : t(`${schluessel}.${teil}`));
  const langerTitel = (schluessel: string) => text(schluessel, 'titel').length > 16;
  const felder: Feld[] = [
    {
      schluessel: 'quran',
      href: ziel('/quran'),
      platz: 'kachel-links min-h-92 md:col-span-6 md:min-h-[34rem] lg:col-[1/span_8] lg:row-span-2',
      glasur: 'bg-gruen-950 text-weiss',
      gitter: { art: 'acht', groesse: 180, winkel: 67.5, klasse: 'text-gold opacity-30' },
      sockel: '[--sockel:5.5rem] md:[--sockel:11rem]',
      bild: (
        <>
          <span aria-hidden lang="ar" dir="rtl" className="kachel-wort font-kufi! leading-tight! font-semibold text-gold">
            القرآن
          </span>
          <SurenPfeiler />
        </>
      ),
    },
    {
      ...(lernApp
        ? { schluessel: 'lernApp', href: `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}`, neu: true }
        : { schluessel: 'kontakt', href: ziel('/kontakt') }),
      platz: 'kachel-rechts min-h-60 md:col-span-3 md:min-h-72 lg:col-[9/span_6]',
      glasur: 'bg-minze text-tinte',
      gitter: { art: 'feld36', groesse: 230, winkel: 63, klasse: 'text-gruen-800 opacity-25' },
      bild: lernApp ? <Lernkarten /> : undefined,
    },
    {
      schluessel: 'elifbe',
      href: ziel('/elifbe'),
      platz: 'kachel-rechts min-h-60 md:col-span-3 md:min-h-72 lg:col-[9/span_6]',
      glasur: 'bg-zypresse text-weiss',
      gitter: { art: 'acht', groesse: 96, winkel: 67.5, klasse: 'text-minze opacity-20' },
      bild: <Schreibzeile />,
    },
    {
      schluessel: 'gebetszeiten',
      href: ziel('/gebetszeiten'),
      oben: true,
      platz: 'kachel-links min-h-60 md:col-span-2 md:min-h-80 lg:col-[1/span_5]',
      glasur: 'bg-licht-1 text-licht-text',
      gitter: { art: 'acht', groesse: 110, winkel: 67.5, klasse: 'text-licht-linie opacity-20' },
      sockel: '[--sockel:4rem] md:[--sockel:5.5rem]',
      bild: <NaechsteZeit />,
    },
    {
      schluessel: 'veranstaltungen',
      href: ziel('/veranstaltungen'),
      oben: true,
      platz: 'min-h-60 md:col-span-2 md:min-h-80 lg:col-[6/span_4]',
      glasur: 'bg-koralle text-weiss',
      gitter: { art: 'zwoelf3', groesse: 150, winkel: 67.5, klasse: 'text-gold opacity-25' },
      bild: <NaechsterTerminBlatt sprache={sprache} />,
    },
    {
      schluessel: 'mitglied',
      href: ziel('/mitglied-werden'),
      oben: true,
      platz: 'kachel-rechts min-h-60 md:col-span-2 md:min-h-80 lg:col-[10/span_5]',
      glasur: 'bg-gold text-tinte',
      gitter: { art: 'acht', groesse: 131, winkel: 67.5, klasse: 'text-gold-tief opacity-25' },
      sockel: '[--sockel:8.5rem] md:[--sockel:9.5rem]',
      bild: <FreierPlatz />,
    },
    {
      schluessel: 'unterricht',
      href: ziel('/bildung/korankurse'),
      platz: 'kachel-links kachel-rechts kachel-unterricht md:col-span-6 lg:col-[1/-1]',
      glasur: 'bg-salbei text-weiss',
      gitter: { art: 'acht', groesse: 150, winkel: 67.5, klasse: 'text-minze opacity-25' },
      bild: <Klassentuerchen />,
    },
  ];
  return (
    <section aria-labelledby="ueberblick-titel" className="bg-papier pb-1.5 md:pb-2">
      <div className="flex flex-col gap-8 pt-abschnitt md:gap-14">
        <Abschnittskopf
          id="ueberblick-titel"
          titel={t('titel')}
          text={t('text')}
          className="mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8"
        />
        {/* Die Wand läuft von Fensterrand zu Fensterrand, Schrift und Bild beginnen auf der Inhaltskante; die Fugen sind Papier */}
        <ul className="plattenfaecher flex flex-col gap-1.5 md:grid md:grid-cols-6 md:gap-2">
          {felder.map(({ schluessel, href, neu, platz, glasur, gitter, bild, sockel, oben }, i) => (
            <li
              key={schluessel}
              style={{ '--platz': i } as CSSProperties}
              className={cn(
                'group glanz relative isolate flex flex-col-reverse justify-between gap-5 overflow-hidden px-4 pb-6 md:gap-10 md:p-8 lg:p-10',
                !oben && 'md:flex-col',
                platz,
                glasur,
                sockel && `kachel-sockel ${sockel}`,
              )}
            >
              <Gitter
                art={gitter.art}
                groesse={gitter.groesse}
                winkel={gitter.winkel}
                strich={1.6}
                className={cn(
                  'platte-gitter absolute inset-0 -z-10 size-full platte-auslauf motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-focus-within:scale-110 motion-safe:group-hover:scale-110',
                  gitter.klasse,
                )}
              />
              {/* Telefon: Der Titel steht oben im Streifen, der Gegenstand unten; Pfeil und „Neu“ stehen im Streifen */}
              <div className="flex items-start justify-between gap-4">
                {bild ?? <span className="max-md:hidden" />}
                {/* Bis 80rem ist neben den Karten kein Platz für beide: „Neu“ steht dann unter dem Pfeil */}
                <div className="flex shrink-0 items-center gap-4 max-md:contents md:max-xl:flex-col-reverse md:max-xl:items-end">
                  {neu ? (
                    <span
                      className={cn(
                        'rounded-pill bg-tinte px-3 py-0.5 text-16 font-bold text-weiss',
                        // Neben einem langen Titel (tr „Öğrenme uygulaması“) ist im Streifen kein Platz: Dann steht das Schild unten
                        langerTitel(schluessel) ? 'max-md:ml-auto' : 'max-md:absolute max-md:top-3.5 max-md:right-17',
                      )}
                    >
                      {t('neu')}
                    </span>
                  ) : null}
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-focus-within:rotate-45 motion-safe:group-hover:rotate-45',
                      'max-md:absolute max-md:top-2 max-md:right-4 max-md:size-10',
                      // Das Lesebändchen läuft hinter dem Pfeil durch wie durch einen Ring
                      schluessel === 'quran' && 'bg-gruen-950',
                      oben && 'kachel-pfeil md:max-xl:hidden xl:absolute xl:top-8',
                    )}
                  >
                    <ArrowUpRight className="size-6" />
                  </span>
                </div>
              </div>
              <div className="flex max-w-text flex-col gap-2 max-md:gap-0.5">
                <h3
                  className={cn(
                    'leading-none font-bold wrap-break-word hyphens-auto',
                    schluessel === 'quran'
                      ? 'md:text-display-1'
                      : oben
                        ? 'md:text-[clamp(1.75rem,min(2.5vw,var(--container-inhalt)*0.0265),3rem)] xl:pr-12'
                        : 'md:text-[clamp(1.75rem,2.9vw,3.25rem)]',
                    'max-md:flex max-md:min-h-14 max-md:items-center max-md:pr-14',
                    langerTitel(schluessel) ? 'max-md:text-24' : 'max-md:text-30',
                  )}
                >
                  <NextLink
                    href={href}
                    prefetch={false}
                    className="text-current no-underline outline-current after:absolute after:inset-0 hover:text-current"
                  >
                    {text(schluessel, 'titel')}
                  </NextLink>
                </h3>
                <p className="text-18 text-pretty max-md:max-w-[17.5rem] md:text-20 md:leading-snug">{text(schluessel, 'text')}</p>
              </div>
              {schluessel === 'quran' ? <KoranLeseband sprache={sprache} /> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
