import { describe, expect, it } from 'vitest';
import { STEINZEICHEN, zeichenFuer, zeichenPfad } from '@/lib/hatim/steinzeichen';
import { type Kastenstand, nachTat } from '@/lib/hatim/tat';

type Punkt = readonly [number, number];
type Strecke = readonly [Punkt, Punkt];

const drehsinn = ([ax, ay]: Punkt, [bx, by]: Punkt, [cx, cy]: Punkt) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
const auf = (p: Punkt, [a, b]: Strecke) =>
  drehsinn(a, b, p) === 0 &&
  Math.min(a[0], b[0]) <= p[0] &&
  p[0] <= Math.max(a[0], b[0]) &&
  Math.min(a[1], b[1]) <= p[1] &&
  p[1] <= Math.max(a[1], b[1]);
const beruehrt = (s: Strecke, t: Strecke) =>
  auf(s[0], t) ||
  auf(s[1], t) ||
  auf(t[0], s) ||
  auf(t[1], s) ||
  (drehsinn(...s, t[0]) !== drehsinn(...s, t[1]) && drehsinn(...t, s[0]) !== drehsinn(...t, s[1]));

/**
 * Zwölf erfundene Zeichen aus geraden Strichen (Welle 26). Ein offener Zug, der sich nie kreuzt oder berührt, kann weder ein Kreuz
 * noch ein geschlossener Stern sein; der dreistrichige Zickzack bleibt draußen, weil er an ein belastetes Zeichen erinnert.
 */
describe('Zeichen für übernommene Cüz', () => {
  it('zwölf verschiedene, drei bis fünf Striche, im Raster', () => {
    expect(STEINZEICHEN).toHaveLength(12);
    expect(new Set(STEINZEICHEN.map((_, i) => zeichenPfad(i))).size).toBe(12);
    for (const zug of STEINZEICHEN) {
      expect(zug.length - 1).toBeGreaterThanOrEqual(3);
      expect(zug.length - 1).toBeLessThanOrEqual(5);
      expect(zug.flat().every((n) => n >= 0 && n <= 6)).toBe(true);
    }
  });

  it.each(STEINZEICHEN.map((zug, i) => [i, zug] as const))(
    'Zeichen %i: offen, ohne Kreuzung, kein Zickzack aus drei Strichen',
    (_, zug) => {
      const strecken = zug.slice(1).map((p, i): Strecke => [zug[i], p]);
      for (let i = 0; i < strecken.length; i++)
        for (let j = i + 2; j < strecken.length; j++) expect(beruehrt(strecken[i], strecken[j]), `Strich ${i} und ${j}`).toBe(false);
      const knicke = zug.slice(2).map((p, i) => drehsinn(zug[i], zug[i + 1], p));
      if (strecken.length === 3) expect(knicke[0]).toBe(knicke[1]);
    },
  );

  it('dasselbe Konto trägt in derselben Hatim immer dasselbe Zeichen', () => {
    expect(zeichenFuer('konto-a', 'hatim-1')).toBe(zeichenFuer('konto-a', 'hatim-1'));
    const alle = new Set(Array.from({ length: 400 }, (_, i) => zeichenFuer(`konto-${i}`, 'hatim-1')));
    expect([...alle].sort((a, b) => a - b)).toEqual(STEINZEICHEN.map((_, i) => i));
  });
});

describe('Kasten gleich nach dem Tipp', () => {
  const leer: Kastenstand = { teile: Array.from({ length: 30 }, () => 'frei' as const), eigene: [], geschafft: [] };

  it('nehmen, gelesen, doch nicht, zurückgeben', () => {
    const genommen = nachTat(nachTat(leer, { tat: 'nimm', cuz: 7 }), { tat: 'nimm', cuz: 3 });
    expect([genommen.teile[6], genommen.eigene]).toEqual(['vergeben', [7, 3]]);
    const gelesen = nachTat(genommen, { tat: 'gelesen', cuz: 7 });
    expect([gelesen.teile[6], gelesen.eigene, gelesen.geschafft]).toEqual(['gelesen', [3], [7]]);
    const doch = nachTat(gelesen, { tat: 'doch', cuz: 7 });
    expect([doch.teile[6], doch.eigene, doch.geschafft]).toEqual(['vergeben', [3, 7], []]);
    expect(nachTat(nachTat(doch, { tat: 'zurueck', cuz: 7 }), { tat: 'zurueck', cuz: 3 })).toEqual(leer);
  });
});
