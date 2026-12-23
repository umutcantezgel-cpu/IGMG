import { describe, expect, it } from 'vitest';
import { zerlegeKurszeiten } from '@/lib/kurse/zeiten';

describe('Kurszeiten zerlegen', () => {
  it('trennt Tage und Zeitspanne, ohne Strich oder Komma dazwischen', () => {
    const erwartet = [
      { text: 'Samstag & Sonntag', gross: false },
      { text: '13:00–15:00', uhr: 'Uhr', gross: true },
    ];
    expect(zerlegeKurszeiten('Samstag & Sonntag - 13:00–15:00 Uhr')).toEqual(erwartet);
    expect(zerlegeKurszeiten('Samstag & Sonntag, 13:00–15:00 Uhr')).toEqual(erwartet);
  });
  it('mehrere Spannen, „bis“ und Text ohne Uhrzeit', () => {
    expect(zerlegeKurszeiten('Mo 16:00 bis 17:30, Mi 18:00-19:00').map((t) => t.text)).toEqual([
      'Mo',
      '16:00 bis 17:30',
      'Mi',
      '18:00-19:00',
    ]);
    expect(zerlegeKurszeiten('nach Absprache')).toEqual([{ text: 'nach Absprache', gross: false }]);
    expect(zerlegeKurszeiten('')).toEqual([]);
  });
});
