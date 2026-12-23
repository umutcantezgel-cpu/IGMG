import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { GEBETE, type Gebet, type Tageszeiten } from '@/lib/gebetszeiten/typen';

/** Zeitraum eines Tages in Minuten seit Mitternacht (Ortszeit) */
export type Zeitraum = { von: number; bis: number };

const TAG = 1440;
/** Kürzer wird die Achse nicht, damit eine Woche mit einem einzigen Termin noch wie ein Tag aussieht */
const MINDESTENS = 8 * 60;

/** Achse der Woche: volle Stunden vom frühesten Beginn bis zum spätesten Ende; kurze Wochen wachsen nach oben, dann nach unten. */
export function wochenachse(termine: readonly Zeitraum[]): Zeitraum {
  if (!termine.length) return { von: 13 * 60, bis: 21 * 60 };
  const bis = Math.min(TAG, Math.ceil(Math.max(...termine.map((t) => t.bis)) / 60) * 60);
  const von = Math.floor(Math.min(...termine.map((t) => t.von)) / 60) * 60;
  if (bis - von >= MINDESTENS) return { von, bis };
  const frueher = Math.max(0, Math.min(von, bis - MINDESTENS));
  return { von: frueher, bis: Math.min(TAG, Math.max(bis, frueher + MINDESTENS)) };
}

/**
 * Spuren eines Tages (nach Beginn sortiert): Termine, die sich überschneiden, stehen nebeneinander. `spuren` gilt für alle
 * einer Gruppe; wer jenseits von `hoechstens` läge, bekommt `spur: null`.
 */
export function spurenVon(termine: readonly Zeitraum[], hoechstens = 2): { spur: number | null; spuren: number }[] {
  const ergebnis: { spur: number | null; spuren: number }[] = [];
  let gruppe: number[] = [];
  let enden: number[] = [];
  const schliesse = () => {
    for (const i of gruppe) ergebnis[i]!.spuren = Math.max(1, enden.length);
    gruppe = [];
    enden = [];
  };
  termine.forEach((t, i) => {
    if (enden.length && enden.every((e) => e <= t.von)) schliesse();
    let spur = enden.findIndex((e) => e <= t.von);
    if (spur < 0) spur = enden.length;
    gruppe.push(i);
    if (spur < hoechstens) enden[spur] = t.bis;
    ergebnis[i] = { spur: spur < hoechstens ? spur : null, spuren: 1 };
  });
  schliesse();
  return ergebnis;
}

/** Gebetszeiten eines Tages als Abschnitte auf der Achse: vor İmsak Nacht, danach je Gebet bis zum nächsten. */
export function lichtabschnitte(zeiten: Tageszeiten, { von, bis }: Zeitraum = { von: 0, bis: TAG }): (Zeitraum & { licht: Gebet })[] {
  const beginn = minutenAus(zeiten.imsak);
  const marken = GEBETE.map((licht) => {
    const m = minutenAus(zeiten[licht]);
    return { licht, m: m < beginn ? m + TAG : m };
  });
  return [{ licht: 'yatsi' as Gebet, m: 0 }, ...marken]
    .map(({ licht, m }, i, alle) => ({ licht, von: Math.max(von, m), bis: Math.min(bis, alle[i + 1]?.m ?? TAG) }))
    .filter((a) => a.bis > a.von);
}
