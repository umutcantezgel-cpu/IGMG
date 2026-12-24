import '@/app/gestaltung/start.css';
import '@/app/gestaltung/torweg.css';
import '@/app/gestaltung/torerwacht.css';
import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { Himmel } from '@/components/website/ornament/Himmel';
import { PrayerTimesBar } from '@/components/website/PrayerTimesBar';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { hijriDatum, tageszeilen } from '@/lib/gebetszeiten/hijri';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { ladeGebetszeitenAbHeute } from '@/server/queries/gebetszeiten';
import { ramadanUm, tageVonBis } from '@/lib/kalender/ramadan';
import { BuehneZeit, type BuehneFasten } from './BuehneZeit';
import { FastenZeile } from './FastenZeile';
import { Portal } from './Portal';
import { ramadanImFenster } from './ramadan-fenster';
import { AssistentStern, StartAssistent } from './StartAssistent';

const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** Arabische Namen der sechs Zeiten (Wörter, kein Korantext) – gesetzt in der kufischen Titelschrift. */
const ARABISCH: Record<Gebet, string> = {
  imsak: 'إمساك',
  gunes: 'شروق',
  ogle: 'ظهر',
  ikindi: 'عصر',
  aksam: 'مغرب',
  yatsi: 'عشاء',
};

const WEG_KNOPF =
  'inline-flex min-h-14 druck items-center gap-3 rounded-pill font-bold no-underline transition duration-(--dauer-rueckmeldung)';
const WEG_HAUPT = `${WEG_KNOPF} bg-licht-knopf knopf-licht text-licht-knopf-text hover:text-licht-knopf-text`;
const WEG_UMRISS = `${WEG_KNOPF} border-2 border-licht-text/50 text-licht-text hover:border-licht-text hover:text-licht-text`;

/** Fliesen im Abstand 1, 2 und 3 um den Stern (dessen Fliese liegt auf 0–100) */
const RINGE = [
  'M-100-100H200V200H-100ZM0 0H100V100H0Z',
  'M-200-200H300V300H-200ZM-100-100H200V200H-100Z',
  'M-300-300H400V400H-300ZM-200-200H300V300H-200Z',
];

/**
 * Bühne der Startseite (ADR 0055): ein Himmel aus Fliesen in den Farben der laufenden Gebetszeit (`Himmel`). Die Sonne
 * steht dort, wo sie nach der Uhrzeit steht, und die Fugen leuchten nur in ihrem Umkreis. Alles daran ist Schmuck
 * (`aria-hidden`); Name, nächstes Gebet und Wege stehen als Text davor. Kein Bild, kein Skript außer der Uhrzeit.
 *
 * Torweg (Welle 13, `gestaltung/torweg.css`): Beim Rollen bleibt das Tor stehen, geht auf, und man tritt durch den Bogen in
 * den Gebetsraum (`raum`). Am Rechner steht die ganze Bühne samt Gebetsleiste, der Text geht Zeile für Zeile. Am Telefon stehen
 * Name, nächstes Gebet und Tor auf dem ersten Bildschirm; Einleitung, die sechs Zeiten des Tages und die zwei Wege, für die die
 * meisten kommen (Gebetszeiten, Kontakt), folgen hinter dem Tor. Ohne
 * `animation-timeline` und bei reduzierter Bewegung folgt der Raum als eigenes Bild unter dem Tor.
 */
