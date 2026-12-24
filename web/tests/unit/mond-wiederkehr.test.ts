import { describe, expect, it } from 'vitest';
import { hijriDatum } from '@/lib/gebetszeiten/hijri';
import { mondstand } from '@/lib/kalender/mond';
import { tagPlus } from '@/lib/kalender/raster';
import { jahreSeit, meinTag, meinTagIcal, naechsteWiederkehr, wiederkehren, wiederkehrIcal } from '@/lib/kalender/wiederkehr';

describe('Ein eigener Tag im Mondjahr', () => {
  it('findet für jeden Tag die erste Wiederkehr, nicht erst die zweite', () => {
    // Zwei Mondjahre Tag für Tag, verglichen mit dem Weg ohne Sprünge
    for (let datum = '2024-07-07', i = 0; i < 709; i += 1, datum = tagPlus(datum, 1)) {
      const ziel = hijriDatum(datum);
      const gefunden = naechsteWiederkehr(datum, '2026-12-24');
      expect(hijriDatum(gefunden)).toMatchObject({ tag: ziel.tag, monat: ziel.monat });
      if (ziel.tag < 30) expect(Date.parse(gefunden) - Date.parse('2026-12-24')).toBeLessThan(356 * 86_400_000);
    }
    expect(naechsteWiederkehr('2026-12-24', '2026-12-24')).toBe('2026-12-24');
  });

  it('kehrt etwa elf Tage früher wieder, zehnmal verschieden', () => {
    const tage = wiederkehren('1990-05-12', '2026-12-24', 10);
    expect(new Set(tage).size).toBe(10);
    tage.slice(1).forEach((d, i) => {
      const abstand = (Date.parse(d) - Date.parse(tage[i])) / 86_400_000;
      expect(abstand).toBeGreaterThanOrEqual(353);
      expect(abstand).toBeLessThanOrEqual(356);
    });
  });

  it('zählt volle Jahre nach Sonne und Mond', () => {
    expect(jahreSeit('1990-05-12', '2026-12-24')).toEqual({ sonne: 36, mond: 37 });
    expect(jahreSeit('2026-12-23', '2026-12-24')).toEqual({ sonne: 0, mond: 0 });
  });

  it('schreibt eine gültige Kalenderdatei mit ganzen Tagen und kurzen Zeilen', () => {
    const datei = wiederkehrIcal(
      '17. Schawwal',
      'Samstag, 12. Mai 1990. Berechnet, kann um einen Tag abweichen; ğüşiöç',
      ['2027-03-24'],
      '2026-12-24',
    );
    expect(datei).toContain('DTSTART;VALUE=DATE:20270324\r\nDTEND;VALUE=DATE:20270325\r\n');
    expect(datei.replaceAll('\r\n ', '')).toContain(
      'DESCRIPTION:Samstag\\, 12. Mai 1990. Berechnet\\, kann um einen Tag abweichen\\; ğüşiöç',
    );
    for (const zeile of datei.split('\r\n')) expect(new TextEncoder().encode(zeile).length).toBeLessThanOrEqual(75);
    expect(datei.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('antwortet auf ein Datum in der Vergangenheit, gestern und in der Zukunft', () => {
    const a = meinTag('1990-05-12', '2026-12-24', 'de-DE');
    expect(a).toMatchObject({ datum: 'Samstag, 12. Mai 1990', seit: { sonne: 36, mond: 37 } });
    expect(a.hijri).toContain('1410');
    expect(meinTagIcal(a, '2026-12-24', 'Berechnet.').match(/BEGIN:VEVENT/g)).toHaveLength(10);
    expect(meinTagIcal(a, '2026-12-24', 'Berechnet.')).not.toContain('1410');
    expect(meinTag('2026-12-23', '2026-12-24', 'de-DE').seit).toBeNull();
    const spaeter = meinTag('2030-01-01', '2026-12-24', 'de-DE');
    expect(spaeter.wieder.tag > '2030-12-01').toBe(true);
    expect(spaeter.seit).toBeNull();
  });

  it('nennt den Mond beim Namen', () => {
    expect([0, 0.2, 0.5, 0.8].map(mondstand)).toEqual(['neu', 'zunehmend', 'voll', 'abnehmend']);
  });
});
