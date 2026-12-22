import { ArrowRight, Info } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Himmel } from '@/components/website/ornament/Himmel';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { festgruss } from '@/lib/kalender/festgruss';
import { tagPlus } from '@/lib/kalender/raster';
import { lesbar } from '@/lib/ornament/lichtschrift';
import { ladeBesondereTage } from '@/server/queries/kalender';
import { Lichtschrift } from './Lichtschrift';
import { NurZwischen } from './NurZwischen';

/** Eine Zeile auf breiten Schirmen, umbrochen am Telefon */
const FASSUNGEN = [
  { breite: 1600, hoehe: 300, klasse: 'max-md:hidden' },
  { breite: 700, hoehe: 440, klasse: 'md:hidden' },
] as const;
const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/**
 * Nachtband mit Lichtschrift (Mahya, ADR 0055): ein Gruß an Seilen über die ganze Breite, darunter Titel, Text und der Weg
 * zur eigenen Grußkarte. Beim Heranrollen gehen die Lampen nacheinander an.
 */
async function Nachtband({
  id,
  schrift,
  titel,
  karte,
  kante,
  children,
}: {
  id: string;
  schrift: string;
  titel: string;
  /** Anker der Grußkarte */
  karte: string;
  /** Farbe der folgenden Fläche */
  kante: string;
  children: ReactNode;
}) {
  const t = await getTranslations('grusskarte');
  const text = lesbar(schrift);
  return (
    <section
      data-licht="yatsi"
      aria-labelledby={`${id}-titel`}
      className="lichterband relative isolate overflow-clip bg-(image:--licht-himmel) text-licht-text print:hidden"
    >
      <Himmel
        id={id}
        reihen={[6, 7, 8]}
        kante={kante}
        auslauf="himmel-auslauf"
        className="top-auto -z-10 h-48 md:h-72 [&_.buehne-schein]:hidden"
      />
      {FASSUNGEN.map((f) => (
        <svg
          key={f.breite}
          viewBox={`0 0 ${f.breite} ${f.hoehe}`}
          role="img"
          aria-label={t('band.bild', { text: schrift })}
          className={`${f.klasse} mt-4 block h-auto w-full md:mt-8`}
        >
          <Lichtschrift text={text} kasten={{ x: 60, y: 20, breite: f.breite - 120, hoehe: f.hoehe - 30 }} rand={70} />
        </svg>
      ))}
      <div className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-14 gap-y-5 px-4 pt-6 pb-40 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:px-8 md:pt-12 md:pb-52">
        <h2 id={`${id}-titel`} className="text-display-1 font-bold text-balance">
          {titel}
        </h2>
        <div className="flex flex-col items-start gap-6">
          {children}
          <Link
            href={{ pathname: '/grusskarte', hash: karte }}
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-licht-knopf px-7 text-20 font-bold text-licht-knopf-text no-underline outline-licht-text transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
          >
            {t('band.knopf')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Ramadan-Seite: „Hoş geldin Ramazan“ und was eine Mahya ist. */
export async function Lichterband({ kante }: { kante: string }) {
  const t = await getTranslations('grusskarte');
  return (
    <Nachtband id="lichterband" schrift="Hoş geldin Ramazan" titel={t('band.titel')} karte="ramazan" kante={kante}>
      <p className="text-20 leading-einleitung text-licht-text-2">{t('band.text')}</p>
    </Nachtband>
  );
}

/**
 * Startseite: An Kandil, zum Ramadan und an Bayram hängt der Gruß der Gemeinde über den Einstiegen; an allen anderen Tagen
 * steht hier nichts. Tage aus dem Kalender, unbestätigte mit „vorläufig“.
 */
export async function Festband({ heute, kante }: { heute: string; kante: string }) {
  const fest = festgruss(await ladeBesondereTage(tagPlus(heute, -5), tagPlus(heute, 5)), heute);
  if (!fest) return null;
  const [t, sprache] = await Promise.all([getTranslations('kalender'), getLocale() as Promise<Locale>]);
  const { tag } = fest;
  const titel = tag.schluessel ? { text: t(`tage.${tag.schluessel}`) } : textMitSprache(tag.titel, sprache);
  const datum = (d: string) =>
    new Intl.DateTimeFormat(LOCALE[sprache], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
      new Date(`${d}T00:00:00Z`),
    );
  return (
    <NurZwischen von={fest.von} bis={fest.bis} heute={heute}>
      <Nachtband id="festband" schrift={fest.text} titel={titel.text} karte={fest.karte} kante={kante}>
        <p className="flex flex-col gap-1">
          <time dateTime={tag.datum} className="font-display text-24 leading-tight font-bold md:text-30">
            {tag.tage > 1 ? `${datum(tag.datum)} – ${datum(fest.bis)}` : datum(tag.datum)}
          </time>
          {tag.vorlaeufig ? (
            <span className="flex items-start gap-2 text-18 text-licht-text-2">
              <Info aria-hidden className="mt-1 size-5 shrink-0" />
              {t('vorlaeufigLang')}
            </span>
          ) : null}
        </p>
      </Nachtband>
    </NurZwischen>
  );
}
