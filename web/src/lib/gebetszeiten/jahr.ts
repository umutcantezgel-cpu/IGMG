import { minutenAus } from './bogen';
import { GEBETE, type Gebet, type Tageszeiten } from './typen';

/**
 * Ein Jahr Gebetszeiten als Kurven (ADR 0055): je Gebet die Minute des ersten Tages, danach nur die Unterschiede zum
 * Vortag. So passt ein ganzes Jahr in rund ein Kilobyte und Server wie Browser lesen dieselben Zahlen.
 */
export type Jahreskurven = {
  /** erster Tag „JJJJ-MM-TT“ */
  von: string;
  tage: number;
  schritte: Record<Gebet, number[]>;
};
/** Minuten seit Mitternacht je Gebet und Tag; Isha nach Mitternacht zählt über 24 Uhr hinaus */
export type Jahresminuten = Record<Gebet, number[]>;

export function jahreskurven(tage: readonly (Tageszeiten & { datum: string })[]): Jahreskurven {
  const schritte = Object.fromEntries(
    GEBETE.map((g) => {
      let vorher = 0;
      return [
        g,
        tage.map((t) => {
          const m = minutenAus(t[g]) + (g === 'yatsi' && minutenAus(t.yatsi) < minutenAus(t.aksam) ? 1440 : 0);
          const schritt = m - vorher;
          vorher = m;
          return schritt;
        }),
      ];
    }),
  ) as Record<Gebet, number[]>;
  return { von: tage[0]?.datum ?? '', tage: tage.length, schritte };
}

export function jahresminuten({ schritte }: Jahreskurven): Jahresminuten {
  return Object.fromEntries(
    GEBETE.map((g) => {
      let m = 0;
      return [g, schritte[g].map((s) => (m += s))];
    }),
  ) as Jahresminuten;
}

/** Kalendertag nach `n` Tagen (rein rechnerisch, ohne Zeitzone). */
export function tagNach(von: string, n: number): string {
  const [j = 1970, m = 1, t = 1] = von.split('-').map(Number);
  return new Date(Date.UTC(j, m - 1, t + n)).toISOString().slice(0, 10);
}

/** Fläche von einer Kurve bis Mitternacht: jeder dritte Tag genügt, an der Zeitumstellung bleibt die Kante scharf. */
export function jahresflaeche(minuten: readonly number[]): string {
  const punkte: [number, number][] = [];
  minuten.forEach((m, i) => {
    const vorher = minuten[i - 1];
    if (vorher !== undefined && Math.abs(m - vorher) > 30) punkte.push([i, vorher], [i, m]);
    else if (i % 3 === 0 || i === minuten.length - 1) punkte.push([i, m]);
  });
  const letzter = minuten.length;
  let y = 0;
  const linie = punkte
    .map(([x, m], i) => {
      const schritt = m - y;
      y = m;
      const vor = punkte[i - 1]?.[0] ?? 0;
      return i === 0 ? `M0 ${m}` : `l${x - vor} ${schritt}`;
    })
    .join('');
  return `${linie}H${letzter}V1440H0z`;
}

/** Tage mit der kürzesten und der längsten Zeit zwischen Aufgang und Maghrib. */
export function wendetage({ gunes, aksam }: Jahresminuten): { kurz: number; lang: number } {
  const dauer = aksam.map((a, i) => a - (gunes[i] ?? 0));
  return { kurz: dauer.indexOf(Math.min(...dauer)), lang: dauer.indexOf(Math.max(...dauer)) };
}
