import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { lokaleTeile } from '@/lib/termine';

/** „23.12. 2026, 17:00 Uhr“ */
export const eingangZeitpunkt = (d: Date) => `${datumKurz(d, 'de')} ${lokaleTeile(d).jahr}, ${uhrzeit(d, 'de')}`;

/** „heute, 17:00 Uhr“ sagt mehr als ein Datum; ab vorgestern steht es da (`t` aus `verwaltung.eingaenge`) */
export function eingangWann(d: Date, jetzt: Date, t: (schluessel: 'heute' | 'gestern', werte: { uhrzeit: string }) => string): string {
  const tag = berlinerDatum(d);
  if (tag === berlinerDatum(jetzt)) return t('heute', { uhrzeit: uhrzeit(d, 'de') });
  if (tag === berlinerDatum(new Date(jetzt.getTime() - 86_400_000))) return t('gestern', { uhrzeit: uhrzeit(d, 'de') });
  return eingangZeitpunkt(d);
}
