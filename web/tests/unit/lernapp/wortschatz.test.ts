import { describe, expect, it } from 'vitest';
import type { Kartenstand } from '@/lib/lernapp/bewertung';
import { ordneWoerter } from '@/lib/lernapp/oberflaeche/wortschatz';

const JETZT = new Date('2026-12-23T10:00:00Z');
const karte = (name: string, o: Partial<Kartenstand> = {}): Kartenstand => ({
  karte: `tr-aus-de:tr.a1.e01.${name}`,
  faellig: '2027-01-10T10:00:00Z',
  stabilitaet: 1,
  schwierigkeit: 5,
  tageVergangen: 0,
  tageGeplant: 0,
  lernschritt: 0,
  wiederholungen: 1,
  fehler: 0,
  zustand: 'lernen',
  zuletzt: '2026-12-20T10:00:00Z',
  letzteNote: 'gut',
  parameterversion: 'x',
  ...o,
});
const e = (text: string, sprache: 'tr' | 'de') => ({ text, sprache, quelle: 'q', lizenz: 'l' });
const EINTRAEGE = {
  'tr.a1.e01.ad': e('ad', 'tr'),
  'tr.a1.e01.ad@de': e('Name', 'de'),
  'tr.a1.e01.su': { ...e('su', 'tr'), hinweis: true as const },
  'tr.a1.e01.su@de': e('Wasser', 'de'),
  'tr.a1.e01.s0001': e('Adın ne?', 'tr'),
  'tr.a1.e01.s0001@de': e('Wie heißt du?', 'de'),
};

describe('Wortschatz aus Karten und Paketeinträgen', () => {
  it('trennt Wörter und Sätze, zuletzt Geübtes zuerst, Stufe nach Stabilität', () => {
    const k = ordneWoerter(
      'tr-aus-de',
      [
        karte('ad', { stabilitaet: 12 }),
        karte('su', { stabilitaet: 4, zuletzt: '2026-12-22T10:00:00Z', faellig: '2026-12-23T09:00:00Z' }),
        karte('s0001'),
      ],
      EINTRAEGE,
      JETZT,
    );
    expect(k.woerter.map((w) => [w.text, w.uebersetzung, w.stufe, w.faellig, w.ungeprueft])).toEqual([
      ['su', 'Wasser', 2, true, true],
      ['ad', 'Name', 3, false, false],
    ]);
    expect(k.saetze.map((w) => [w.text, w.stufe])).toEqual([['Adın ne?', 1]]);
    expect([k.faellig, k.fehlt]).toEqual([1, 0]);
  });

  it('„bereit“ zählt, was „Wiederholen“ zeigt: auch ohne Fälliges die noch unsicheren Einträge', () => {
    const k = (karten: Kartenstand[]) => ordneWoerter('tr-aus-de', karten, EINTRAEGE, JETZT);
    const unsicher = k([karte('ad', { stabilitaet: 12 }), karte('su'), karte('s0001', { letzteNote: 'schwer', stabilitaet: 5 })]);
    expect([unsicher.faellig, unsicher.bereit]).toEqual([0, 2]);
    const fest = k([karte('ad', { stabilitaet: 12 })]);
    expect([fest.faellig, fest.bereit]).toEqual([0, 0]);
    // Der Satz nennt alle, nicht nur die 15 der nächsten Runde
    expect(k(Array.from({ length: 40 }, (_, i) => karte(`wort${i}`))).bereit).toBe(40);
  });

  it('nennt den Artikel eines deutschen Nomens nur, wenn das Paket ihn hat und das Wort ihn nicht schon trägt', () => {
    const wort = (name: string, text: string, artikel?: string) => ({
      [`de.b1.e01.${name}`]: { ...e(text, 'de'), ...(artikel ? { artikel } : {}) },
      [`de.b1.e01.${name}@tr`]: e(`[${name}]`, 'tr'),
    });
    const { woerter, buchstaben } = ordneWoerter(
      'de-aus-tr',
      ['alltag', 'generation', 'aufwachsen', 'leute', 'andenken'].map((n) => karte(n, { karte: `de-aus-tr:de.b1.e01.${n}` })),
      {
        ...wort('alltag', 'Alltag', 'der'),
        ...wort('generation', 'Generation', 'die'),
        ...wort('aufwachsen', 'aufwachsen'),
        ...wort('leute', 'Leute', 'der/die'),
        ...wort('andenken', 'das Andenken', 'das'),
      } as Parameters<typeof ordneWoerter>[2],
      JETZT,
    );
    expect(Object.fromEntries(woerter.map((w) => [w.text, w.artikel]))).toEqual({
      Alltag: 'der',
      Generation: 'die',
      aufwachsen: undefined,
      Leute: undefined,
      'das Andenken': undefined,
    });
    // Buchstaben kommen aus den Lektionen, nicht aus den Karten
    expect(buchstaben).toEqual([]);
  });

  it('zählt als fehlend nur Karten, deren Paket nicht zu haben ist', () => {
    const karten = [karte('unbekannt')];
    expect(ordneWoerter('tr-aus-de', karten, EINTRAEGE, JETZT).fehlt).toBe(0);
    expect(ordneWoerter('tr-aus-de', karten, {}, JETZT, new Set(['tr.a1.e01'])).fehlt).toBe(1);
  });
});
