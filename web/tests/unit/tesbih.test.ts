import { describe, expect, it } from 'vitest';
import { stelle, teile } from '@/components/website/tesbih/kette';

const nummern = (gezaehlt: number, ziel: 33 | 99, art: string) =>
  teile(gezaehlt, ziel)
    .filter((t) => t.art === art)
    .map((t) => t.nr);

describe('Tesbih', () => {
  it('zählt in Runden, die Null gibt es nur am Anfang', () => {
    expect(stelle(0, 33)).toEqual({ zahl: 0, runde: 1 });
    expect(stelle(33, 33)).toEqual({ zahl: 33, runde: 1 });
    expect(stelle(34, 33)).toEqual({ zahl: 1, runde: 2 });
    expect(stelle(99, 99)).toEqual({ zahl: 99, runde: 1 });
  });

  it('setzt die Scheiben nach 11 und 22 (bei 99 nach 33 und 66) und die Imame ans Ende der Runde', () => {
    expect(nummern(11, 33, 'pul')).toEqual([11]);
    expect(nummern(22, 33, 'pul')).toEqual([11, 22]);
    expect(nummern(33, 33, 'imame')).toEqual([33]);
    expect(nummern(33, 99, 'pul')).toEqual([33]);
    expect(nummern(99, 99, 'imame')).toEqual([99]);
    expect(nummern(11, 99, 'pul')).toEqual([]);
  });

  it('lässt unten eine Lücke: gezählte Perlen links, die anderen rechts', () => {
    const drehung = (t: { transform: string }) => Number(/rotate\((-?[\d.]+)deg\)/.exec(t.transform)?.[1]);
    for (const t of teile(40, 33).filter((x) => x.art === 'perle')) expect(drehung(t) > 0, String(t.nr)).toBe(t.nr < 40);
  });
});
