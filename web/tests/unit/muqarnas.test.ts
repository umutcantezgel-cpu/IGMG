import { describe, expect, it } from 'vitest';
import { drehungen, KRAENZE } from '@/lib/ornament/muqarnas';

/** Rest auf eine Teilung von `teil` Grad, um 0 herum */
const rest = (grad: number, teil: number) => Math.abs(grad / teil - Math.round(grad / teil)) * teil;

describe('Muqarnas-Gewölbe', () => {
  it('jeder Zapfen sitzt unter einer Bogenspitze des nächsthöheren Kranzes', () => {
    for (let nr = 1; nr < KRAENZE.length; nr++) {
      const halbe = 180 / KRAENZE[nr].zahl;
      const spitzen = drehungen(nr - 1);
      const zapfen = drehungen(nr).map((g) => g + halbe);
      for (const s of spitzen) expect(Math.min(...zapfen.map((z) => rest(z - s, 360))), `Kranz ${nr}`).toBeLessThan(0.05);
    }
  });
  it('die Kränze werden nach außen größer und überdecken sich', () => {
    KRAENZE.slice(1).forEach((k, i) => {
      expect(k.zapfen).toBeGreaterThan(KRAENZE[i].zapfen);
      expect(k.zapfen).toBeLessThan(KRAENZE[i].zapfen + KRAENZE[i].bogen * 1.45 + 40);
      expect(k.zahl % KRAENZE[i].zahl).toBe(0);
    });
  });
});
