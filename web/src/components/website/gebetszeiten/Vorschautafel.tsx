'use no memo';

import '@/app/gestaltung/tageslauf.css';
import { type CSSProperties, useSyncExternalStore } from 'react';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { GEBETE, type Gebet, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import { uhr } from './zeiten';

/** Minute unter dem Stern, neben dem Zustand der Seite: Beim Ziehen zeichnen nur die Ziffern neu, und nur bei einer neuen Minute */
export function sternminute() {
  let minute = 0;
  const hoerer = new Set<() => void>();
  return {
    lies: () => minute,
    setze: (neu: number) => {
      if (neu === minute) return;
      minute = neu;
      hoerer.forEach((h) => h());
    },
    hoere: (h: () => void) => {
      hoerer.add(h);
      return () => {
        hoerer.delete(h);
      };
    },
  };
}

/**
 * Die große Uhr antwortet dem Stern: „Vorschau 20:52“, darunter das Gebet danach und die Zeit bis dahin. Sie liegt genau über dem
 * echten nächsten Gebet, das für Hilfstechnik unverändert dasteht. Alle Zeiten kommen aus der Tabelle; fehlt der Tag danach, bleibt
 * nach dem Nachtgebet die Zeile leer.
 */
export function Vorschautafel({
  stern,
  zeiten,
  imsak,
  namen,
  licht,
  wort,
  verbleibt,
}: {
  stern: ReturnType<typeof sternminute>;
  zeiten: Tageszeiten;
  /** Imsak des Tages danach, wenn die Seite ihn schon hat */
  imsak: { zeit: string; name: string } | undefined;
  namen: Record<Gebet, string>;
  licht: Gebet;
  wort: string;
  verbleibt: (minuten: number) => string;
}) {
  const minute = useSyncExternalStore(stern.hoere, stern.lies, stern.lies);
  const beginn = minutenAus(zeiten.imsak);
  const seitImsak = (g: Gebet) => (minutenAus(zeiten[g]) - beginn + 1440) % 1440;
  const gebet = GEBETE.find((g) => g !== 'gunes' && seitImsak(g) > minute);
  const zeit = gebet ? zeiten[gebet] : imsak?.zeit;
  const ziel = gebet ? seitImsak(gebet) : 1440 + minutenAus(zeit ?? zeiten.imsak) - beginn;
  const am = uhr(beginn + minute);
  return (
    <div
      aria-hidden
      className="absolute inset-0 flex max-md:flex-wrap max-md:items-baseline max-md:justify-between max-md:gap-x-1 md:flex-col md:gap-4"
    >
      <span className="tagesbahn-zeile vorschau-zeile" style={{ '--auf': 1 } as CSSProperties}>
        <span className="zeit leading-none">{am}</span>
        <span className="font-display leading-tight font-bold">{wort}</span>
      </span>
      <span className="flex flex-col gap-1 max-md:hidden">
        <span className="text-20">&nbsp;</span>
        <span className="font-display text-display-2 leading-none font-bold">{wort}</span>
      </span>
      <span className="my-2 uhr-mass max-md:hidden wand:text-[min(36.4cqi,30svh)]">{am}</span>
      {zeit ? (
        <span
          key={licht}
          className="vorschau-folge flex flex-wrap items-baseline justify-between gap-x-1 leading-tight max-md:w-full md:flex-nowrap md:justify-start md:gap-x-6 md:whitespace-nowrap lg:flex-col lg:gap-y-1"
        >
          <strong className="zeit text-18 md:text-30">
            {gebet ? (
              namen[gebet]
            ) : (
              <>
                <span className="md:hidden">{namen.imsak}</span>
                <span className="max-md:hidden">{imsak?.name}</span>
              </>
            )}{' '}
            {zeit}
          </strong>
          <span className="zeit text-18 md:text-24">{verbleibt(ziel - minute)}</span>
        </span>
      ) : null}
    </div>
  );
}
