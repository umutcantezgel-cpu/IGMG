import { describe, expect, it } from 'vitest';
import { ALTER_BIS, ALTER_VON, alterAm, KLASSENALTER, klasseFuerAlter, klasseFuerGeburt } from '@/lib/lernen/klassenalter';
import { KLASSEN } from '@/lib/lernen/schueler';

/** Welle 20, A1/A2: Alter → Klasse für den Regler der Korankurse und das Siegel der Voranmeldung. */
const HEUTE = '2026-12-23';

describe('klasseFuerAlter', () => {
  it('Grenzen wie im Anmeldeformular: bis 5 Kindergarten, 6 bis 9 Vorbereitung, ab 10 Grundkurs', () => {
    const erwartet = { 4: 'kindergarten', 5: 'kindergarten', 6: 'vorbereitung', 9: 'vorbereitung', 10: 'grundkurs', 16: 'grundkurs' };
    for (const [alter, klasse] of Object.entries(erwartet)) expect(klasseFuerAlter(Number(alter)), alter).toBe(klasse);
    expect(klasseFuerAlter(2)).toBe('kindergarten');
    expect(klasseFuerAlter(17)).toBe('grundkurs');
  });

  it('jede Klasse kommt vor, ohne Lücke zwischen den Enden des Reglers', () => {
    expect(Object.keys(KLASSENALTER)).toEqual([...KLASSEN]);
    const alter = KLASSEN.flatMap((k) => {
      const [ab, bis] = KLASSENALTER[k];
      return Array.from({ length: bis - ab + 1 }, (_, i) => ab + i);
    });
    expect(alter).toEqual(Array.from({ length: ALTER_BIS - ALTER_VON + 1 }, (_, i) => ALTER_VON + i));
  });
});

describe('klasseFuerGeburt', () => {
  it('Geburtstag zählt ab dem Tag selbst', () => {
    expect(klasseFuerGeburt('2020-12-24', HEUTE)).toEqual({ klasse: 'kindergarten', jahre: 5, zuJung: false });
    expect(klasseFuerGeburt('2020-12-23', HEUTE)).toEqual({ klasse: 'vorbereitung', jahre: 6, zuJung: false });
    expect(klasseFuerGeburt('2016-12-23', HEUTE)).toMatchObject({ klasse: 'grundkurs', jahre: 10 });
  });

  it('unter 4½ Jahren noch zu jung, mit 4½ passt der Kindergarten', () => {
    expect(klasseFuerGeburt('2022-06-24', HEUTE)).toEqual({ klasse: 'kindergarten', jahre: 4, zuJung: true });
    expect(klasseFuerGeburt('2022-06-23', HEUTE)).toEqual({ klasse: 'kindergarten', jahre: 4, zuJung: false });
  });

  it('kein Vorschlag, solange das Datum fehlt, halb getippt ist, in der Zukunft liegt oder über 18 Jahre her ist', () => {
    for (const datum of [undefined, '', '2018-05', '0020-05-04', '2027-01-01', '2008-11-01'])
      expect(klasseFuerGeburt(datum, HEUTE), datum).toBeNull();
  });

  it('Schalttag: Geburtstag in anderen Jahren am 1. März', () => {
    expect(alterAm('2020-02-29', '2026-02-28')).toBe(5);
    expect(alterAm('2020-02-29', '2026-03-01')).toBe(6);
  });
});
