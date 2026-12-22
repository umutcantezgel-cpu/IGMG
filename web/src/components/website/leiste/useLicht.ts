'use client';

import { useEffect } from 'react';
import { lichtZu, sonneZu } from '@/lib/gebetszeiten/licht';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import type { GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { wechsleHimmel } from './himmelswechsel';

/** Ziel eines laufenden Wechsels: Leiste und Seite rechnen beide, der Augenblick geschieht einmal. */
let ziel: string | null = null;

/** Hält Licht und Sonnenstand am <html> aktuell, solange die Seite offen ist (Anfangswert: Skript `lichtSkript`). */
export function useLicht(heute: GebetszeitTag | undefined, jetzt: Date | null) {
  useEffect(() => {
    if (!heute || !jetzt) return;
    // Zum Ansehen einer anderen Tageszeit: `?licht=aksam` (nur Farbe, keine Zeiten)
    const wunsch = new URLSearchParams(window.location.search).get('licht');
    const minute = minutenAus(uhrzeitBerlin(jetzt));
    const wurzel = document.documentElement;
    if (wunsch && wunsch in heute) {
      wurzel.dataset.licht = wunsch;
      const s = sonneZu(heute, minutenAus(heute[wunsch as 'ogle']) + 20);
      wurzel.style.setProperty('--sonne-x', `${s.x}%`);
      wurzel.style.setProperty('--sonne-y', `${s.y}%`);
      return;
    }
    const sonne = sonneZu(heute, minute);
    const licht = lichtZu(heute, minute);
    const setze = () => {
      wurzel.dataset.licht = licht;
      wurzel.style.setProperty('--sonne-x', `${sonne.x}%`);
      wurzel.style.setProperty('--sonne-y', `${sonne.y}%`);
      ziel = null;
    };
    if (wurzel.dataset.licht === undefined || wurzel.dataset.licht === licht) {
      setze();
    } else if (ziel !== licht) {
      ziel = licht;
      wechsleHimmel(setze);
    }
  }, [heute, jetzt]);
}
