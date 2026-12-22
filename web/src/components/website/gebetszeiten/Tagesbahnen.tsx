import type { CSSProperties, ReactNode } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { GEBETE, type Gebet, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { abschnittsDauern } from './zeiten';

/** Spalte der laufenden Bahn und ihre Mindestbreite – aus `data-licht` am <html>, also schon vor dem ersten Zeichnen richtig. */
const OFFEN =
  '[--b1:8.4vw] [--b2:8.4vw] [--b3:8.4vw] [--b4:8.4vw] [--b5:8.4vw] [--b6:8.4vw] in-data-[licht=imsak]:[--b1:50vw] in-data-[licht=gunes]:[--b2:50vw] in-data-[licht=ogle]:[--b3:50vw] in-data-[licht=ikindi]:[--b4:50vw] in-data-[licht=aksam]:[--b5:50vw] in-data-[licht=yatsi]:[--b6:50vw] in-[html:not([data-licht])]:[--b3:50vw]';
const SPALTE =
  'lg:col-start-3 lg:in-data-[licht=imsak]:col-start-1 lg:in-data-[licht=gunes]:col-start-2 lg:in-data-[licht=ogle]:col-start-3 lg:in-data-[licht=ikindi]:col-start-4 lg:in-data-[licht=aksam]:col-start-5 lg:in-data-[licht=yatsi]:col-start-6';
/** Beschriftung der offenen Bahn: Name, Zeit und Schriftbild in einer Zeile, bündig mit dem nächsten Gebet darunter */
const KOPF: Record<Gebet, string> = {
  imsak:
    'lg:in-[html[data-licht=imsak]]:flex-row lg:in-[html[data-licht=imsak]]:[&>[lang=ar]]:ml-auto lg:in-[html[data-licht=imsak]]:px-(--innen)',
  gunes:
    'lg:in-[html[data-licht=gunes]]:flex-row lg:in-[html[data-licht=gunes]]:[&>[lang=ar]]:ml-auto lg:in-[html[data-licht=gunes]]:px-(--innen)',
  ogle: 'lg:in-[html[data-licht=ogle]]:flex-row lg:in-[html[data-licht=ogle]]:[&>[lang=ar]]:ml-auto lg:in-[html[data-licht=ogle]]:px-(--innen) lg:in-[html:not([data-licht])]:flex-row lg:in-[html:not([data-licht])]:[&>[lang=ar]]:ml-auto lg:in-[html:not([data-licht])]:px-(--innen)',
  ikindi:
    'lg:in-[html[data-licht=ikindi]]:flex-row lg:in-[html[data-licht=ikindi]]:[&>[lang=ar]]:ml-auto lg:in-[html[data-licht=ikindi]]:px-(--innen)',
  aksam:
    'lg:in-[html[data-licht=aksam]]:flex-row lg:in-[html[data-licht=aksam]]:[&>[lang=ar]]:ml-auto lg:in-[html[data-licht=aksam]]:px-(--innen)',
  yatsi:
    'lg:in-[html[data-licht=yatsi]]:flex-row lg:in-[html[data-licht=yatsi]]:[&>[lang=ar]]:ml-auto lg:in-[html[data-licht=yatsi]]:px-(--innen)',
};
const BAHN: Record<Gebet, string> = {
  imsak: 'lg:col-start-1',
  gunes: 'lg:col-start-2',
  ogle: 'lg:col-start-3',
  ikindi: 'lg:col-start-4',
  aksam: 'lg:col-start-5',
  yatsi: 'lg:col-start-6',
};

/**
 * Tagesbahnen (ADR 0055, Muster 13), das Kopfbild der Gebetszeiten: Der Tag als sechs Flächen, jede im Licht ihrer Zeit
 * (`data-licht` an der Bahn), so breit wie sie wirklich dauert – im Dezember ist die Nacht riesig, im Juni schmal. Die
 * laufende Bahn öffnet sich auf mindestens die halbe Breite und trägt das nächste Gebet (`children`); welche das ist, sagt
 * `data-licht` am <html>, deshalb springt beim Laden nichts. Unter lg steht das nächste Gebet zuerst, darunter schließt der
 * Tag als niedriges Band aus denselben Bahnen ab: am Telefon ohne Schrift, weil dort die Zeilen im Reiter „Heute“ dieselben
 * Farben mit Namen und Zeiten tragen. Die Bahnen selbst sind ein Bild (`aria-hidden`).
 */
export function Tagesbahnen({
  bemessung,
  zeiten,
  minute,
  namen,
  arabisch,
  muster,
  children,
}: {
  /** Tag, nach dem sich die Breiten richten (Serverdatum: gleich vor und nach der Hydrierung) */
  bemessung: Tageszeiten;
  zeiten: Tageszeiten;
  /** Minute des Tages in Wetzlar; null bis zur Hydrierung */
  minute: number | null;
  namen: Record<Gebet, string>;
  arabisch: Record<Gebet, string>;
  /** Fliesen je Bahn, auf dem Server gerechnet */
  muster?: Record<Gebet, ReactNode>;
  children: ReactNode;
}) {
  const dauern = abschnittsDauern(bemessung);
  const beginn = minutenAus(zeiten.imsak);
  // Der Gebetstag beginnt mit Imsak: Minuten davor zählen zur Nacht des Vortags
  const seitImsak = (m: number) => (m - beginn + 1440) % 1440;
  const jetzt = minute === null ? null : seitImsak(minute);
  return (
    <div
      className={klassen(
        'relative text-licht-text [--innen:clamp(1.5rem,2.4vw,2.5rem)] lg:grid lg:h-[clamp(35rem,calc(100svh-20rem),44rem)] lg:grid-cols-(--spalten) lg:grid-rows-[78fr_22fr] print:hidden',
        OFFEN,
      )}
      style={
        {
          '--spalten': dauern.map((d, i) => `minmax(var(--b${i + 1}), ${d}fr)`).join(' '),
          '--band': dauern.map((d) => `minmax(12.5vw, ${d}fr)`).join(' '),
        } as CSSProperties
      }
    >
      <div
        className={klassen(
          'relative row-start-1 flex min-w-0 flex-col justify-end max-lg:bg-licht-1 lg:pointer-events-none lg:z-10',
          SPALTE,
        )}
      >
        {children}
      </div>
      <div aria-hidden="true" className="max-lg:grid max-lg:h-32 max-lg:grid-cols-(--band) md:max-lg:h-56 lg:contents">
        {GEBETE.map((g, i) => {
          const von = seitImsak(minutenAus(zeiten[g]));
          const vergangen = jetzt !== null && jetzt >= von;
          const laeuft = vergangen && jetzt < von + dauern[i];
          const anteil = laeuft ? (jetzt - von) / dauern[i] : vergangen ? 1 : 0;
          return (
            <div
              key={g}
              data-licht={g}
              className={klassen('relative isolate min-w-0 text-licht-text buehne-himmel lg:row-span-full', laeuft && 'z-1', BAHN[g])}
            >
              {muster?.[g]}
              {/* Tageslinie über alle Bahnen: verstrichene Zeit kräftig, der Achtstern steht bei „jetzt“ */}
              <span className="absolute inset-x-0 top-0 h-1 bg-licht-text/25" />
              <span className="absolute inset-x-0 top-0 h-1 origin-top-left bg-licht-text" style={{ scale: `${anteil.toFixed(4)} 1` }} />
              <span
                className={klassen(
                  'flex flex-col items-baseline gap-x-4 px-3 pt-4 max-md:hidden lg:px-[clamp(0.75rem,1.1vw,1.25rem)] lg:pt-6',
                  KOPF[g],
                )}
              >
                <span className="text-[clamp(1rem,1.25vw,1.25rem)] leading-tight font-bold hyphens-none">{namen[g]}</span>
                <span className="zeit text-[clamp(1.375rem,2.1vw,2rem)] leading-tight">{zeiten[g]}</span>
                <span
                  lang="ar"
                  dir="rtl"
                  className="font-kufi text-[clamp(1.25rem,1.8vw,1.75rem)] leading-loose text-licht-text-2 max-lg:hidden"
                >
                  {arabisch[g]}
                </span>
              </span>
              {laeuft ? (
                <Achtstern
                  size={28}
                  className="absolute top-0.5 left-(--da) -mt-3.5 -ml-3.5 text-licht-knopf"
                  style={{ '--da': `${(anteil * 100).toFixed(2)}%` } as CSSProperties}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
