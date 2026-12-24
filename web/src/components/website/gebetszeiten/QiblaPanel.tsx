import { Compass, ExternalLink } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Text } from '@/components/website/Text';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { qiblaRichtung } from '@/lib/gebetszeiten/berechnung';
import { QIBLA_STAEDTE } from '@/lib/gebetszeiten/qibla-orte';
import type { Sprache } from '@/lib/i18n/inhalt';
import { QiblaInformation } from './QiblaInformation';
import { QiblaKompassAnsicht, type QiblaKompassTexte } from './QiblaKompassAnsicht';
import { QiblaKompassBeiBedarf } from './QiblaKompassBeiBedarf';
import { QiblaScheibe } from './QiblaScheibe';

export type QiblaPanelProps = {
  sprache: Sprache;
  /** Ortsname aus der Datenbank: Deutsch Pflicht, tr/en mit sichtbarem Rückfall. */
  ort: Mehrsprachig;
  /** Breite und Länge des gewählten Ortes in Grad (Zahl). */
  breite: number;
  laenge: number;
};

const HIMMEL = ['n', 'no', 'o', 'so', 's', 'sw', 'w', 'nw'] as const;

/** Zahl mit festen Nachkommastellen in der Sprache der Seite (de/tr: Komma, en: Punkt). */
function zahl(wert: number, sprache: Sprache, nachkommastellen: number): string {
  return new Intl.NumberFormat(sprache, {
    minimumFractionDigits: nachkommastellen,
    maximumFractionDigits: nachkommastellen,
  }).format(wert);
}

/**
 * Tab „Qibla“: links die Kıblenümâ auf einer grünen Platte (`QiblaScheibe`), rechts die Angaben als Zeilen. Die Richtung zur Kaaba wird fest mit qiblaRichtung()
 * berechnet (K-08). Der Kompass hört erst nach einem Klick auf die Lagesensoren.
 */
export async function QiblaPanel({ sprache, ort, breite, laenge }: QiblaPanelProps) {
  const t = await getTranslations('gebetszeitenQibla');
  const winkel = qiblaRichtung(breite, laenge);
  const winkelGanz = zahl(Math.round(winkel), sprache, 0);
  const kompass: QiblaKompassTexte = {
    dialAria: t('dial_aria', { winkel: winkelGanz }),
    dialNord: t('dial_nord'),
    winkelKurz: t('winkel_kurz', { winkel: winkelGanz }),
    aktivieren: t('kompass_aktivieren'),
    beenden: t('kompass_beenden'),
    hinweis: t('kompass_hinweis'),
    startet: t('kompass_startet'),
    aktiv: t('kompass_aktiv'),
    verweigert: t('kompass_verweigert'),
    fehlt: t('kompass_fehlt'),
  };
  const scheibe = (
    <QiblaScheibe
      // Auf dem Streifen nur die Stadt („Wetzlar, Deutschland“ → „Wetzlar“)
      ort={(ort[sprache] || ort.de).split(',')[0]}
      winkel={winkel}
      staedte={QIBLA_STAEDTE.map((s) => ({
        id: s.id,
        name: t(`staedte.${s.id}`),
        winkel: qiblaRichtung(s.breite, s.laenge),
        weit: 'weit' in s,
      }))}
      himmel={HIMMEL.map((h) => t(`himmel.${h}`))}
    />
  );
  /** Symbol im Knopf auf dem Server gerendert: lucide bleibt aus dem Browser-Code (H-L01, JS ≤ 180 kB gz). */
  const symbol = <Compass aria-hidden className="size-5" />;
  return (
    <div className="grid items-stretch gap-x-14 gap-y-10 lg:grid-cols-2">
      <section className="relative isolate -mx-4 flex flex-col items-center gap-6 overflow-clip bg-zypresse px-6 pt-10 pb-2 text-center text-weiss md:mx-0 md:rounded-lg md:px-10">
        <Gitter art="acht" winkel={67.5} groesse={132} strich={2} className="absolute inset-0 -z-10 size-full text-weiss/12" />
        <div className="flex w-full flex-col gap-1 text-left">
          <h3 className="text-30 leading-tight font-bold text-weiss md:text-display-2">{t('titel')}</h3>
          <p className="text-20 text-weiss">{t('untertitel')}</p>
        </div>
        <QiblaKompassBeiBedarf
          winkel={winkel}
          texte={kompass}
          symbol={symbol}
          scheibe={scheibe}
          vorschau={
            <QiblaKompassAnsicht
              winkel={winkel}
              texte={kompass}
              symbol={symbol}
              scheibe={scheibe}
              knopfText={kompass.aktivieren}
              hinweisZeigen
              statusText=""
            />
          }
        />
      </section>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <p className="zeit text-30 leading-tight md:text-display-2">{t('winkel_norden', { winkel: winkelGanz })}</p>
          <p className="max-w-text text-20 leading-einleitung text-tinte-2">
            {t('ort_vor')} <Text feld={ort} sprache={sprache} als="span" /> {t('ort_nach')}
          </p>
        </div>
        <QiblaInformation winkelGenau={zahl(winkel, sprache, 1)} />
        <div className="flex max-w-text flex-col gap-2 border-l-6 border-gold pl-5">
          <h4 className="text-24 leading-tight">{t('vorbild_titel')}</h4>
          <p className="text-18 leading-normal">{t('vorbild_text')}</p>
          <a
            href="https://www.khalilicollections.org/?p=2752"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-1.5 self-start text-18 font-bold"
          >
            {t('vorbild_quelle')}
            <ExternalLink aria-hidden className="size-5 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
