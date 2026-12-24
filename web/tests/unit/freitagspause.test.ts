import { describe, expect, it } from 'vitest';
import { beginnAus, freitageAus, gueltigePause, lageVon, VORGABE, vorschlag, zeitraeume } from '@/lib/gebetszeiten/freitagspause';

/** Ein Jahr ab 1.12.2026: im Winter 12:25, ab der Sommerzeit (28.3.2027) 13:30 */
const mittag = Array.from({ length: 365 }, (_, i) => (i >= 117 && i < 334 ? 13 * 60 + 30 : 12 * 60 + 25));
const alle = freitageAus('2026-12-01', mittag, null);

describe('Freitag in der Mittagspause (Welle 24)', () => {
  it('findet jeden Freitag des Jahres, den ersten am 4.12.2026', () => {
    expect(alle).toHaveLength(52);
    expect(alle[0]).toEqual({ tag: 3, minute: 745 });
    expect(alle.every((f, i) => i === 0 || f.tag - alle[i - 1]!.tag === 7)).toBe(true);
  });

  it('zählt den Weg auf beiden Seiten mit; die Ränder gehören zur Pause', () => {
    const p = { von: 720, bis: 780, weg: 10 };
    expect([729, 730, 770, 771].map((m) => lageVon(m, p))).toEqual(['vorher', 'passt', 'passt', 'danach']);
  });

  it('fasst gleiche Nachbarn zu Zeiträumen zusammen, nichts geht verloren', () => {
    const r = zeitraeume(alle, VORGABE);
    expect(r.map((x) => x.lage)).toEqual(['passt', 'danach', 'passt']);
    expect(r.reduce((n, x) => n + x.anzahl, 0)).toBe(52);
    expect(r[1]).toMatchObject({ frueh: 810, spaet: 810 });
    expect(zeitraeume(alle, { von: 720, bis: 840, weg: 0 })).toHaveLength(1);
  });

  it('schlägt die kleinste Verschiebung vor, bei der es passt, und schweigt, wenn die Pause zu kurz ist', () => {
    const raum = { lage: 'danach', von: 0, bis: 7, frueh: 797, spaet: 818, anzahl: 2 } as const;
    const v = vorschlag(raum, VORGABE)!;
    expect(v).toEqual({ von: 760, bis: 820 });
    expect([797, 818].map((m) => lageVon(m, { ...v, weg: 0 }))).toEqual(['passt', 'passt']);
    expect(vorschlag(raum, { von: 720, bis: 780, weg: 25 })).toBeNull();
    expect(vorschlag({ ...raum, lage: 'vorher', frueh: 735, spaet: 740 }, { von: 780, bis: 840, weg: 5 })).toEqual({ von: 730, bis: 790 });
  });

  it('nimmt eine gepflegte Freitagszeit nur, wenn sie mit einer Uhrzeit beginnt', () => {
    expect([beginnAus('13:30 – 14:15'), beginnAus('13.30'), beginnAus('nach Ansage'), beginnAus('[13:30]'), beginnAus(null)]).toEqual([
      810,
      810,
      null,
      null,
      null,
    ]);
    expect(freitageAus('2026-12-01', mittag, 810).every((f) => f.minute === 810)).toBe(true);
  });

  it('gemerkte Werte: nur ganze Schritte in den Grenzen, sonst die Vorgabe', () => {
    expect(gueltigePause({ von: 735, bis: 780, weg: 5 }, 690, 900)).toEqual({ von: 735, bis: 780, weg: 5 });
    for (const roh of [null, 'x', {}, { von: 735, bis: 740, weg: 0 }, { von: 0, bis: 780, weg: 0 }, { von: 731, bis: 780, weg: 0 }])
      expect(gueltigePause(roh, 690, 900)).toBe(VORGABE);
  });
});
