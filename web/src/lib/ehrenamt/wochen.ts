import { tagPlus, wochentag } from '@/lib/lernen/termine';

/**
 * Dienste nach Kalenderwochen (rein): „Diese Woche“, „Nächste Woche“, danach die Woche mit ihren Tagen. Die Woche beginnt am Montag.
 */
export const wochenanfang = (datum: string): string => tagPlus(datum, -((wochentag(datum) + 6) % 7));

/** Tage von a bis b; beide als YYYY-MM-DD */
const tageBis = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/** Wie viele Wochen liegt der Tag von heute entfernt? 0 = diese Woche */
export const wocheAb = (heute: string, datum: string): number => tageBis(wochenanfang(heute), wochenanfang(datum)) / 7;

const tagMonat = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const nurTag = new Intl.DateTimeFormat('de-DE', { day: 'numeric', timeZone: 'UTC' });

/** „5. bis 11. Januar“ oder „29. Dezember bis 4. Januar“; die Verwaltung spricht nur Deutsch */
export function wochenspanne(datum: string): string {
  const von = new Date(`${wochenanfang(datum)}T12:00:00Z`);
  const bis = new Date(`${tagPlus(wochenanfang(datum), 6)}T12:00:00Z`);
  return `${von.getUTCMonth() === bis.getUTCMonth() ? `${nurTag.format(von)}.` : tagMonat.format(von)} bis ${tagMonat.format(bis)}`;
}

/** Einträge nach Schlüssel zusammenfassen, Reihenfolge bleibt */
export function gruppiere<T>(liste: readonly T[], schluessel: (x: T) => string): [string, T[]][] {
  const g = new Map<string, T[]>();
  for (const x of liste) {
    const s = schluessel(x);
    const da = g.get(s);
    if (da) da.push(x);
    else g.set(s, [x]);
  }
  return [...g];
}
