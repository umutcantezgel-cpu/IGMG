import type { RasterTag } from '@/lib/kalender/raster';

/** Kanten eines Tags an der Stufe zwischen zwei Hidschri-Monaten */
export type Stufe = { oben: boolean; links: boolean };

/**
 * Wo im Monatsblatt ein neuer Hidschri-Monat beginnt, läuft eine Stufe durch das Raster: über den ersten Tag und alle nach ihm
 * in seiner Woche, dann links an ihm hinab und über die Tage vor ihm in der nächsten Woche. Ergebnis je Datum; ohne Wechsel im
 * Monat (oder am Ersten) ist es leer.
 */
export function hijriStufe(wochen: RasterTag[][]): Map<string, Stufe> {
  const kanten = new Map<string, Stufe>();
  wochen.forEach((woche, w) => {
    const beginn = woche.findIndex((t) => t.imMonat && t.tag > 1 && t.hijri.tag === 1);
    if (beginn < 0) return;
    for (const t of woche.slice(beginn)) if (t.imMonat) kanten.set(t.datum, { oben: true, links: t === woche[beginn] && beginn > 0 });
    for (const t of wochen[w + 1]?.slice(0, beginn) ?? []) if (t.imMonat) kanten.set(t.datum, { oben: true, links: false });
  });
  return kanten;
}
