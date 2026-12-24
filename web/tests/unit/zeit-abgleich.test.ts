import { describe, expect, it } from 'vitest';
import { abweichung, versatzAus } from '@/lib/zeit/abgleich';

const WAHR = 1_800_000_000_000;
/** Antwort nach `laufzeit` ms; der Server liest seine Uhr nach dem Hinweg (`hin` Anteil), das Gerät geht um `vor` ms vor */
const messung = (laufzeit: number, vor: number, hin = 0.5) => ({ server: WAHR + laufzeit * hin, geraet: WAHR + laufzeit + vor, laufzeit });

describe('Uhr des Geräts abgleichen (Welle 24)', () => {
  it('findet die Abweichung, und die Messung mit dem kürzesten Weg gilt', () => {
    for (const vor of [180_000, -40_000, 0])
      expect(versatzAus([messung(600, vor, 0.9), messung(80, vor), messung(300, vor, 0.1)])).toBe(0 - vor);
  });

  it('ohne brauchbare Antwort gibt es keine Behauptung', () => {
    expect(versatzAus([])).toBeNull();
    expect(versatzAus([messung(9_000, 0), { server: Number.NaN, geraet: WAHR, laufzeit: 50 }])).toBeNull();
  });

  it('nennt die Abweichung in der Einheit, die man sagen würde', () => {
    expect([-40_000, 180_400, 89 * 60_000, 2 * 3_600_000, 3 * 86_400_000].map(abweichung)).toEqual([
      { zahl: 40, einheit: 'second' },
      { zahl: 3, einheit: 'minute' },
      { zahl: 89, einheit: 'minute' },
      { zahl: 2, einheit: 'hour' },
      { zahl: 3, einheit: 'day' },
    ]);
  });
});
