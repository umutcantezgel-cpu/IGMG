import { describe, expect, it } from 'vitest';
import { halbjahr } from '@/lib/kalender/takvim';

/** Alte Zählung auf dem Takvim-Blatt: beide Hälften beginnen mit Tag 1 und laufen über den Jahreswechsel. */
describe('Kasım und Hızır', () => {
  it.each([
    ['2026-11-07', 'hizir', 186],
    ['2026-11-08', 'kasim', 1],
    ['2026-12-23', 'kasim', 46],
    ['2027-01-01', 'kasim', 55],
    ['2027-05-05', 'kasim', 179],
    ['2028-05-05', 'kasim', 180],
    ['2027-05-06', 'hizir', 1],
  ])('%s: %s %i', (datum, name, tag) => {
    expect(halbjahr(datum)).toEqual({ name, tag });
  });
});
