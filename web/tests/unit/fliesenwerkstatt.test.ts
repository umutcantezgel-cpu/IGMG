import { describe, expect, it } from 'vitest';
import {
  alsSvg,
  alsText,
  ausText,
  FLAECHEN,
  flaeche,
  FORM,
  GLASUREN,
  musterAus,
  nummer,
  REIHEN,
  spiegelungen,
} from '@/lib/ornament/werkstatt';

/** Fliesenwerkstatt: Zählung der Flächen, Spiegelung, festes Muster aus einem Wort und der geteilte Link. */
describe('Fliesenwerkstatt', () => {
  const alle = Array.from({ length: FLAECHEN }, (_, i) => i);

  it('zählt jede Fläche genau einmal', () => {
    expect(FLAECHEN).toBe(2 * REIHEN ** 2 + (REIHEN + 1) ** 2);
    for (const nr of alle) expect(nummer(flaeche(nr))).toBe(nr);
  });

  it('spiegelt in sich: gleiche Art, höchstens acht, jede Fläche der Gruppe führt zur selben Gruppe', () => {
    for (const nr of alle) {
      const gruppe = spiegelungen(nr);
      expect(gruppe).toContain(nr);
      expect([1, 4, 8]).toContain(gruppe.length);
      for (const g of gruppe) {
        expect(flaeche(g).art).toBe(flaeche(nr).art);
        expect(spiegelungen(g).toSorted((a, b) => a - b)).toEqual(gruppe.toSorted((a, b) => a - b));
      }
    }
  });

  it('gleiches Wort, gleiche Wand – und immer spiegelgleich', () => {
    for (const wort of ['Wetzlar', 'Fatih', 'çini', '7']) {
      const wand = musterAus(wort);
      expect(wand).toEqual(musterAus(wort));
      expect(wand.every((f) => f >= 0 && f < GLASUREN.length)).toBe(true);
      for (const nr of alle) for (const g of spiegelungen(nr)) expect(wand[g]).toBe(wand[nr]);
    }
    expect(musterAus('Wetzlar')).not.toEqual(musterAus('Fatih'));
  });

  it('geteilter Link: hin und zurück gleich, Fremdes wird abgelehnt', () => {
    const farben = alle.map((i) => (i * 5) % 8);
    expect(ausText(alsText(farben, 0.7))).toEqual({ farben, innen: 0.7 });
    for (const text of ['', '70.', 'x', '70.<script>', `99.${'A'.repeat(FLAECHEN / 2)}`]) expect(ausText(text)).toBeNull();
  });

  it('Ausmalbild ohne Farben, Bild mit aufgelösten Farben', () => {
    const wand = musterAus('Wetzlar');
    const malen = alsSvg(wand, FORM.start, null, '#000');
    expect(malen.match(/fill="none"/g)?.length).toBe(FLAECHEN + 1);
    const bild = alsSvg(wand, FORM.start, (g) => `farbe-${g}`, '#000');
    expect(bild).not.toContain('var(');
    expect(bild).toContain('farbe-');
  });
});
