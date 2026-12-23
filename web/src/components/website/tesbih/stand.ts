import { useSyncExternalStore } from 'react';
import { ZIELE, type Ziel } from './kette';

export const FARBEN = ['bernstein', 'koralle', 'tuerkis', 'kobalt'] as const;
export type Farbe = (typeof FARBEN)[number];
export type Stand = { gezaehlt: number; ziel: Ziel; farbe: Farbe; ton: boolean };

const SCHLUESSEL = 'igmg-tesbih';
const ANFANG: Stand = { gezaehlt: 0, ziel: 33, farbe: 'bernstein', ton: false };

let stand: Stand | null = null;
const hoerer = new Set<() => void>();

function lies(): Stand {
  if (stand) return stand;
  stand = ANFANG;
  try {
    const g = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') as Partial<Stand>;
    stand = {
      gezaehlt: Number.isSafeInteger(g.gezaehlt) && g.gezaehlt! > 0 ? g.gezaehlt! : 0,
      ziel: ZIELE.find((z) => z === g.ziel) ?? ANFANG.ziel,
      farbe: FARBEN.find((f) => f === g.farbe) ?? ANFANG.farbe,
      ton: g.ton === true,
    };
  } catch {
    // Speicher gesperrt oder Inhalt kaputt: von vorn
  }
  return stand;
}

/** Stand der Kette, nur auf diesem Gerät. */
export const useStand = () =>
  useSyncExternalStore(
    (h) => {
      hoerer.add(h);
      return () => void hoerer.delete(h);
    },
    lies,
    () => ANFANG,
  );

export function setze(neu: Partial<Stand>): Stand {
  stand = { ...lies(), ...neu };
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(stand));
  } catch {
    // Ohne Speicher zählt die Kette trotzdem, bis die Seite schließt
  }
  hoerer.forEach((h) => h());
  return stand;
}
