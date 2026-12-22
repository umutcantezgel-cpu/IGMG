import { describe, expect, it } from 'vitest';
import { berechneTag } from '@/lib/gebetszeiten/berechnung';
import { jahresflaeche, jahreskurven, jahresminuten, tagNach, wendetage } from '@/lib/gebetszeiten/jahr';
import { GEBETE } from '@/lib/gebetszeiten/typen';

/** Jahresbild der Gebetszeiten: Kurven hin und zurück, Reihenfolge der Zeiten, Wendetage und Zeitumstellung. */
describe('Jahresbild', () => {
  const tage = Array.from({ length: 365 }, (_, i) => tagNach('2027-01-01', i)).map((datum) => ({ ...berechneTag(datum), datum }));
  const minuten = jahresminuten(jahreskurven(tage));

  it('jede Zeit bleibt minutengenau, und die sechs Zeiten stehen in ihrer Reihenfolge', () => {
    for (const i of [0, 100, 171, 300, 364]) {
      const uhr = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      for (const g of GEBETE) expect(uhr(minuten[g][i] ?? -1)).toBe(tage[i]?.[g]);
      const reihe = GEBETE.map((g) => minuten[g][i] ?? 0);
      expect(reihe).toEqual(reihe.toSorted((a, b) => a - b));
    }
  });

  it('kürzester und längster Tag liegen an den Sonnenwenden', () => {
    const { kurz, lang } = wendetage(minuten);
    expect(tagNach('2027-01-01', kurz)).toMatch(/^2027-12-(19|2\d)$/);
    expect(tagNach('2027-01-01', lang)).toMatch(/^2027-06-(1[5-9]|2\d)$/);
  });

  it('Fläche schließt bis Mitternacht, die Zeitumstellung bleibt eine senkrechte Kante', () => {
    const d = jahresflaeche(minuten.ogle);
    expect(d).toMatch(/^M0 \d+l/);
    expect(d.endsWith('H365V1440H0z')).toBe(true);
    expect(d.match(/l0 -?(?:59|60|61)(?!\d)/g)?.length).toBe(2);
  });
});
