import { describe, expect, it } from 'vitest';
import { tagesblatt } from '@/components/website/gebetszeiten/zeiten';
import { freitagGilt, freitagsangabe, istFreitag } from '@/lib/gebetszeiten/freitag';
import { GEBETE, type GebetszeitTag } from '@/lib/gebetszeiten/typen';

/**
 * Welle 20, D2: Nach dem Nachtgebet steht der nächste Tag da, um Mitternacht bleibt er stehen, von Hand geht es jederzeit; am
 * Freitag trägt die Mittagszeit bis zum Ende der Freitagszeit ihren Namen. Uhrzeiten sind feste Beispielwerte. Die Zeitpunkte
 * stehen mit ihrem Abstand zur Weltzeit da, damit Sommer- und Winterzeit wirklich geprüft sind.
 */
const zeiten = { imsak: '06:24', gunes: '08:18', ogle: '12:30', ikindi: '14:14', aksam: '16:33', yatsi: '18:15' };
const folge = (von: string, anzahl: number, z = zeiten): GebetszeitTag[] =>
  Array.from({ length: anzahl }, (_, i) => ({
    datum: new Date(Date.parse(`${von}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10),
    quelle: 'igmg',
    ...z,
  }));
// Mittwoch, 23., bis Samstag, 26. Dezember 2026
const tage = folge('2026-12-23', 4);
const blatt = (jetzt: string | null, wahl: Parameters<typeof tagesblatt>[3] = null, t = tage) =>
  tagesblatt(t, t[0]!.datum, jetzt ? new Date(jetzt) : null, wahl)!;

describe('Tagesblatt', () => {
  it('ohne Uhr (statisches HTML) steht der Tag des Servers da, ohne nächstes Gebet', () => {
    expect(blatt(null)).toMatchObject({ tag: { datum: '2026-12-23' }, istMorgen: false, davor: false, offen: undefined, naechstes: null });
  });

  it('bis zum Nachtgebet heute, ab seiner Minute morgen', () => {
    expect(blatt('2026-12-23T18:14:59+01:00')).toMatchObject({ tag: { datum: '2026-12-23' }, istMorgen: false, offen: undefined });
    expect(blatt('2026-12-23T18:15:00+01:00')).toMatchObject({
      tag: { datum: '2026-12-24' },
      istMorgen: true,
      davor: true,
      offen: 'imsak',
      naechstes: { gebet: 'imsak', morgen: true },
    });
  });

  it('um Mitternacht bleibt derselbe Tag stehen, er heißt nur nicht mehr „morgen“', () => {
    const vor = blatt('2026-12-23T23:59:59+01:00');
    const nach = blatt('2026-12-24T00:00:00+01:00');
    expect([vor.tag.datum, nach.tag.datum]).toEqual(['2026-12-24', '2026-12-24']);
    expect([vor.istMorgen, nach.istMorgen]).toEqual([true, false]);
    // Bis Imsak ist von diesem Tag noch nichts vorbei, und die erste Bahn bleibt offen
    expect(nach).toMatchObject({ davor: true, offen: 'imsak', naechstes: { gebet: 'imsak', morgen: false } });
    expect(blatt('2026-12-24T06:24:00+01:00')).toMatchObject({ davor: false, offen: undefined, naechstes: { gebet: 'ogle' } });
  });

  it('nie sechs Häkchen von selbst: Zu jeder Minute hat der gezeigte Tag noch eine Zeit vor sich', () => {
    for (let m = 0; m < 2 * 1440; m += 1) {
      const jetzt = new Date(Date.parse('2026-12-23T00:00:00+01:00') + m * 60_000);
      const b = tagesblatt(tage, '2026-12-23', jetzt, null)!;
      const uhr = new Date(jetzt.getTime() + 3_600_000).toISOString();
      expect(
        GEBETE.some((g) => `${b.tag.datum}T${b.tag[g]}` > uhr.slice(0, 16)),
        uhr,
      ).toBe(true);
    }
  });

  it('von Hand gewählt: gilt, bis die Uhr selbst umblättert; nächstes Gebet folgt immer der echten Uhr', () => {
    const mittag = blatt('2026-12-23T13:00:00+01:00');
    const wahl = { fuer: mittag.schluessel, morgen: true };
    expect(blatt('2026-12-23T13:00:00+01:00', wahl)).toMatchObject({
      tag: { datum: '2026-12-24' },
      davor: true,
      offen: undefined,
      naechstes: { gebet: 'ikindi', morgen: false },
    });
    const abend = blatt('2026-12-23T20:00:00+01:00', wahl);
    expect(abend.istMorgen).toBe(true);
    const zurueck = { fuer: abend.schluessel, morgen: false };
    expect(blatt('2026-12-23T20:00:00+01:00', zurueck)).toMatchObject({ tag: { datum: '2026-12-23' }, davor: false, offen: 'yatsi' });
    expect(blatt('2026-12-24T00:00:00+01:00', zurueck)).toMatchObject({ tag: { datum: '2026-12-24' }, istMorgen: false });
  });

  it('am letzten Tag des Fensters gibt es kein Morgen: Es bleibt bei heute, auch wenn jemand morgen gewählt hatte', () => {
    const abend = blatt('2026-12-26T20:00:00+01:00');
    expect(abend).toMatchObject({ tag: { datum: '2026-12-26' }, morgen: undefined, istMorgen: false, naechstes: null, offen: 'yatsi' });
    expect(blatt('2026-12-26T20:00:00+01:00', { fuer: abend.schluessel, morgen: true }).tag.datum).toBe('2026-12-26');
  });

  it.each([
    ['Beginn der Sommerzeit', '2027-03-27', '2027-03-27T20:29:00+01:00', '2027-03-27T20:30:00+01:00', '2027-03-28T00:30:00+01:00'],
    ['Ende der Sommerzeit', '2026-10-24', '2026-10-24T20:29:00+02:00', '2026-10-24T20:30:00+02:00', '2026-10-25T00:30:00+02:00'],
  ])('%s: umgeblättert wird zur Ortszeit, die Restzeit zählt echte Stunden', (_, von, vorher, abends, nachts) => {
    const t = folge(von, 3, { ...zeiten, imsak: '05:00', yatsi: '20:30' });
    expect(blatt(vorher, null, t).istMorgen).toBe(false);
    expect(blatt(abends, null, t).tag).toBe(t[1]);
    const nacht = blatt(nachts, null, t);
    expect(nacht.tag).toBe(t[1]);
    expect(nacht.naechstes!.restMs / 60_000).toBe(von.startsWith('2027') ? 3.5 * 60 : 5.5 * 60);
  });
});

describe('Freitag', () => {
  const freitag = tage[2]!;

  it('erkennt den Freitag am Kalendertag', () => {
    expect(tage.map((t) => istFreitag(t.datum))).toEqual([false, false, true, false]);
  });

  it('Angabe nur aus einer Zeile, die allein für den Freitag gepflegt ist', () => {
    const woche = { von: [1, 2, 3, 4, 5], zeiten: '09:00–22:00 Uhr' };
    const eigene = { von: [5], zeiten: '12:00–14:30 Uhr' };
    expect(freitagsangabe([])).toBeNull();
    expect(freitagsangabe([woche, { von: [6, 0], zeiten: '08:00–22:00 Uhr' }, { von: [5], zeiten: ' ' }])).toBeNull();
    expect(freitagsangabe([woche, eigene])).toBe(eigene);
  });

  it('Name von Donnerstagabend bis zum gepflegten Ende, ohne Angabe bis zum Nachmittagsgebet', () => {
    const gilt = (jetzt: string, ende?: string) => freitagGilt(blatt(jetzt).tag, new Date(jetzt), ende);
    expect(gilt('2026-12-24T17:00:00+01:00')).toBe(false);
    expect(gilt('2026-12-24T18:15:00+01:00')).toBe(true);
    expect(gilt('2026-12-25T14:13:59+01:00')).toBe(true);
    expect(gilt('2026-12-25T14:14:00+01:00')).toBe(false);
    expect(gilt('2026-12-25T14:29:00+01:00', '14:30')).toBe(true);
    expect(gilt('2026-12-25T14:30:00+01:00', '14:30')).toBe(false);
    // Ein Ende vor der Mittagszeit kann nicht stimmen: Dann gilt das Nachmittagsgebet
    expect(gilt('2026-12-25T13:00:00+01:00', '11:00')).toBe(true);
    expect(gilt('2026-12-25T19:00:00+01:00')).toBe(false);
  });

  it('ändert keine Uhrzeit', () => {
    expect(freitag).toEqual({ datum: '2026-12-25', quelle: 'igmg', ...zeiten });
  });
});
