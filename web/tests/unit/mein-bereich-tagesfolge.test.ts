import { describe, expect, it } from 'vitest';
import {
  type Anstehend,
  ausschnitt,
  handlungenJetzt,
  istNah,
  tagesfolge,
  vergangen,
  zeilenstand,
} from '@/components/mein-bereich/tagesfolge';

/** „Was ansteht“ (Welle 19, E8): Der Server liefert Zeiten und Erlaubtes, die Uhr wählt aus. Mittwoch, 23.12.2026, Winterzeit. */
const um = (zeit: string, tag = '2026-12-23') => Date.parse(`${tag}T${zeit}:00+01:00`);
const zeile = (mehr: Partial<Anstehend> = {}): Anstehend => ({
  schluessel: 'heute',
  datum: '2026-12-23',
  wann: '23.12.',
  wochentag: 'Mittwoch',
  titel: 'Gruppe',
  einzelheit: '16:00–17:30',
  href: '/x',
  zeitraum: { von: um('16:00'), bis: um('17:30') },
  ...mehr,
});
const spaeter = zeile({
  schluessel: 'samstag',
  datum: '2026-12-26',
  zeitraum: { von: um('10:00', '2026-12-26'), bis: um('12:00', '2026-12-26') },
});
const abmelden = { art: 'abmelden', href: '/fehlt', text: 'fehlt heute' } as const;
const anwesenheit = { art: 'anwesenheit', href: '/da', text: 'Anwesenheit öffnen' } as const;
const arten = (z: Anstehend, jetzt: number) => handlungenJetzt(tagesfolge([z], jetzt)[0]!, jetzt).map((h) => h.art);

describe('Was ansteht: Tagesfolge', () => {
  it('beginnt um, läuft, vorbei – und am nächsten Tag ist die Zeile weg', () => {
    expect(zeilenstand(zeile(), um('15:30'))).toBe('heute');
    expect(zeilenstand(zeile(), um('16:00'))).toBe('laeuft');
    expect(zeilenstand(zeile(), um('17:30'))).toBe('vorbei');
    expect(zeilenstand(zeile(), um('00:05', '2026-12-24'))).toBeNull();
    expect(zeilenstand(spaeter, um('17:30'))).toBe('spaeter');
    expect(zeilenstand(spaeter, um('00:00', '2026-12-26'))).toBe('heute');
  });

  it('ohne Ende nie „läuft“, ohne Uhrzeit zählt nur der Tag', () => {
    const offen = zeile({ zeitraum: { von: um('16:00'), bis: null } });
    expect(zeilenstand(offen, um('16:30'))).toBe('begonnen');
    expect(vergangen({ zeile: offen, stand: 'begonnen' }, um('16:30'))).toBeNull();
    const tag = zeile({ zeitraum: null });
    expect(['2026-12-22', '2026-12-23', '2026-12-24'].map((t) => zeilenstand(tag, um('12:00', t)))).toEqual(['spaeter', 'heute', null]);
  });

  it('nach dem Ende rückt die nächste Zeile nach oben, das Vorbeie steht dahinter', () => {
    const reihe = (jetzt: number) => tagesfolge([zeile(), spaeter], jetzt).map((z) => z.zeile.schluessel);
    expect(reihe(um('17:29'))).toEqual(['heute', 'samstag']);
    expect(reihe(um('17:30'))).toEqual(['samstag', 'heute']);
    // Heutiges steht vor dem eigenen Termin an einem anderen Tag
    expect(tagesfolge([spaeter, zeile()], um('12:00'))[0]?.zeile.schluessel).toBe('heute');
    expect(tagesfolge([zeile()], um('18:00'))[0]?.stand).toBe('vorbei');
  });

  it('unter der obersten Zeile geht es nach Datum weiter, auch wenn der Server das Eigene zuerst liefert', () => {
    const gemeinde = (tag: string) =>
      zeile({ schluessel: tag, datum: tag, beginn: '18:30', zeitraum: { von: um('18:30', tag), bis: um('20:00', tag) } });
    const liste = [zeile(), spaeter, gemeinde('2026-12-25'), gemeinde('2026-12-24')];
    const reihe = (jetzt: number) => tagesfolge(liste, jetzt).map((z) => z.zeile.schluessel);
    expect(reihe(um('12:00'))).toEqual(['heute', '2026-12-24', '2026-12-25', 'samstag']);
    // Nach dem Ende steht der eigene nächste Termin oben, das Vorbeie und die Gemeinde darunter nach Datum
    expect(reihe(um('18:00'))).toEqual(['samstag', 'heute', '2026-12-24', '2026-12-25']);
    expect(tagesfolge([], um('12:00'))).toEqual([]);
  });

  it('Langer Tag mit wenig Platz: Nach mehreren beendeten Stunden bleibt die laufende oder nächste dabei', () => {
    const tag = ['09:00', '11:00', '13:00', '15:00', '17:00'].map((beginn) =>
      zeile({ schluessel: beginn, beginn, zeitraum: { von: um(beginn), bis: um(beginn) + 90 * 60_000 } }),
    );
    const reihe = (jetzt: number) => ausschnitt(tag, jetzt, 3).map((z) => z.schluessel);
    expect(reihe(um('08:00'))).toEqual(['09:00', '11:00', '13:00']);
    expect(reihe(um('13:30'))).toEqual(['09:00', '11:00', '13:00']);
    expect(reihe(um('15:30'))).toEqual(['11:00', '13:00', '15:00']);
    expect(reihe(um('16:45'))).toEqual(['13:00', '15:00', '17:00']);
    expect(reihe(um('20:00'))).toHaveLength(3);
    expect(ausschnitt([zeile({ zeitraum: null })], um('20:00'), 3)).toHaveLength(1);
  });

  it('Handlungen im richtigen Moment: abmelden bis zum Beginn, Anwesenheit ab einer Stunde vorher', () => {
    const eltern = zeile({ handlungen: [abmelden] });
    expect(['08:00', '15:59', '16:00', '18:00'].map((z) => arten(eltern, um(z)).length)).toEqual([1, 1, 0, 0]);
    expect(arten(eltern, um('23:00', '2026-12-22'))).toEqual([]);
    const lehrkraft = zeile({ handlungen: [anwesenheit] });
    expect(['14:59', '15:00', '16:45', '18:00'].map((z) => arten(lehrkraft, um(z)).length)).toEqual([0, 1, 1, 1]);
    const fertig = zeile({ handlungen: [anwesenheit], eingetragen: 'Anwesenheit: 8 eingetragen' });
    expect(['16:45', '18:00'].map((z) => arten(fertig, um(z)).length)).toEqual([1, 0]);
    // Ohne Recht liefert der Server nichts, dann steht auch nichts da
    expect(arten(zeile(), um('15:30'))).toEqual([]);
  });

  it('Ort ab einer Stunde vorher; die Linie füllt sich in ganzen Minuten', () => {
    const nah = (jetzt: number) => istNah(tagesfolge([zeile()], jetzt)[0]!, jetzt);
    expect([nah(um('14:59')), nah(um('15:00')), nah(um('16:45')), nah(um('17:30'))]).toEqual([false, true, true, false]);
    const laeuft = { zeile: zeile(), stand: 'laeuft' } as const;
    expect(vergangen(laeuft, um('16:45'))).toBe(0.5);
    expect(vergangen(laeuft, um('16:45') + 59_000)).toBe(0.5);
    expect(vergangen({ zeile: zeile(), stand: 'heute' }, um('15:30'))).toBeNull();
  });
});