export async function Buehne({ raum }: { raum: ReactNode }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tl, fenster, vorschau] = await Promise.all([
    getTranslations('start'),
    getTranslations('kopf'),
    getTranslations('leiste'),
    ladeGebetszeitenAbHeute(),
    funktionAn('ramadan_vorschau'),
  ]);
  const ramadan = ramadanImFenster(fenster.tage.map((d) => d.datum));
  // Nur, wenn der Ramadan im Fenster liegt oder die Vorschau an ist: sonst bleibt die Seite leicht
  const monat = ramadan.length ? ramadanUm(ramadan[0]) : null;
  const fasten: BuehneFasten | undefined =
    ramadan.length || vorschau
      ? {
          tage: Object.fromEntries(ramadan.map((d) => [d, hijriDatum(d).tag])),
          anzahl: monat ? tageVonBis(monat.von, monat.bis).length : 30,
          vorschau,
          href: pfadFuer('/ramadan', sprache),
          texte: {
            bisIftar: t('fasten.bisIftar'),
            bisImsak: t('fasten.bisImsak'),
            iftar: t('fasten.iftar'),
            tag: t('fasten.tag', { tag: '{tag}' }),
            reihe: t('fasten.reihe', { tag: '{tag}', anzahl: '{anzahl}' }),
            vorschauHinweis: t('fasten.vorschauHinweis'),
            zeigen: t('fasten.zeigen'),
            zurueck: t('fasten.zurueck'),
            ramadan: t('fasten.ramadan'),
          },
        }
      : undefined;
  return (
    <div className="torweg -mt-18 menu:-mt-20">
      <div className="torweg-halt">
        <section aria-labelledby="hero-titel" className="torweg-buehne relative isolate overflow-clip text-licht-text buehne-himmel">
          <div className="torweg-raster relative mx-auto grid max-w-(--container-inhalt) grid-cols-1 gap-3 px-4 pt-22 md:min-h-[min(56rem,calc(100svh-4rem))] md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-[auto_1fr_auto_auto] md:gap-x-8 md:gap-y-5 md:px-8 md:pt-26 md:pb-10 lg:gap-x-12">
            <div className="torweg-geht relative flex max-w-[60rem] flex-col gap-1 md:col-start-1 md:row-start-1 md:gap-6 lg:gap-5">
              <p className="text-18 font-bold text-licht-text-2 md:text-20">{t('willkommen')}</p>
              <h1
                id="hero-titel"
                className="-ml-[0.04em] text-buehne font-bold max-md:text-[length:min(var(--text-buehne),13.5vw)] md:text-[length:min(var(--text-buehne),15svh)]"
              >
                {t('titel')}
              </h1>
              <AssistentStern />
            </div>
            {/* Am Telefon steht das nächste Gebet als eine Zeile unter dem Namen, gleich darunter das Tor */}
            <PrayerTimesBar teil="telefon" />
            {fasten && ramadan.length ? (
              <FastenZeile
                tage={fenster.tage}
                referenz={fenster.referenz}
                fasten={fasten}
                imsak={tl('imsak')}
                dauer={{ std: tl('einheitStd'), min: tl('einheitMin') }}
              />
            ) : null}
            <div className="tor-weg">
              <div className="tor-halt">
                <Portal />
                {raum}
                <Himmel
                  id="buehne"
                  sonne
                  kante="var(--licht-1)"
                  auslauf="max-md:himmel-auslauf"
                  className="buehne-wand -z-1 max-md:top-auto max-md:h-[36rem]"
                />
                {/* Auftritt (`gestaltung/torerwacht.css`): drei Ringe Fugen um den Stern, das Muster ist das des Himmels */}
                <div aria-hidden className="torwacht-ringe buehne-wand himmel-raster absolute inset-0 -z-1 overflow-clip">
                  {RINGE.map((d, i) => (
                    <svg key={d} viewBox="-300 -300 700 700" style={{ '--i': i } as CSSProperties}>
                      <path d={d} fillRule="evenodd" fill="url(#buehne-l)" />
                    </svg>
                  ))}
                </div>
              </div>
            </div>
            <div className="torweg-danach">
              <p className="torweg-geht max-w-text text-20 leading-snug text-pretty md:col-start-1 md:row-start-2 lg:max-w-152 xl:text-24">
                {t('untertitel')}
              </p>
              <div className="torweg-geht md:col-start-1 md:row-start-3">
                <BuehneZeit
                  tage={fenster.tage}
                  referenz={fenster.referenz}
                  alleHref={pfadFuer('/gebetszeiten', sprache)}
                  fasten={fasten}
                  zeiten={<PrayerTimesBar teil="zeiten" />}
                  texte={{
                    naechstes: tl('naechstes'),
                    namen: Object.fromEntries(GEBETE.map((g) => [g, tl(g)])) as Record<Gebet, string>,
                    arabisch: ARABISCH,
                    verbleibt: tl('verbleibt', { zeit: '{zeit}' }),
                    verbleibtMorgen: tl('verbleibtMorgen', { zeit: '{zeit}' }),
                    alle: tl('alle'),
                    dauer: { std: tl('einheitStd'), min: tl('einheitMin') },
                    hinweis: null,
                    tageszeilen: tageszeilen(
                      fenster.tage.map((d) => d.datum),
                      LOCALE[sprache],
                    ),
                  }}
                />
              </div>
              <div className="torweg-geht flex flex-wrap gap-2 md:col-start-1 md:row-start-4 md:gap-3">
                {/*
                 * Am Telefon die zwei Wege, für die die meisten kommen; „Mitglied werden“ folgt gleich darunter als Kachel. Am
                 * Rechner ein einziger Knopf, alles andere steht im Menü darüber.
                 */}
                <Link href="/gebetszeiten" className={`${WEG_HAUPT} grow justify-center px-4 text-18 md:hidden`}>
                  {tk('gebetszeiten')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
                <Link href="/kontakt" className={`${WEG_UMRISS} grow justify-center px-4 text-18 md:hidden`}>
                  {tk('kontakt')}
                </Link>
                <Link href="/mitglied-werden" className={`${WEG_HAUPT} px-7 text-20 max-menu:px-5 max-menu:text-18 max-md:hidden`}>
                  {t('beitreten')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
                <StartAssistent />
              </div>
            </div>
          </div>
        </section>
        <PrayerTimesBar teil="breit" />
      </div>
    </div>
  );
}
