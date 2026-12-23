import { describe, expect, it } from 'vitest';
import { besondereTage } from '@/lib/kalender/besondere-tage';
import { felderPfad, jahresWand, STUECK, STUECKE } from '@/lib/kalender/jahreswand';

describe('Jahreswand', () => {
  it('hat für jeden Tag genau ein Feld, auch im längsten Jahr (54 Wochen)', () => {
    // 2028 ist ein Schaltjahr, 2000 beginnt an einem Samstag, 2012 an einem Sonntag (54 Wochen)
    for (const [jahr, tage] of [
      [2026, 365],
      [2028, 366],
      [2012, 366],
    ] as const) {
      const w = jahresWand(jahr, `${jahr}-12-31`, besondereTage(jahr));
      expect(w.tage).toHaveLength(tage);
      expect(new Set(w.tage.map((t) => `${t.spalte}-${t.reihe}`)).size).toBe(tage);
      expect(Math.max(...w.tage.map((t) => t.spalte))).toBeLessThan(STUECK * STUECKE.length);
      expect(w.monate).toHaveLength(12);
    }
  });
  it('kennt Freitage, Ramadan und Feste und trennt gewesene von kommenden Tagen', () => {
    const w = jahresWand(2026, '2026-12-23', besondereTage(2026));
    const tag = (d: string) => w.tage.find((t) => t.datum === d)!;
    expect(tag('2026-12-25')).toMatchObject({ reihe: 4, art: 'freitag', vergangen: false });
    expect(tag('2026-12-23').vergangen).toBe(true);
    expect(w.zahlen).toMatchObject({ tage: 365, vergangen: 357, freitage: 52 });
    expect(w.zahlen.ramadan).toBeGreaterThanOrEqual(29);
    expect(w.tage.filter((t) => t.ramadan).every((t) => ['ramadan', 'freitag', 'fest'].includes(t.art))).toBe(true);
  });
  it('schreibt die Felder eines Stücks als Pfad', () => {
    const w = jahresWand(2026, '2026-12-31', []);
    // Der 1. Januar 2026 ist ein Donnerstag: erste Spalte, vierte Reihe
    expect(felderPfad(w.tage, 0, (t) => t.datum === '2026-01-01')).toBe('M0 300h100v100h-100z');
  });
});
