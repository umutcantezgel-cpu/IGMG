import { describe, expect, it } from 'vitest';
import { bedarfOhneTermin, bedarfZumTermin, type FreierPlatz } from '@/lib/ehrenamt/oeffentlich';

/** Was öffentlich an der Dienstwand hängt (Abschnitt „Mithelfen“). Zeiten in Weltzeit; im Winter ist Berlin eine Stunde voraus. */
const platz = (werte: Partial<FreierPlatz>): FreierPlatz => ({
  symbol: 'tee',
  veranstaltungId: null,
  einmalig: true,
  beginn: '2027-01-08T11:30:00.000Z',
  frei: 1,
  ...werte,
});

describe('Übersicht der Veranstaltungen: Dienste ohne Termin', () => {
  it('zählt gleiche Zeichen zusammen, in fester Reihenfolge', () => {
    const liste = [platz({ symbol: 'putzen', frei: 3 }), platz({ frei: 2 }), platz({ frei: 4, beginn: '2027-01-15T11:30:00.000Z' })];
    expect(bedarfOhneTermin(liste, '2027-01-06')).toEqual([
      { symbol: 'tee', frei: 6 },
      { symbol: 'putzen', frei: 3 },
    ]);
  });

  it('schaut vierzehn Tage voraus, gerechnet in Berliner Tagen', () => {
    // 19.01., 23:30 Uhr in Berlin gehört noch dazu, 20.01., 0:30 Uhr nicht mehr
    expect(bedarfOhneTermin([platz({ beginn: '2027-01-19T22:30:00.000Z' })], '2027-01-06')).toHaveLength(1);
    expect(bedarfOhneTermin([platz({ beginn: '2027-01-19T23:30:00.000Z' })], '2027-01-06')).toEqual([]);
    expect(bedarfOhneTermin([platz({ beginn: '2027-01-05T10:00:00.000Z' })], '2027-01-06')).toEqual([]);
  });

  it('lässt Dienste einer Veranstaltung weg; ohne Bedarf bleibt nichts', () => {
    expect(bedarfOhneTermin([platz({ veranstaltungId: 'fest' })], '2027-01-06')).toEqual([]);
    expect(bedarfOhneTermin([], '2027-01-06')).toEqual([]);
  });
});

describe('Seite einer Veranstaltung', () => {
  const vortag = platz({ symbol: 'aufbau', veranstaltungId: 'fest', beginn: '2027-01-07T17:00:00.000Z', frei: 5 });

  it('einmaliger Termin: auch das Aufbauen am Vortag', () => {
    const liste = [vortag, platz({ veranstaltungId: 'fest' }), platz({ veranstaltungId: 'anderes', frei: 9 }), platz({ frei: 9 })];
    expect(bedarfZumTermin(liste, { id: 'fest', beginn: '2027-01-08T12:00:00.000Z' })).toEqual([
      { symbol: 'tee', frei: 1 },
      { symbol: 'aufbau', frei: 5 },
    ]);
  });

  it('Serie: nur der gezeigte Tag, nach Berliner Kalender', () => {
    const reihe = [
      platz({ veranstaltungId: 'kurs', einmalig: false, beginn: '2027-01-08T23:30:00.000Z', frei: 2 }),
      platz({ veranstaltungId: 'kurs', einmalig: false, beginn: '2027-01-16T09:00:00.000Z', frei: 4 }),
    ];
    expect(bedarfZumTermin(reihe, { id: 'kurs', beginn: '2027-01-09T09:00:00.000Z' })).toEqual([{ symbol: 'tee', frei: 2 }]);
    expect(bedarfZumTermin(reihe, { id: 'kurs', beginn: '2027-01-23T09:00:00.000Z' })).toEqual([]);
  });
});
