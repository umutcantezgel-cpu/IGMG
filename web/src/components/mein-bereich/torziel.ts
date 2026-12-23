import type { pfadFuer } from '@/i18n/navigation';

type Torziel = { wort: 'ueben' | 'lesen'; pfad: Parameters<typeof pfadFuer>[0] };

/** Zur Übung, die auf diesem Gerät zuletzt lief (`UebenStart` liest sie bei `#uebung` aus dem Gerät), sonst eine gemischte Runde */
export const UEBEN = { pathname: '/elifbe/ueben', hash: 'uebung' } as const;

/**
 * Wohin das Tor auf dem Lernweg eines Kindes führt (Welle 20, B2): je Kursart, nicht je Station – Station 3 ist nicht Lektion 3. Für
 * Tecvid und Ilmihal gibt es auf der Website nichts zum Üben: Dann bleibt das Tor ohne Verweis.
 */
export function torZiel(kursart: string): Torziel | undefined {
  if (kursart === 'elifbe') return { wort: 'ueben', pfad: UEBEN };
  if (kursart === 'kuran' || kursart === 'hifz') return { wort: 'lesen', pfad: '/quran' };
  return undefined;
}
