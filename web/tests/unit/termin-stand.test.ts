import { describe, expect, it } from 'vitest';
import { programmZeiten, standVon } from '@/lib/termine/stand';

/** Berliner Winterzeit (UTC+1) */
const um = (zeit: string, tag = 12) => Date.parse(`2026-12-${tag}T${zeit}:00+01:00`);
const iso = (zeit: string, tag = 12) => new Date(um(zeit, tag)).toISOString();

describe('Stand eines Termins', () => {
  const termin = { von: um('19:00'), bis: um('21:00') };

  it('sagt nur am Tag selbst etwas', () => {
    expect(standVon(um('23:59', 11), termin)).toBeNull();
    expect(standVon(um('00:00'), termin)).toBe('heute');
    expect(standVon(um('18:59'), termin)).toBe('heute');
    expect(standVon(um('19:00'), termin)).toBe('laeuft');
    expect(standVon(um('20:59'), termin)).toBe('laeuft');
    expect(standVon(um('21:00'), termin)).toBe('vorbei');
    expect(standVon(um('23:59'), termin)).toBe('vorbei');
    expect(standVon(um('00:00', 13), termin)).toBeNull();
  });

  it('behauptet ohne Ende nicht, dass er noch läuft', () => {
    const offen = { von: um('19:00'), bis: null };
    expect(standVon(um('18:00'), offen)).toBe('heute');
    expect(standVon(um('19:00'), offen)).toBe('begonnen');
    expect(standVon(um('23:59'), offen)).toBe('begonnen');
    expect(standVon(um('00:00', 13), offen)).toBeNull();
  });

  it('läuft über Mitternacht weiter; endet er um Mitternacht, ist der Tag zu Ende', () => {
    const nacht = { von: um('22:00'), bis: um('01:00', 13) };
    expect(standVon(um('00:30', 13), nacht)).toBe('laeuft');
    expect(standVon(um('01:30', 13), nacht)).toBe('vorbei');
    expect(standVon(um('00:00', 14), nacht)).toBeNull();
    expect(standVon(um('23:59'), { von: um('22:00'), bis: um('00:00', 13) })).toBe('laeuft');
    expect(standVon(um('00:00', 13), { von: um('22:00'), bis: um('00:00', 13) })).toBeNull();
  });

  it('ganztägig: den ganzen Tag „heute“, bei mehreren Tagen jeden', () => {
    expect(standVon(um('15:00'), { von: um('00:00'), bis: null }, true)).toBe('heute');
    expect(standVon(um('00:00', 13), { von: um('00:00'), bis: null }, true)).toBeNull();
    expect(standVon(um('15:00', 13), { von: um('00:00'), bis: um('00:00', 14) }, true)).toBe('heute');
    expect(standVon(um('00:00', 14), { von: um('00:00'), bis: um('00:00', 14) }, true)).toBeNull();
  });
});

describe('Zeiten eines Programms', () => {
  it('jeder Punkt dauert bis zum nächsten, der letzte bis zum Ende', () => {
    expect(programmZeiten(iso('14:00'), iso('17:00'), ['14:00', '15:00', '16:00'])).toEqual([
      { von: um('14:00'), bis: um('15:00') },
      { von: um('15:00'), bis: um('16:00') },
      { von: um('16:00'), bis: um('17:00') },
    ]);
  });

  it('ohne Ende bleibt der letzte offen; gleichzeitige Punkte laufen gemeinsam', () => {
    expect(programmZeiten(iso('14:00'), null, ['13:30', '14:00', '14:00', '15:00']).map((p) => p.bis)).toEqual([
      um('14:00'),
      um('15:00'),
      um('15:00'),
      null,
    ]);
  });

  it('nach Mitternacht geht es am nächsten Tag weiter', () => {
    expect(programmZeiten(iso('22:00'), iso('02:00', 13), ['21:30', '23:00', '00:30']).map((p) => p.von)).toEqual([
      um('21:30'),
      um('23:00'),
      um('00:30', 13),
    ]);
  });

  it('ganztägiger Termin: Der Beginn um Mitternacht verschiebt nichts', () => {
    expect(programmZeiten(iso('00:00'), null, ['09:00', '18:00']).map((p) => p.von)).toEqual([um('09:00'), um('18:00')]);
  });
});
