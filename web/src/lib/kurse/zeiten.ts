/** Uhrzeitspanne im freien Text der Kurszeiten („Samstag & Sonntag - 13:00–15:00 Uhr“); „Uhr“ steht als eigene Gruppe. */
const ZEITSPANNE = /(\d{1,2}:\d{2}\s?(?:[–-]|bis)\s?\d{1,2}:\d{2})(\s?Uhr)?/g;

export type Zeitteil = { text: string; uhr?: string; gross: boolean };

/** Zerlegt Kurszeiten in Tage und Zeitspannen (`gross`). Kommas und Trennstriche zwischen beiden ersetzt der Zeilenwechsel, leere Teile entfallen. */
export function zerlegeKurszeiten(text: string): Zeitteil[] {
  const teile: Zeitteil[] = [];
  const tage = (roh: string) => {
    const rein = roh.replace(/^[\s,–-]+|[\s,–-]+$/g, '');
    if (rein) teile.push({ text: rein, gross: false });
  };
  let ende = 0;
  for (const m of text.matchAll(ZEITSPANNE)) {
    tage(text.slice(ende, m.index));
    teile.push({ text: m[1] ?? '', uhr: m[2]?.trim(), gross: true });
    ende = m.index + m[0].length;
  }
  tage(text.slice(ende));
  return teile;
}
