import { describe, expect, it } from 'vitest';
import type { LektionsStand } from '@/lib/lernapp/ereignisse/ableiten';
import { buchstabenAus } from '@/lib/lernapp/oberflaeche/buchstaben';
import { kursStuecke } from '@/lib/lernapp/oberflaeche/fortschritt';
import { nochEinmal } from '@/lib/lernapp/oberflaeche/nocheinmal';

/** Was die Seiten aus geschafften Lektionen ableiten (Welle 23, Block C): „Noch einmal“, Buchstabenschrank, Werkschau. */
const stand = (lektion: string, o: Partial<LektionsStand> = {}): LektionsStand => ({
  lektion,
  kurs: lektion.split('.')[0]!,
  art: 'lektion',
  erledigt: true,
  besteQuote: 1,
  anzahl: 1,
  zuletzt: '2026-12-20T10:00:00Z',
  ...o,
});

describe('„Noch einmal“ ohne fällige Karten', () => {
  it('stellt die Lektion mit den meisten Fehlern voran, bei gleichem Ergebnis die älteste', () => {
    const l = [
      stand('ar-aus-de.a1.e00-de.l01', { zuletzt: '2026-12-21T10:00:00Z' }),
      stand('ar-aus-de.a1.e00-de.l02', { besteQuote: 0.5 }),
      stand('ar-aus-de.a1.e00-de.l03'),
    ];
    expect(nochEinmal(l, 'ar-aus-de')).toEqual(['ar-aus-de.a1.e00-de.l02', 'ar-aus-de.a1.e00-de.l03', 'ar-aus-de.a1.e00-de.l01']);
  });

  it('bleibt beim Kurs, lässt Wiederholungsrunden weg und nennt höchstens fünf', () => {
    const viele = Array.from({ length: 8 }, (_, i) => stand(`islam.grund.e01.l0${i + 1}`));
    const l = [...viele, stand('tr-aus-de.a1.e01.l01'), stand('islam.wiederholung', { art: 'wiederholung', besteQuote: 0 })];
    expect(nochEinmal(l, 'islam')).toEqual(viele.slice(0, 5).map((x) => x.lektion));
    expect(nochEinmal(l, 'koran')).toEqual([]);
    // die Wiederholungslektion einer Einheit gehört zum Kurs, nur die Runde nicht
    const einheit = [stand('islam.grund.e01.l07', { art: 'wiederholung', besteQuote: 0.5 }), ...viele];
    expect(nochEinmal(einheit, 'islam')[0]).toBe('islam.grund.e01.l07');
  });
});

describe('Kennengelernte Buchstaben', () => {
  const lektionen = [
    { schluessel: 'l01', aufgaben: [{ typ: 'schrift_ar', ziel: 'be' }, { typ: 'tipp' }, { typ: 'schrift_ar', ziel: 'te' }] },
    {
      schluessel: 'l02',
      aufgaben: [
        { typ: 'schrift_ar', ziel: 'mim' },
        { typ: 'schrift_ar', ziel: 'be' },
      ],
    },
  ];
  it('kommen aus den geschafften Lektionen, jeder einmal und in der Reihenfolge des Kurses', () => {
    expect(buchstabenAus(lektionen, new Set())).toEqual([]);
    expect(buchstabenAus(lektionen, new Set(['l01']))).toEqual(['be', 'te']);
    expect(buchstabenAus(lektionen, new Set(['l02', 'l01']))).toEqual(['be', 'te', 'mim']);
  });
});

describe('Werkschau unter „Fortschritt“', () => {
  it('zeigt je Kurs nur Stufen, in denen etwas geschafft ist, zuletzt Geübtes zuerst', () => {
    const stuecke = kursStuecke([
      stand('de-aus-tr.a1.e01.l01', { zuletzt: '2026-12-01T10:00:00Z' }),
      stand('ar-aus-tr.a1.e00-tr.l01', { zuletzt: '2026-12-10T10:00:00Z' }),
      stand('de-aus-tr.b1.e01.l01', { zuletzt: '2026-12-22T10:00:00Z' }),
    ]);
    expect(stuecke.map((s) => [s.kurs, s.stufen])).toEqual([
      ['de-aus-tr', ['b1', 'a1']],
      ['ar-aus-tr', ['a1']],
    ]);
  });
});
