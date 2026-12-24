/**
 * Mondphase nach Meeus, „Astronomical Algorithms“, Kapitel 48 (Näherung, Fehler deutlich unter einem Prozent der Scheibe).
 * Nur Bild und Prozentangabe: Wann ein Monat beginnt, sagt der Kalender bzw. die IGMG, nicht diese Rechnung.
 */
const GRAD = Math.PI / 180;

/** Stand im Mondumlauf: 0 Neumond, 0,25 erstes Viertel, 0,5 Vollmond, 0,75 letztes Viertel. Zeitpunkt als Unix-Millisekunden. */
export function mondphase(zeit: number): number {
  const t = (zeit / 86_400_000 + 2_440_587.5 - 2_451_545) / 36_525;
  const d = 297.8501921 + 445_267.1114034 * t;
  const m = 357.5291092 + 35_999.0502909 * t;
  const n = 134.9633964 + 477_198.8675055 * t;
  const s = (w: number) => Math.sin(w * GRAD);
  const bogen = d + 6.289 * s(n) - 2.1 * s(m) + 1.274 * s(2 * d - n) + 0.658 * s(2 * d) + 0.214 * s(2 * n) + 0.11 * s(d);
  return (((bogen % 360) + 360) % 360) / 360;
}

/** Beleuchteter Teil der Scheibe, 0 bis 1 */
export const beleuchtet = (phase: number) => (1 - Math.cos(2 * Math.PI * phase)) / 2;

/** Name des Monds in dieser Phase, als Schlüssel der Nachrichten `kalender.mond` */
export function mondstand(phase: number): 'voll' | 'neu' | 'zunehmend' | 'abnehmend' {
  const licht = Math.round(beleuchtet(phase) * 100);
  return licht > 98 ? 'voll' : licht < 2 ? 'neu' : phase < 0.5 ? 'zunehmend' : 'abnehmend';
}

/** Phase am Abend (18 Uhr MEZ) eines Kalendertags „JJJJ-MM-TT“ */
export const mondAmAbend = (datum: string) => mondphase(Date.parse(`${datum}T17:00:00Z`));

/** Umriss des beleuchteten Teils um (x, y) mit Radius r, gesehen von der Nordhalbkugel: zunehmend rechts, abnehmend links */
export function mondUmriss(phase: number, x: number, y: number, r: number): string {
  const z = (n: number) => Math.round(n * 100) / 100;
  const zunehmend = phase < 0.5;
  const rx = z(r * Math.abs(Math.cos(2 * Math.PI * phase)));
  const rund = phase > 0.25 && phase < 0.75;
  return `M${z(x)} ${z(y - r)}A${r} ${r} 0 0 ${zunehmend ? 1 : 0} ${z(x)} ${z(y + r)}A${rx} ${r} 0 0 ${zunehmend === rund ? 1 : 0} ${z(x)} ${z(y - r)}Z`;
}
