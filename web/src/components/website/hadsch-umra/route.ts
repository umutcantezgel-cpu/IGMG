/** Ausschnitt der Seekarte in Grad und ihre Maße (`scripts/ornament/seekarte.mjs`, Mercator, 1000 Einheiten je Bogenmaß) */
const [WEST, NORD] = [-26, 63];
export const KARTE = { breite: 1571, hoehe: 1357 };

const G = Math.PI / 180;
const merc = (breite: number) => Math.log(Math.tan(Math.PI / 4 + (breite * G) / 2));

/** Orte der Reise: geographische Breite und Länge (Stadtmitte) */
export const ORTE = {
  wetzlar: [50.55, 8.5],
  frankfurt: [50.05, 8.57],
  medina: [24.47, 39.61],
  dschidda: [21.54, 39.17],
  mekka: [21.42, 39.83],
} as const;
export type Ort = keyof typeof ORTE;

/** Lage auf der Karte */
export function lage(ort: Ort): { x: number; y: number } {
  const [breite, laenge] = ORTE[ort];
  return { x: (laenge - WEST) * G * 1000, y: (merc(NORD) - merc(breite)) * 1000 };
}

/** Luftlinie in Kilometern (Haversine, mittlerer Erdradius); ab 100 km auf Zehner gerundet */
export function luftlinie(von: Ort, nach: Ort): number {
  const [[b1, l1], [b2, l2]] = [ORTE[von], ORTE[nach]];
  const h = Math.sin(((b2 - b1) * G) / 2) ** 2 + Math.cos(b1 * G) * Math.cos(b2 * G) * Math.sin(((l2 - l1) * G) / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(h));
  return km < 100 ? Math.round(km) : Math.round(km / 10) * 10;
}
