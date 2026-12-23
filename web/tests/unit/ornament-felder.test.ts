import { describe, expect, it } from 'vitest';
import { kachelFelder, VORLAGEN, type OrnamentArt, type Punkt } from '@/lib/ornament/geometrie';

const inhalt = (p: readonly Punkt[]) =>
  Math.abs(p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0)) / 2;

/** Bereichswände (ADR 0055): Die Felder decken die Kachel lückenlos, der Hauptstern hat die Zacken der Vorlage. */
describe('kachelFelder', () => {
  it.each([
    ['feld36', 63, 10],
    ['zwoelf34', 67.5, 12],
    ['acht', 67.5, 8],
  ] satisfies [OrnamentArt, number, number][])('%s bei %s Grad: lückenlos, %s Zacken', (art, winkel, zacken) => {
    const k = kachelFelder(art, 200, winkel);
    expect(k.felder.reduce((s, f) => s + inhalt(f.p), 0)).toBeCloseTo(k.breite * k.hoehe, 0);
    const haupt = k.felder.filter((f) => f.haupt);
    expect(haupt.length).toBeGreaterThan(0);
    for (const f of haupt) expect(f.p.length).toBe(2 * zacken);
    expect(VORLAGEN[art].zacken).toBe(zacken);
  });
});
