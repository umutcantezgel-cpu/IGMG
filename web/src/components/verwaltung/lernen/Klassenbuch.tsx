'use client';

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { KlasseVerwaltung } from '@/lib/lernen/schueler';
import { cn } from '@/lib/utils';

type KlasseOderOhne = KlasseVerwaltung | 'ohne';

/** Farbe je Klasse: Griffmarke am Buch, Kante der Zeile und Marke in der Zelle. Der Name steht immer dabei. */
export const KLASSEN_FARBE: Record<KlasseOderOhne, { flaeche: string; kante: string }> = {
  kindergarten: { flaeche: 'bg-koralle text-weiss', kante: 'border-l-koralle' },
  vorbereitung: { flaeche: 'bg-zypresse text-weiss', kante: 'border-l-kobalt' },
  grundkurs: { flaeche: 'bg-salbei text-weiss', kante: 'border-l-tuerkis' },
  oo: { flaeche: 'bg-gold text-tinte', kante: 'border-l-gold' },
  ohne: { flaeche: 'bg-gruen-100 text-tinte', kante: 'border-l-gruen-100' },
};

export type Griffmarke = { wert: KlasseOderOhne; name: string; anzahl: number };
/** Was auf einen Blick zu sehen ist: wie viele es schon haben; antippen zeigt die, bei denen es fehlt. */
export type Blick = { schluessel: 'formular' | 'sepa'; name: string; da: number; gedrueckt: boolean; umschalten: () => void };

/**
 * Deckel des Klassenbuchs (ADR 0055): vorn die große Zahl der Kinder und wie weit Formulare und Mandate sind, an der Kante
 * je Klasse eine Griffmarke wie am Register osmanischer Geschäftsbücher (Defter mit Fihrist). Je mehr Kinder, desto weiter
 * ragt die Marke heraus (auf dem Telefon als Lesebänder in einer Wischreihe). Antippen schlägt die Klasse auf, noch einmal antippen zeigt wieder alle.
 */
export function Klassenbuch({
  gesamt,
  marken,
  gewaehlt,
  onKlasse,
  blicke,
}: {
  gesamt: { name: string; anzahl: number };
  marken: Griffmarke[];
  /** gewählte Klasse, '' = alle */
  gewaehlt: string;
  onKlasse: (wert: string) => void;
  blicke: Blick[];
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const meiste = Math.max(1, ...marken.map((m) => m.anzahl));
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="relative isolate flex flex-col gap-3 overflow-clip bg-gruen-950 p-5 text-weiss max-md:-mx-4 md:flex-row md:items-center md:gap-10 md:p-9">
        <Gitter
          art="acht"
          groesse={151}
          winkel={67.5}
          strich={1.6}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40"
        />
        {/* Doppelte Rahmenlinie (Cetvel) wie auf einem Buchdeckel */}
        <span aria-hidden className="pointer-events-none absolute inset-2 -z-10 border-2 border-gold" />
        <button
          type="button"
          aria-pressed={!gewaehlt}
          onClick={() => onKlasse('')}
          className="flex shrink-0 druck cursor-pointer items-end gap-3 text-left outline-weiss md:flex-col md:items-start md:gap-0"
        >
          <span className="text-18 font-bold text-gruen-100 max-md:order-2 max-md:pb-2">{gesamt.name}</span>
          <span className="zeit text-anzeige-64 leading-none text-gold md:-mb-4 md:text-anzeige-144">{gesamt.anzahl}</span>
        </button>
        <ul className="grid min-w-0 flex-1 grid-cols-2 gap-x-6 gap-y-4 md:flex md:flex-col md:border-l-2 md:border-gold md:pl-9">
          {blicke.map((b) => {
            const fehlt = gesamt.anzahl - b.da;
            return (
              <li key={b.schluessel} className="flex flex-col gap-2">
                <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="font-bold">{b.name}</span>
                  <span className="zeit text-24 leading-none">{t('blick.von', { anzahl: b.da, gesamt: gesamt.anzahl })}</span>
                </p>
                <span aria-hidden className="block h-3 bg-weiss/20">
                  <span
                    className="block h-full lern-leiste bg-gold motion-safe:transition-[scale] motion-safe:duration-(--dauer-geste)"
                    style={{ '--anteil': gesamt.anzahl ? b.da / gesamt.anzahl : 0 } as CSSProperties}
                  />
                </span>
                {fehlt > 0 ? (
                  <button
                    type="button"
                    aria-pressed={b.gedrueckt}
                    onClick={b.umschalten}
                    className={cn(
                      'inline-flex min-h-11 druck cursor-pointer items-center self-start text-left text-16 font-bold underline decoration-gold decoration-2 underline-offset-4 outline-weiss hover:decoration-4',
                      b.gedrueckt && 'bg-gold px-3 text-tinte no-underline',
                    )}
                  >
                    {t(`blick.fehlt.${b.schluessel}`, { anzahl: fehlt })}
                  </button>
                ) : (
                  <p className="text-16 text-gruen-100">{t('blick.vollstaendig')}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div
        role="group"
        aria-label={t('kacheln.beschriftung')}
        className="relative flex gap-1 max-lg:-mx-4 max-lg:snap-x max-lg:scroll-px-4 max-lg:items-start max-lg:overflow-x-auto max-lg:px-4 max-lg:pb-2 lg:flex-col lg:py-4"
      >
        {marken.map((m) => {
          const gedrueckt = gewaehlt === m.wert;
          return (
            <button
              key={m.wert}
              type="button"
              aria-pressed={gedrueckt}
              onClick={() => onKlasse(gedrueckt ? '' : m.wert)}
              style={
                {
                  '--weit': `${gedrueckt ? 100 : 62 + (32 * m.anzahl) / meiste}%`,
                  '--tief': gedrueckt ? 1 : m.anzahl / meiste,
                } as CSSProperties
              }
              className={cn(
                'flex min-h-14 druck cursor-pointer justify-between gap-x-3 px-4 text-left leading-tight outline-offset-3 motion-safe:transition-[inline-size,block-size] motion-safe:duration-(--dauer-wechsel) motion-safe:ease-eintritt',
                // Schmal hängen die Marken wie Lesebänder unten aus dem Buch, breit ragen sie an der Seite heraus
                'max-lg:h-[calc(6.5rem+var(--tief)*2rem)] max-lg:w-30 max-lg:shrink-0 max-lg:snap-start max-lg:flex-col-reverse max-lg:rounded-b-lg max-lg:pt-3 max-lg:pb-3 lg:w-(--weit) lg:flex-1 lg:items-center lg:rounded-r-lg lg:py-2',
                KLASSEN_FARBE[m.wert].flaeche,
                gedrueckt && 'outline-3 outline-gruen-950',
              )}
            >
              <span className="min-w-0 text-16 font-bold hyphens-auto lg:text-18">{m.name}</span>
              <span className="zeit text-36 leading-none">{m.anzahl}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
