import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { hijriDatum, tageszeilen } from '@/lib/gebetszeiten/hijri';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';
import { ramadanUm, tageVonBis } from '@/lib/kalender/ramadan';
import { BuehneZeit, type BuehneFasten } from './BuehneZeit';
import { Portal } from './Portal';
import { ramadanImFenster } from './ramadan-fenster';
import { StartAssistent } from './StartAssistent';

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

/**
 * Bühne der Startseite (ADR 0055): ein Himmel aus Fliesen in den Farben der laufenden Gebetszeit (`Himmel`). Die Sonne
 * steht dort, wo sie nach der Uhrzeit steht, und die Fugen leuchten nur in ihrem Umkreis. Alles daran ist Schmuck
 * (`aria-hidden`); Name, nächstes Gebet und Wege stehen als Text davor. Kein Bild, kein Skript außer der Uhrzeit.
 *
 * Torweg (Welle 13, `gestaltung/torweg.css`): Beim Rollen bleibt das Tor stehen, geht auf, und man tritt durch den Bogen in
 * den Gebetsraum (`raum`). Am Rechner steht die ganze Bühne samt Gebetsleiste, am Telefon rollt der Text darüber hinweg. Ohne
 * `animation-timeline` und bei reduzierter Bewegung folgt der Raum als eigenes Bild unter dem Tor.
 */
export async function Buehne({ raum, leiste }: { raum: ReactNode; leiste: ReactNode }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tl, fenster, vorschau] = await Promise.all([
    getTranslations('start'),
    getTranslations('kopf'),
    getTranslations('leiste'),
    ladeGebetszeitenFenster(),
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
          <div className="torweg-raster relative mx-auto grid min-h-[min(56rem,calc(100svh-4rem))] max-w-(--container-inhalt) grid-rows-[1fr_auto] gap-8 px-4 pt-26 max-md:gap-5 max-md:pb-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-8 md:gap-y-6 md:px-8 md:pt-26 md:pb-10 lg:gap-x-12">
            <div className="torweg-text flex max-w-[60rem] flex-col gap-6 self-start max-md:gap-3 lg:gap-5">
              <p className="text-20 font-bold text-licht-text-2">{t('willkommen')}</p>
              <h1 id="hero-titel" className="-ml-[0.04em] text-buehne font-bold md:text-[length:min(var(--text-buehne),15svh)]">
                {t('titel')}
              </h1>
              <p className="max-w-text text-18 text-pretty md:text-20 md:leading-snug lg:max-w-152 xl:text-24">{t('untertitel')}</p>
            </div>
            <div className="torweg-text flex flex-col items-start gap-8 self-end max-md:items-stretch max-md:gap-5 lg:gap-5">
              <BuehneZeit
                tage={fenster.tage}
                referenz={fenster.referenz}
                alleHref={pfadFuer('/gebetszeiten', sprache)}
                fasten={fasten}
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
              {/* Am Telefon nebeneinander: beide Wege noch auf dem ersten Bildschirm */}
              <div className="flex flex-wrap gap-2 md:gap-3">
                <Link
                  href="/mitglied-werden"
                  className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-licht-knopf px-7 text-20 font-bold text-licht-knopf-text no-underline transition duration-(--dauer-rueckmeldung) hover:text-licht-knopf-text hover:opacity-90 max-md:grow max-md:justify-center max-md:gap-2 max-md:px-4 max-md:text-18 max-md:whitespace-nowrap"
                >
                  {t('beitreten')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
                <Link
                  href="/ueber-uns"
                  className="inline-flex min-h-14 druck items-center gap-3 rounded-pill border-2 border-licht-text/50 px-7 text-20 font-bold text-licht-text no-underline transition duration-(--dauer-rueckmeldung) hover:border-licht-text hover:text-licht-text max-md:justify-center max-md:bg-licht-2 max-md:px-5 max-md:text-18 max-md:whitespace-nowrap"
                >
                  {tk('ueberUns')}
                </Link>
                <StartAssistent />
              </div>
            </div>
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
            </div>
          </div>
        </section>
        {leiste}
      </div>
    </div>
  );
}
