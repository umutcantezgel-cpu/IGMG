import { describe, expect, it } from 'vitest';
import { torZiel } from '@/components/mein-bereich/torziel';

/** Tor auf dem Lernweg (Welle 20, B2): Ziel je Kursart; wo es nichts zum Üben gibt, bleibt es ein Bild. */
describe('Ziel des leuchtenden Tores', () => {
  it('Elifbe übt, Koran und Hifz lesen, Tecvid und Ilmihal haben kein Ziel', () => {
    expect(torZiel('elifbe')).toEqual({ wort: 'ueben', pfad: { pathname: '/elifbe/ueben', hash: 'uebung' } });
    expect(['kuran', 'hifz'].map((k) => torZiel(k))).toEqual(Array(2).fill({ wort: 'lesen', pfad: '/quran' }));
    expect(['tecvid', 'ilmihal', 'anderes'].map((k) => torZiel(k))).toEqual([undefined, undefined, undefined]);
  });
});
