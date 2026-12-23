import type { CSSProperties } from 'react';
import { zufall } from '@/lib/ornament/geometrie';
import type { HadithBuchKurz } from '@/server/queries/hadith';

/** Lederfarben der Einbände auf Tiefgrün: Fläche, Schrift darauf (≥ 4,5:1), Farbe der Bünde und Prägung */
const GLASUREN = [
  ['zypresse', 'weiss', 'gold'],
  ['papier', 'tinte', 'gruen-950'],
  ['koralle', 'weiss', 'gold'],
  ['salbei', 'weiss', 'gold'],
  ['gold', 'tinte', 'gruen-950'],
  ['minze', 'tinte', 'gruen-950'],
] as const;

export type Einband = { glasur: string; schrift: string; bund: string; hoehe: number };

/**
 * Einband je Buch: Farbe und Höhe fest aus der Nummer gewürfelt, nie zwei gleiche Farben nebeneinander. Rücken im Regal und
 * Buchdeckel der Buchseite nehmen dieselben Werte – so ist das Buch auf beiden Seiten wiederzuerkennen.
 */
export function einbaende(buecher: readonly HadithBuchKurz[]): Einband[] {
  let vorige = -1;
  return buecher.map((b) => {
    const z = zufall(`einband-${b.nr}`);
    let g = Math.floor(z() * GLASUREN.length);
    if (g === vorige) g = (g + 1) % GLASUREN.length;
    vorige = g;
    const [glasur, schrift, bund] = GLASUREN[g];
    return { glasur, schrift, bund, hoehe: 82 + Math.round(z() * 18) };
  });
}

/** Farben des Einbands als CSS-Variablen (`regal.css`). */
export function einbandStil(e: Einband): CSSProperties {
  return {
    '--glasur': `var(--color-${e.glasur})`,
    '--schrift': `var(--color-${e.schrift})`,
    '--bund': `var(--color-${e.bund})`,
    // Zeichen auf der Prägung: Tinte auf Gold, auf Tiefgrün die Lederfarbe (auf goldenem Leder Weiß)
    '--auf-bund': e.bund === 'gold' ? 'var(--color-tinte)' : `var(--color-${e.glasur === 'gold' ? 'weiss' : e.glasur})`,
  } as CSSProperties;
}
