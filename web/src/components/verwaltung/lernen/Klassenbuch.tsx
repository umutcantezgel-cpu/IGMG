'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { KlasseVerwaltung } from '@/lib/lernen/schueler';
import { cn } from '@/lib/utils';

type KlasseOderOhne = KlasseVerwaltung | 'ohne';

/** Farbe je Klasse: Reiter im Register, Kante der Zeile und Marke in der Zelle sind gleich. Der Name steht immer dabei. */
export const KLASSEN_FARBE: Record<KlasseOderOhne, { flaeche: string; kante: string }> = {
  kindergarten: { flaeche: 'bg-koralle text-weiss', kante: 'border-l-koralle' },
  vorbereitung: { flaeche: 'bg-zypresse text-weiss', kante: 'border-l-zypresse' },
  grundkurs: { flaeche: 'bg-minze text-tinte', kante: 'border-l-minze' },
  oo: { flaeche: 'bg-gold text-tinte', kante: 'border-l-gold' },
  ohne: { flaeche: 'bg-sand text-tinte', kante: 'border-l-linie' },
};

export type Griffmarke = { wert: KlasseOderOhne; name: string; /** türkischer Name der Klasse */ zusatz?: string; anzahl: number };
/** Was auf einen Blick zu sehen ist: wie viele es schon haben; antippen zeigt die, bei denen es fehlt. */
export type Blick = { schluessel: 'formular' | 'sepa'; name: string; da: number; gedrueckt: boolean };

/**
 * Rücken des Klassenbuchs (ADR 0055): flach über der Tabelle (ab 88rem eine einzige Zeile), vorn die Zahl der Kinder, daneben, wie weit Formulare und
 * Mandate sind. Das ganze Feld ist die Taste: Antippen zeigt die Fehlenden, noch einmal antippen wieder alle.
 */
export function Klassenbuch({
  gesamt,
  alleGewaehlt,
  onAlle,
  blicke,
  onBlick,
}: {
  gesamt: { name: string; anzahl: number };
  alleGewaehlt: boolean;
  onAlle: () => void;
  blicke: Blick[];
  onBlick: (schluessel: Blick['schluessel']) => void;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  return (
    <div className="klassenbuch bg-gruen-950 text-weiss max-md:-mx-4">
      <Gitter
        art="acht"
        groesse={151}
        winkel={67.5}
        strich={1.6}
        className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40"
      />
      <button type="button" aria-pressed={alleGewaehlt} onClick={onAlle} className="klassenbuch-zahl druck outline-weiss">
        <span className="zeit text-48 leading-none text-gold">{gesamt.anzahl}</span>
        <span className="text-16 leading-tight font-bold text-gruen-100 md:text-18">{gesamt.name}</span>
      </button>
      {blicke.map((b) => {
        const fehlt = gesamt.anzahl - b.da;
        const inhalt = (
          <>
            <span className="text-16 leading-tight font-bold">{b.name}</span>
            {/* Am Rechner steht die Gesamtzahl groß daneben: „von 24“ liest dort nur noch das Vorleseprogramm */}
            <span className="klassenbuch-stand zeit">
              <span className="md:sr-only">{t('blick.von', { anzahl: b.da, gesamt: gesamt.anzahl })}</span>
              <span aria-hidden className="max-md:hidden">
                {b.da}
              </span>
            </span>
            <span aria-hidden className="klassenbuch-band">
              <span
                className="block h-full lern-leiste bg-gold motion-safe:transition-[scale] motion-safe:duration-(--dauer-geste)"
                style={{ '--anteil': gesamt.anzahl ? b.da / gesamt.anzahl : 0 } as CSSProperties}
              />
            </span>
          </>
        );
        return fehlt > 0 ? (
          <button
            key={b.schluessel}
            type="button"
            aria-pressed={b.gedrueckt}
            onClick={() => onBlick(b.schluessel)}
            className={cn(
              'klassenbuch-blick druck outline-weiss',
              b.gedrueckt && 'bg-gold text-tinte [&_.bg-gold]:bg-gruen-950 [&_.decoration-gold]:decoration-tinte',
            )}
          >
            {inhalt}
            <span className="klassenbuch-fehlt">
              <span className="underline decoration-gold decoration-2 underline-offset-4">
                {t(`blick.fehlt.${b.schluessel}`, { anzahl: fehlt })}
                <span className="max-2xl:sr-only"> – {t('blick.anzeigen')}</span>
              </span>
            </span>
          </button>
        ) : (
          <div key={b.schluessel} className="klassenbuch-blick">
            {inhalt}
            <span className="klassenbuch-fehlt text-gruen-100">{t('blick.vollstaendig')}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Register an der Oberkante der Tabelle (Fihrist im osmanischen Geschäftsbuch, dem Defter): je Klasse ein Reiter in der
 * Farbe, die auch die Zeilen links tragen. Antippen schlägt die Klasse auf, noch einmal antippen zeigt wieder alle.
 */
export function Klassenregister({
  marken,
  gewaehlt,
  onKlasse,
}: {
  marken: Griffmarke[];
  /** gewählte Klasse, '' = alle */
  gewaehlt: string;
  onKlasse: (wert: string) => void;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  return (
    <div role="group" aria-label={t('kacheln.beschriftung')} className="klassenregister">
      {marken.map((m) => {
        const gedrueckt = gewaehlt === m.wert;
        return (
          <button
            key={m.wert}
            type="button"
            aria-pressed={gedrueckt}
            onClick={() => onKlasse(gedrueckt ? '' : m.wert)}
            className={cn('klassenregister-marke -outline-offset-4', KLASSEN_FARBE[m.wert].flaeche)}
          >
            {gedrueckt ? <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} /> : null}
            <span className="font-bold">{m.name}</span>
            {m.zusatz ? (
              <span lang="tr" className="max-2xl:hidden">
                {m.zusatz}
              </span>
            ) : null}
            <span className="zeit text-24 leading-none">{m.anzahl}</span>
          </button>
        );
      })}
    </div>
  );
}
