import { describe, expect, it } from 'vitest';
import { ABSTAND, GRUPPEN, istVoll, ruhigeZeiten, vorschlaege, type Belegt } from '@/lib/besuch/ruhigeZeiten';
import { berechneTag } from '@/lib/gebetszeiten/berechnung';
import { hijriDatum } from '@/lib/gebetszeiten/hijri';
import { GEBETE, STANDARD_EINSTELLUNGEN } from '@/lib/gebetszeiten/typen';
import { tagPlus } from '@/lib/kalender/raster';

const JAHR = Array.from({ length: 365 }, (_, i) => {
  const datum = tagPlus('2027-01-01', i);
  return { ...berechneTag(datum, STANDARD_EINSTELLUNGEN), datum };
});
const OFFEN = [
  { tage: [1, 2, 3, 4, 5], start: '09:00', ende: '18:00' },
  { tage: [0, 6], start: '10:00', ende: '16:00' },
];
const BELEGT: Belegt[] = [
  { datum: '2027-02-16', von: '10:30', bis: '12:00' },
  { datum: '2027-02-17', von: '00:00', bis: '24:00' },
];
const min = (z: string) => Number(z.slice(0, 2)) * 60 + Number(z.slice(3, 5));
const wochentag = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();

describe('Ruhige Zeiten für eine Führung', () => {
  const ruhig = ruhigeZeiten({ tage: JAHR, oeffnung: OFFEN, belegt: BELEGT });
  const alle = ruhig.flatMap(({ datum, zeiten }) => zeiten.map((z) => ({ datum, von: min(z), bis: min(z) + 60 })));

  it('findet über das Jahr genug, aber nie an vollen Tagen', () => {
    expect(ruhig.length).toBeGreaterThan(300);
    expect(ruhig.filter((t) => istVoll(t.datum))).toEqual([]);
    const ramadan = ruhig.map((t) => hijriDatum(t.datum)).filter((h) => h.monat === 9);
    expect(Math.max(...ramadan.map((h) => h.tag))).toBe(20);
  });

  it('hält zu jeder Gebetszeit Abstand', () => {
    for (const { datum, von, bis } of alle) {
      const tag = JAHR.find((t) => t.datum === datum)!;
      for (const g of GEBETE) expect(bis <= min(tag[g]) - ABSTAND || von >= min(tag[g]) + ABSTAND, `${datum} ${von} ${g}`).toBe(true);
    }
  });

  it('bleibt in den Öffnungszeiten, außerhalb der Termine und am Freitag außerhalb von 11 bis 15 Uhr', () => {
    for (const { datum, von, bis } of alle) {
      expect(OFFEN.some((o) => o.tage.includes(wochentag(datum)) && min(o.start) <= von && bis <= min(o.ende))).toBe(true);
      expect(BELEGT.some((b) => b.datum === datum && von < min(b.bis) && min(b.von) < bis)).toBe(false);
      if (wochentag(datum) === 5) expect(bis <= 660 || von >= 900).toBe(true);
    }
  });

  it('ohne gepflegte Öffnungszeiten gibt es keinen Vorschlag', () => {
    expect(ruhigeZeiten({ tage: JAHR, oeffnung: [], belegt: [] })).toEqual([]);
    expect(ruhigeZeiten({ tage: JAHR, oeffnung: [{ tage: [1], start: '', ende: '' }], belegt: [] })).toEqual([]);
    expect(vorschlaege([], '2027-01-01', 'familie')).toEqual([]);
  });

  it('schlägt drei verschiedene Tage in vier Wochen vor, für Klassen vormittags unter der Woche', () => {
    for (const heute of JAHR.filter((_, i) => i < 330 && i % 7 === 0).map((t) => t.datum))
      for (const gruppe of GRUPPEN) {
        const drei = vorschlaege(ruhig, heute, gruppe);
        expect(new Set(drei.map((v) => v.datum)).size, `${heute} ${gruppe}`).toBe(3);
        for (const v of drei) {
          expect(v.datum >= tagPlus(heute, 4) && v.datum <= tagPlus(heute, 28)).toBe(true);
          expect(ruhig.find((t) => t.datum === v.datum)!.zeiten).toContain(v.zeit);
        }
      }
    const klasse = vorschlaege(ruhig, '2027-01-04', 'schulklasse');
    expect(klasse.every((v) => ![0, 6].includes(wochentag(v.datum)) && v.zeit <= '11:00')).toBe(true);
    expect(vorschlaege(ruhig, '2027-01-04', 'familie').every((v) => [0, 6].includes(wochentag(v.datum)))).toBe(true);
  });
});
