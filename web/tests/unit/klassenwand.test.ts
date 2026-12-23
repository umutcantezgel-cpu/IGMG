import { describe, expect, it } from 'vitest';
import { KLASSEN, KLASSENBLATT, KLASSENRASTER, klassenwand, STUFEN } from '@/lib/ornament/ausmalbuch';
import { musterAus } from '@/lib/ornament/werkstatt';

/** Klassenwand: genau so viele Blätter wie gewählt, jeder Platz einmal, und Nachbarn tragen an der Naht dieselben Flächen. */
describe('Klassenwand', () => {
  const wand = { raster: 'acht', innen: 0.68, farben: musterAus('Wetzlar') } as const;

  it.each(KLASSEN)('%i Blätter füllen die Wand ohne Lücke und ohne leeres Blatt', (klasse) => {
    const { spalten, reihen } = KLASSENRASTER[klasse];
    expect(spalten * reihen).toBe(klasse);
    for (const stufe of STUFEN) {
      const blaetter = klassenwand(wand, klasse, stufe);
      expect(blaetter.map((b) => b.nr)).toEqual(Array.from({ length: klasse }, (_, i) => i + 1));
      expect(new Set(blaetter.map((b) => `${b.reihe} ${b.spalte}`)).size).toBe(klasse);
      for (const b of blaetter) expect(b.flaechen.length).toBeGreaterThan(3);
    }
  });

  it('Bild, Streifen und Marken passen auf A4', () => {
    const { x, y, b, h, kleben } = KLASSENBLATT;
    expect(kleben).toBe(5);
    expect(x + b + kleben).toBeLessThanOrEqual(200);
    expect(y + h + kleben).toBeLessThanOrEqual(272);
  });

  it('was über die Naht reicht, steht auf beiden Blättern gleich', () => {
    const blaetter = klassenwand(wand, 24, 'mittel');
    const [links, rechts] = [blaetter[7]!, blaetter[8]!];
    const naht = rechts.spalte * KLASSENBLATT.b;
    /** Unterpfade mit ihrer Spanne in x; `pfad` schreibt den Anfang absolut, danach relativ */
    const ueberNaht = (b: typeof links) =>
      b.flaechen
        .flatMap((f) => (f.d.match(/M[^M]+/g) ?? []).map((d) => ({ d, name: `${f.lage} ${f.farbe} ${d}` })))
        .filter(({ d }) => {
          const x0 = Number(/^M(-?[\d.]+)/.exec(d)?.[1]);
          return x0 > naht && x0 < naht + KLASSENBLATT.kleben;
        })
        .map((q) => q.name)
        .toSorted();
    expect(ueberNaht(links).length).toBeGreaterThan(0);
    expect(ueberNaht(links)).toEqual(ueberNaht(rechts));
  });
});
