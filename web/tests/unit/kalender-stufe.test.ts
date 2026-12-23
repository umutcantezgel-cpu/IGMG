import { describe, expect, it } from 'vitest';
import { hijriStufe } from '@/components/website/kalender/stufe';
import { monatsRaster } from '@/lib/kalender/raster';

/** Stufe im Monatsblatt: Sie trennt genau die Tage zweier Hidschri-Monate. */
describe('Stufe zwischen zwei Hidschri-Monaten', () => {
  it('beginnt am ersten Tag des neuen Hidschri-Monats und läuft in der nächsten Woche weiter', () => {
    const { wochen } = monatsRaster('2026-12');
    const stufe = hijriStufe(wochen);
    const tage = wochen.flat().filter((t) => t.imMonat);
    const beginn = tage.find((t) => t.tag > 1 && t.hijri.tag === 1)!;
    expect(stufe.get(beginn.datum)).toEqual({ oben: true, links: beginn.wochentag > 0 });
    // Eine Woche breit: vom ersten Tag an sieben Tage, dann ist die Grenze zu Ende
    expect([...stufe.keys()]).toEqual(tage.filter((t) => t.tag >= beginn.tag && t.tag < beginn.tag + 7).map((t) => t.datum));
  });

  it('jeder Tag mit Oberkante steht unter einem Tag des vorigen Hidschri-Monats', () => {
    for (const monat of ['2027-01', '2027-02', '2027-03', '2027-06', '2027-11']) {
      const { wochen } = monatsRaster(monat);
      const stufe = hijriStufe(wochen);
      wochen.forEach((woche, w) =>
        woche.forEach((t, i) => {
          const darueber = wochen[w - 1]?.[i];
          if (t.imMonat && darueber?.imMonat) expect(stufe.get(t.datum)?.oben ?? false).toBe(darueber.hijri.monat !== t.hijri.monat);
        }),
      );
    }
  });
});
