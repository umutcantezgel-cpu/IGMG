'use client';

import { type ReactNode, useState } from 'react';
import type { LernwegStationAnsicht } from './Lernweg';

/**
 * Sterne der Fliesenwand zum Antippen (Welle 20, B2): Ein geschaffter Stern (`button[data-station]`) dreht sich einmal, und sein Name
 * steht unter der Wand. Noch ein Tipp darauf, und dort steht wieder die laufende Station. Mit Tastatur genauso; die Vorlesehilfe liest
 * den Namen schon am Stern.
 */
export function Stationswahl({
  stationen,
  aktuell,
  jetztText,
  namen,
  children,
}: {
  stationen: LernwegStationAnsicht[];
  aktuell: number;
  jetztText: string;
  /** „Station 1“ je Station */
  namen: string[];
  children: ReactNode;
}) {
  const [wahl, setWahl] = useState<number | null>(null);
  const i = wahl ?? aktuell;
  const s = stationen[i];

  function tippe(e: React.MouseEvent) {
    const knopf = e.target instanceof Element ? e.target.closest<HTMLElement>('button[data-station]') : null;
    if (!knopf) return;
    const nr = Number(knopf.dataset.station);
    setWahl((alt) => (alt === nr ? null : nr));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stil = getComputedStyle(document.documentElement);
    knopf.firstElementChild?.animate([{ rotate: '0deg' }, { rotate: '360deg' }], {
      duration: 640,
      easing: stil.getPropertyValue('--ease-standard').trim() || 'ease-out',
    });
  }

  return (
    // Der Klick kommt von den Knöpfen darin; die Hülle selbst ist nichts zum Bedienen
    <div className="flex flex-col gap-4" onClick={tippe}>
      {children}
      {s ? (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <span className="rounded-pill bg-gold px-4 py-1 text-16 font-bold text-tinte md:text-18">
            {wahl === null ? jetztText : namen[i]}
          </span>
          <span className="text-18 text-minze md:text-20">{s.statusText}</span>
          <span lang={s.titelLang} className="basis-full font-display text-24 leading-tight font-bold text-balance hyphens-auto md:text-30">
            {s.titel}
          </span>
        </p>
      ) : null}
    </div>
  );
}
