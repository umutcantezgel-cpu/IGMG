import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import type { Zeitquelle } from '@/lib/gebetszeiten/typen';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';

/**
 * Berechnungsmethoden wie im Design (Berechnungsmethode), davor die Näherung „IGMG (angenähert)“ (ADR 0048). Die Seite
 * ordnet ihre Werte hier zu.
 */
export const BERECHNUNGS_METHODEN = ['igmg', 'turkey', 'mwl', 'isna', 'egypt', 'makkah'] as const;
export type BerechnungsMethode = (typeof BERECHNUNGS_METHODEN)[number];
/** Quelle der Zeiten wie im Datenmodell. */
export type { Zeitquelle };
export type Madhab = 'hanafi' | 'shafi';

export type EinstellungenPanelProps = {
  sprache: Sprache;
  /** Ortsname aus der Datenbank: Deutsch Pflicht, tr/en mit sichtbarem Rückfall. */
  ort: Mehrsprachig;
  /** Breite und Länge des gewählten Ortes in Grad (Zahl). */
  breite: number;
  laenge: number;
  quelle: Zeitquelle;
  methode: BerechnungsMethode;
  /** Winkel der Näherung (nur bei `methode` „igmg“ angezeigt) */
  winkel?: { fajr: number; isha: number };
  anpassungImsakMin: number;
  anpassungIshaMin: number;
  /** Nur angezeigt, wenn übergeben (nicht im Design, siehe Bericht). */
  madhab?: Madhab | null;
  /** Quellen- und Standzeile (ADR 0048), auf dem Server gerendert */
  quellenzeile?: ReactNode;
};

/**
 * Tab „Einstellungen“: links Überschrift und Standort, rechts die Methoden als Zeilen, die verwendete als Band. Besucherinnen und Besucher sehen nur die
 * Berechnungsgrundlage. Die amtlichen Zeiten lassen sich hier nicht verändern (K-08, G-06), deshalb gibt es
 * keine Eingabefelder und keine Speichern- oder Zurücksetzen-Schaltflächen.
 */
export async function EinstellungenPanel({
  sprache,
  ort,
  breite,
  laenge,
  quelle,
  methode,
  winkel,
  anpassungImsakMin,
  anpassungIshaMin,
  madhab,
  quellenzeile,
}: EinstellungenPanelProps) {
  const t = await getTranslations('gebetszeitenEinstellungen');
  // Türkisch mit Dezimalkomma wie die Koordinaten der Kaaba (gebetszeitenQibla); de und en wie im Bestand mit Punkt
  const grad = (wert: number) =>
    new Intl.NumberFormat(sprache === 'tr' ? 'tr' : 'en', { minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(Math.abs(wert));
  const koordinatenText = t('koordinaten', {
    breite: grad(breite),
    breitenRichtung: breite >= 0 ? t('richtung_nord') : t('richtung_sued'),
    laenge: grad(laenge),
    laengenRichtung: laenge >= 0 ? t('richtung_ost') : t('richtung_west'),
  });

  return (
    // Kein eigenes role="tabpanel": Das Panel liegt im Tab-Panel von GebetszeitenTabs (keine verschachtelten Panels)
    <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h3 className="text-30 leading-tight font-bold text-balance md:text-display-2">{t('titel')}</h3>
          <p className="max-w-text text-20 leading-einleitung text-tinte-2">{t('untertitel')}</p>
        </div>
        <section aria-labelledby="einst-standort" className="flex flex-col gap-1 border-t-2 border-tinte pt-4">
          <h4 id="einst-standort" className="font-text text-18 font-normal tracking-normal text-tinte-2">
            {t('standort_titel')}
          </h4>
          <p className="flex flex-col gap-0.5 leading-snug">
            <Text feld={ort} sprache={sprache} als="strong" className="text-24" />
            <span className="text-18 text-tinte-2">{koordinatenText}</span>
          </p>
        </section>
      </div>

      <section aria-labelledby="einst-methode" className="flex flex-col gap-4 lg:row-span-2">
        <h4 id="einst-methode" className="text-24 leading-tight font-bold">
          {t('methode_titel')}
        </h4>
        <ul className="border-b-2 border-tinte">
          {BERECHNUNGS_METHODEN.map((m) => {
            const aktiv = m === methode;
            return (
              <li
                key={m}
                aria-current={aktiv ? 'true' : undefined}
                className={cn(
                  'flex min-h-18 flex-wrap items-center gap-x-6 gap-y-2 border-t-2 border-tinte py-3.5',
                  aktiv && '-mx-4 bg-zypresse px-4 text-weiss md:-mx-6 md:px-6',
                )}
              >
                <span className="flex min-w-0 flex-1 basis-60 flex-col leading-snug">
                  <strong className="text-20">{t(`methoden.${m}.name`)}</strong>
                  <span className={cn('text-18', !aktiv && 'text-tinte-2')}>
                    {m === 'igmg'
                      ? t('methoden.igmg.desc', { fajr: zahl(winkel?.fajr ?? 18, sprache), isha: zahl(winkel?.isha ?? 18, sprache) })
                      : t(`methoden.${m}.desc`)}
                  </span>
                </span>
                {aktiv ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-18 font-bold text-weiss">
                    <Check aria-hidden className="size-6" />
                    {t('methode_verwendet')}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
        <dl className="grid gap-4 pt-2 text-18 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="text-tinte-2">{t('quelle_label')}</dt>
            <dd className="m-0 text-20 font-bold">{t(`quelle_${quelle}`)}</dd>
          </div>
          {madhab ? (
            <div className="flex flex-col gap-1">
              <dt className="text-tinte-2">{t('madhab_label')}</dt>
              <dd className="m-0 text-20 font-bold">{madhab === 'hanafi' ? t('madhab_hanafi') : t('madhab_shafi')}</dd>
            </div>
          ) : null}
        </dl>
        {quellenzeile}
      </section>

      {/* Minuten-Anpassungen gehören zur Methode; die Näherung trägt ihre Zuschläge selbst (ADR 0048) */}
      {methode !== 'igmg' ? (
        <section aria-labelledby="einst-anpassung" className="flex flex-col gap-3 border-t-2 border-tinte pt-4">
          <h4 id="einst-anpassung" className="font-text text-18 font-normal tracking-normal text-tinte-2">
            {t('anpassungen_titel')}
          </h4>
          <dl className="grid grid-cols-2 gap-6">
            <div className="flex flex-col gap-0.5">
              <dt className="text-18">{t('imsak')}</dt>
              <dd className="m-0 zeit text-30">{anpassungImsakMin}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-18">{t('isha')}</dt>
              <dd className="m-0 zeit text-30">{anpassungIshaMin}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}

const ZAHL_LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
/** Winkel mit Komma bzw. Punkt nach Sprache (18 bzw. 17,5). */
function zahl(wert: number, sprache: Sprache): string {
  return new Intl.NumberFormat(ZAHL_LOCALE[sprache], { maximumFractionDigits: 1 }).format(wert);
}
