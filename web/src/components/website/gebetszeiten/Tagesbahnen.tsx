import { Check } from 'lucide-react';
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
  imsak: 'max-md:row-start-1 lg:col-start-1',
  gunes: 'max-md:row-start-3 lg:col-start-2',
  ogle: 'max-md:row-start-5 lg:col-start-3',
  ikindi: 'max-md:row-start-7 lg:col-start-4',
  aksam: 'max-md:row-start-9 lg:col-start-5',
  yatsi: 'max-md:row-start-11 lg:col-start-6',
};
/** Telefon: Der Tag läuft von oben nach unten; das nächste Gebet steht in der laufenden Bahn, unter ihrer Kopfzeile. */
const ZEILE =
  'max-md:row-start-6 max-md:in-data-[licht=imsak]:row-start-2 max-md:in-data-[licht=gunes]:row-start-4 max-md:in-data-[licht=ogle]:row-start-6 max-md:in-data-[licht=ikindi]:row-start-8 max-md:in-data-[licht=aksam]:row-start-10 max-md:in-data-[licht=yatsi]:row-start-12';

/**
 * Tagesbahnen (ADR 0055, Muster 13), das Kopfbild der Gebetszeiten: Der Tag als sechs Flächen, jede im Licht ihrer Zeit
 * (`data-licht` an der Bahn), so breit wie sie wirklich dauert – im Dezember ist die Nacht riesig, im Juni schmal. Die
 * laufende Bahn öffnet sich auf mindestens die halbe Breite und trägt das nächste Gebet (`children`); welche das ist, sagt
 * `data-licht` am <html>, deshalb springt beim Laden nichts. Am Telefon liegen die Bahnen quer und tragen selbst Zeit, Name
 * und Bedeutung: alle sechs Zeiten auf dem ersten Bildschirm, die laufende Bahn offen, die Tageslinie senkrecht am Rand.
 * Zwischen md und lg steht das nächste Gebet zuerst, darunter der Tag als niedriges Band. Die Bahnen selbst sind ein Bild
 * (`aria-hidden`); die Liste für Hilfstechnik steht im Reiter „Heute“. In der Nachtfassung liegt vor den drei hellen Himmeln ein
 * Schirm (`tagesbahn`, nacht.css).
 */
export function Tagesbahnen({
  bemessung,
  zeiten,
  minute,
  namen,
  arabisch,
  beschreibungen,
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
  /** „Nachmittagsgebet“ … unter dem Namen, nur am Telefon */
  beschreibungen: Record<Gebet, string>;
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
        'tagesbahnen relative text-licht-text [--innen:clamp(1.5rem,2.4vw,2.5rem)] max-md:grid max-md:grid-cols-[minmax(0,1fr)] max-md:grid-rows-[repeat(6,minmax(3.5rem,auto)_auto)] lg:grid lg:h-[clamp(35rem,calc(100svh-20rem),44rem)] lg:grid-cols-(--spalten) lg:grid-rows-[78fr_22fr] print:hidden wand:h-[clamp(44rem,calc(100svh-20rem),66rem)]',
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
          'licht-der-zeit relative flex min-w-0 flex-col justify-end text-licht-text max-md:z-10 max-md:col-start-1 md:row-start-1 md:max-lg:bg-licht-1 lg:pointer-events-none lg:z-10',
          SPALTE,
          ZEILE,
        )}
      >
        {children}
      </div>
      <div aria-hidden="true" className="max-md:contents md:max-lg:grid md:max-lg:h-56 md:max-lg:grid-cols-(--band) lg:contents">
        {GEBETE.map((g, i) => {
          const von = seitImsak(minutenAus(zeiten[g]));
          const vergangen = jetzt !== null && jetzt >= von;
          const laeuft = vergangen && jetzt < von + dauern[i];
          // Häkchen am Telefon nach der Uhr des Tages: Vor Imsak ist von heute noch nichts vorbei
          const vorbei = minute !== null && minute >= minutenAus(zeiten[g]);
          const anteil = laeuft ? (jetzt - von) / dauern[i] : vergangen ? 1 : 0;
          return (
            <div
              key={g}
              data-licht={g}
              className={klassen(
                'tagesbahn relative isolate min-w-0 text-licht-text buehne-himmel max-md:col-start-1 max-md:row-span-2 max-md:bg-linear-to-r max-md:from-licht-1 max-md:to-licht-2 lg:row-span-full',
                laeuft && 'z-1',
                BAHN[g],
              )}
              style={{ '--a': anteil.toFixed(4), '--da': `${(anteil * 100).toFixed(2)}%` } as CSSProperties}
            >
              <div className="max-md:absolute max-md:inset-0 max-md:-z-10 max-md:overflow-clip md:contents">{muster?.[g]}</div>
              {/* Tageslinie über alle Bahnen: verstrichene Zeit kräftig, der Achtstern steht bei „jetzt“ */}
              <span className="absolute inset-0 right-auto w-1.5 bg-licht-text/25 md:inset-x-0 md:bottom-auto md:h-1 md:w-auto" />
              <span className="absolute inset-0 right-auto w-1.5 origin-top-left scale-y-(--a) bg-licht-text md:inset-x-0 md:bottom-auto md:h-1 md:w-auto md:scale-x-(--a) md:scale-y-100" />
              <span className="grid h-14 grid-cols-[5.25rem_minmax(0,1fr)_auto] items-center gap-x-3 pr-4 pl-5 md:hidden">
                <span className={klassen('zeit text-30 leading-none', vorbei && !laeuft && 'font-normal')}>{zeiten[g]}</span>
                <span className="flex min-w-0 flex-col">
                  <span className={klassen('font-display text-20 leading-tight', vorbei && !laeuft ? 'font-medium' : 'font-bold')}>
                    {namen[g]}
                  </span>
                  <span className="text-16 leading-tight text-licht-text-2">{beschreibungen[g]}</span>
                </span>
                {vorbei && !laeuft ? <Check className="size-6" /> : null}
              </span>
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
                  className="absolute top-(--da) left-2 -mt-2.5 -ml-2.5 size-5 text-licht-knopf md:top-0.5 md:left-(--da) md:-mt-3.5 md:-ml-3.5 md:size-7"
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
