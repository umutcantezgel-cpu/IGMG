/**
 * Städte auf der Scheibe der Kıblenümâ (ADR 0055). Jede steht an ihrer eigenen Richtung zur Kaaba – der Winkel kommt aus
 * `qiblaRichtung` (K-08), hier stehen nur Breite und Länge der Stadtmitte in Grad. Ausgewählt sind sie nach dem Platz im Kreis:
 * mindestens 8° Abstand zueinander und zu Wetzlar (128°); `weit` sind die, die auch am Telefon stehen (mindestens 15° Abstand).
 * Namen in den Texten unter `gebetszeitenQibla.staedte`.
 */
export const QIBLA_STAEDTE = [
  { id: 'nairobi', breite: -1.29, laenge: 36.82, weit: true },
  { id: 'kapstadt', breite: -33.92, laenge: 18.42 },
  { id: 'khartum', breite: 15.5, laenge: 32.56 },
  { id: 'newYork', breite: 40.71, laenge: -74.01, weit: true },
  { id: 'dakar', breite: 14.69, laenge: -17.45, weit: true },
  { id: 'casablanca', breite: 33.57, laenge: -7.59 },
  { id: 'madrid', breite: 40.42, laenge: -3.7 },
  { id: 'paris', breite: 48.86, laenge: 2.35 },
  { id: 'berlin', breite: 52.52, laenge: 13.4 },
  { id: 'istanbul', breite: 41.01, laenge: 28.98, weit: true },
  { id: 'ankara', breite: 39.93, laenge: 32.86 },
  { id: 'moskau', breite: 55.76, laenge: 37.62, weit: true },
  { id: 'bagdad', breite: 33.31, laenge: 44.37, weit: true },
  { id: 'teheran', breite: 35.69, laenge: 51.39, weit: true },
  { id: 'taschkent', breite: 41.3, laenge: 69.24, weit: true },
  { id: 'kabul', breite: 34.53, laenge: 69.17 },
  { id: 'delhi', breite: 28.61, laenge: 77.21, weit: true },
  { id: 'dhaka', breite: 23.81, laenge: 90.41 },
  { id: 'jakarta', breite: -6.21, laenge: 106.85, weit: true },
  { id: 'sanaa', breite: 15.37, laenge: 44.19, weit: true },
  { id: 'mogadischu', breite: 2.05, laenge: 45.32 },
] as const satisfies readonly { id: string; breite: number; laenge: number; weit?: true }[];
