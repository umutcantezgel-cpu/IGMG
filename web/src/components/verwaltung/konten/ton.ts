import type { GEMEINDE_ROLLEN } from '@/lib/lernen/verwaltung';

/** Farbe je Kontoart: Reiter im Karteikasten, Pillen der Liste und Schlüsselfelder der Karteikarte gehören zusammen. */
export const KONTOART_TON: Record<'alle' | (typeof GEMEINDE_ROLLEN)[number], string> = {
  alle: 'bg-gruen-950 text-weiss hover:text-weiss',
  gemeinde: 'bg-gruen-700 text-weiss hover:text-weiss',
  eltern: 'bg-koralle text-weiss hover:text-weiss',
  lehrkraft: 'bg-zypresse text-weiss hover:text-weiss',
  schueler: 'bg-salbei text-weiss hover:text-weiss',
};
