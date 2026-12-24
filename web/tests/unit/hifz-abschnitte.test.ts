import { describe, expect, it } from 'vitest';
import { eingetragen, type Hifzeintrag, istGanz, legeAuf, nachbarsuren, naechstesStueck, standAus } from '@/lib/lernen/hifz';

/** Hifz-Band (Welle 28): je Vers der letzte Stand, das nächste Stück, die nächste Sure. */
const stueck = (von: number, bis: number, bewertung: number | null = null, datum = '2026-12-01') => ({ von, bis, bewertung, datum });
const eintrag = (sure: number, vonVers: number, bisVers: number, datum: string, verse: number): Hifzeintrag => ({
  sure,
  vonVers,
  bisVers,
  datum,
  verse,
  bewertung: null,
});

describe('Abschnitte', () => {
  it('der jüngere Eintrag deckt den älteren zu, was übersteht, behält seinen Stand', () => {
    const erst = legeAuf([], stueck(1, 10, 2));
    expect(legeAuf(erst, stueck(4, 6, 5, '2026-12-08'))).toEqual([stueck(1, 3, 2), stueck(4, 6, 5, '2026-12-08'), stueck(7, 10, 2)]);
    // Rand an Rand, ganz darüber
    expect(legeAuf(erst, stueck(11, 12, 4))).toEqual([stueck(1, 10, 2), stueck(11, 12, 4)]);
    expect(legeAuf([stueck(2, 3), stueck(5, 5)], stueck(1, 6, 4))).toEqual([stueck(1, 6, 4)]);
  });

  it('fasst Verse zusammen und lässt Lücken stehen', () => {
    expect(eingetragen([stueck(5, 7), stueck(1, 2), stueck(3, 3), stueck(6, 9)])).toEqual([
      { von: 1, bis: 3 },
      { von: 5, bis: 9 },
    ]);
    expect(istGanz([stueck(1, 3), stueck(4, 7)], 7)).toBe(true);
    expect(istGanz([stueck(1, 3), stueck(5, 7)], 7)).toBe(false);
    expect(istGanz([], 7)).toBe(false);
  });
});

describe('Das nächste Stück', () => {
  it('steht hinter dem letzten Vers und ist so lang wie beim letzten Mal', () => {
    expect(naechstesStueck([], 7)).toEqual({ von: 1, bis: 3 });
    expect(naechstesStueck([stueck(1, 2)], 7, stueck(1, 2))).toEqual({ von: 3, bis: 4 });
    // Nie länger als zehn Verse
    expect(naechstesStueck([stueck(1, 40)], 286, stueck(1, 40))).toEqual({ von: 41, bis: 50 });
  });

  it('endet mit der Sure und ragt nicht in Eingetragenes', () => {
    expect(naechstesStueck([stueck(1, 5)], 7, stueck(1, 5))).toEqual({ von: 6, bis: 7 });
    expect(naechstesStueck([stueck(1, 3), stueck(6, 7)], 10, stueck(1, 3))).toEqual({ von: 4, bis: 5 });
  });

  it('füllt nach einer Wiederholung die erste Lücke', () => {
    expect(naechstesStueck([stueck(1, 6)], 10, stueck(1, 2))).toEqual({ von: 7, bis: 8 });
    expect(naechstesStueck([stueck(3, 7)], 7, stueck(3, 7))).toEqual({ von: 1, bis: 2 });
    expect(naechstesStueck([stueck(1, 7)], 7, stueck(1, 7))).toBeNull();
  });
});

describe('Die nächste Sure', () => {
  const verse = new Map([
    [1, 7],
    [2, 286],
    [112, 4],
    [113, 5],
    [114, 6],
  ]);
  const suren = Array.from({ length: 114 }, (_, i) => ({ nr: i + 1, verse: verse.get(i + 1) ?? 50 }));

  it('geht in der Richtung weiter, in der das Kind gegangen ist', () => {
    expect(nachbarsuren(113, [113, 114], suren, new Set([113, 114]))).toEqual([112, 1]);
    expect(nachbarsuren(3, [3, 2], suren, new Set([2, 3]))).toEqual([4, 1]);
    // Von der ersten zur letzten Sure ist ein Schritt zurück
    expect(nachbarsuren(114, [114, 1], suren, new Set([114, 1]))).toEqual([113, 2]);
  });

  it('nennt ohne Richtung die kürzere zuerst', () => {
    expect(nachbarsuren(1, [1], suren, new Set([1]))).toEqual([114, 2]);
  });
});

describe('Stand eines Kindes', () => {
  it('jüngste Sure zuerst; am selben Tag die, in der noch Verse offen sind', () => {
    const s = standAus([
      eintrag(114, 1, 6, '2026-12-08', 6),
      eintrag(113, 1, 2, '2026-12-08', 5),
      eintrag(1, 1, 7, '2026-12-01', 7),
      eintrag(114, 1, 3, '2026-12-01', 6),
    ]);
    expect(s.suren.map((x) => x.nr)).toEqual([113, 114, 1]);
    expect(s.letzte).toEqual({ sure: 113, von: 1, bis: 2 });
    expect(s.suren[1]?.stuecke).toEqual([stueck(1, 6, null, '2026-12-08')]);
    expect(standAus([])).toEqual({ suren: [], letzte: null });
  });
});
