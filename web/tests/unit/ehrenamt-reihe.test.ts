import { describe, expect, it } from 'vitest';
import { baueReihe, endetAmFolgetag, HOECHSTENS_IN_REIHE, zeitraum } from '@/lib/ehrenamt/reihe';
import { gruppiere, wocheAb, wochenanfang, wochenspanne } from '@/lib/ehrenamt/wochen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';

const zeiten = (r: ReturnType<typeof baueReihe>) =>
  r.map((d) => `${berlinerDatum(d.beginn)} ${uhrzeitBerlin(d.beginn)}–${uhrzeitBerlin(d.ende)}`);

describe('Reihe von Diensten', () => {
  it('einmal: genau ein Dienst, auch wenn noch ein letzter Tag im Formular steht', () => {
    expect(zeiten(baueReihe({ datum: '2027-01-08', von: '12:30', bis: '14:30', abstand: 'einmal', letzter: '2027-03-01' }))).toEqual([
      '2027-01-08 12:30–14:30',
    ]);
  });

  it('jede Woche über die Zeitumstellung am 28. März 2027: 10 Uhr bleibt 10 Uhr', () => {
    const r = baueReihe({ datum: '2027-03-20', von: '10:00', bis: '12:00', abstand: 'woche', letzter: '2027-04-03' });
    expect(zeiten(r)).toEqual(['2027-03-20 10:00–12:00', '2027-03-27 10:00–12:00', '2027-04-03 10:00–12:00']);
    // In Weltzeit rückt der Dienst eine Stunde nach vorn
    expect(r.map((d) => d.beginn.getUTCHours())).toEqual([9, 9, 8]);
  });

  it('der letzte Tag zählt mit, alle zwei Wochen lässt eine Woche aus', () => {
    const r = baueReihe({ datum: '2027-01-02', von: '10:00', bis: '12:00', abstand: 'zweiwochen', letzter: '2027-01-30' });
    expect(r.map((d) => d.datum)).toEqual(['2027-01-02', '2027-01-16', '2027-01-30']);
  });

  it('höchstens 26 auf einmal', () => {
    const r = baueReihe({ datum: '2027-01-02', von: '10:00', bis: '12:00', abstand: 'woche', letzter: '2028-12-31' });
    expect(r).toHaveLength(HOECHSTENS_IN_REIHE);
    expect(r.at(-1)?.datum).toBe('2027-06-26');
  });

  it('über Mitternacht: endet am nächsten Tag', () => {
    expect(endetAmFolgetag('22:30', '00:15')).toBe(true);
    expect(endetAmFolgetag('10:00', '12:00')).toBe(false);
    const d = zeitraum('2026-12-31', '22:30', '00:15');
    expect(berlinerDatum(d.ende)).toBe('2027-01-01');
    expect(d.ende.getTime() - d.beginn.getTime()).toBe(105 * 60_000);
  });

  it('in der fehlenden Stunde der Zeitumstellung liegt das Ende nie vor dem Beginn', () => {
    for (const [von, bis] of [
      ['01:30', '03:00'],
      ['02:15', '03:00'],
      ['02:30', '03:15'],
    ] as const) {
      const d = zeitraum('2027-03-28', von, bis);
      expect(d.ende.getTime(), `${von}–${bis}`).toBeGreaterThan(d.beginn.getTime());
    }
  });
});

describe('Dienste nach Wochen', () => {
  it('die Woche beginnt am Montag, auch über den Jahreswechsel', () => {
    expect(['2026-12-28', '2027-01-01', '2027-01-03'].map(wochenanfang)).toEqual(['2026-12-28', '2026-12-28', '2026-12-28']);
    expect(['2026-12-27', '2026-12-28', '2027-01-04'].map((d) => wocheAb('2026-12-24', d))).toEqual([0, 1, 2]);
    // Zeitumstellung: Eine Woche bleibt eine Woche
    expect(wocheAb('2027-03-27', '2027-03-29')).toBe(1);
  });

  it('nennt den Monat nur einmal, wenn er gleich bleibt', () => {
    expect(wochenspanne('2027-01-06')).toBe('4. bis 10. Januar');
    expect(wochenspanne('2027-01-31')).toBe('25. bis 31. Januar');
    expect(wochenspanne('2026-12-30')).toBe('28. Dezember bis 3. Januar');
  });

  it('gruppiert, ohne die Reihenfolge zu ändern', () => {
    expect(gruppiere(['b1', 'a1', 'b2'], (x) => x[0]!)).toEqual([
      ['b', ['b1', 'b2']],
      ['a', ['a1']],
    ]);
  });
});
