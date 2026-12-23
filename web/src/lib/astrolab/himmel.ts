/**
 * Sonne und Sternzeit für das Astrolabium (ADR 0055, Welle 6). Kleine Näherungsformeln des Astronomical Almanac
 * (Sonne auf etwa 0,01° genau) – für das Zeigen, nie für Gebetszeiten: Die kommen weiter nur aus den Abfragen (K-08).
 * Reine Funktionen ohne Abhängigkeiten, weil die Browser-Insel sie mitlädt. Winkel in Grad.
 */
const RAD = Math.PI / 180;
const sin = (g: number) => Math.sin(g * RAD);
const cos = (g: number) => Math.cos(g * RAD);
const asin = (x: number) => Math.asin(Math.min(1, Math.max(-1, x))) / RAD;
export const mod360 = (g: number) => ((g % 360) + 360) % 360;

/** Tage seit J2000 (1.1.2000, 12:00 UTC) */
const tageSeit2000 = (ms: number) => ms / 86_400_000 - 10_957.5;

/** Schiefe der Ekliptik; ändert sich in hundert Jahren um 0,01° */
export const SCHIEFE = 23.44;

export type Sonne = { rektaszension: number; deklination: number; laenge: number };

export function sonne(ms: number): Sonne {
  const n = tageSeit2000(ms);
  const g = 357.528 + 0.9856003 * n;
  const laenge = mod360(280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g));
  return {
    laenge,
    rektaszension: mod360(Math.atan2(cos(SCHIEFE) * sin(laenge), cos(laenge)) / RAD),
    deklination: asin(sin(SCHIEFE) * sin(laenge)),
  };
}

/** Ortssternzeit in Grad (0 … 360) */
export const sternzeit = (ms: number, laenge: number) => mod360(280.46061837 + 360.98564736629 * tageSeit2000(ms) + laenge);

/** Höhe über dem Horizont und Himmelsrichtung (0 = Nord, 90 = Ost) zu Stundenwinkel und Deklination */
export function stand(stundenwinkel: number, deklination: number, breite: number): { hoehe: number; richtung: number } {
  const hoehe = asin(sin(breite) * sin(deklination) + cos(breite) * cos(deklination) * cos(stundenwinkel));
  const richtung = mod360(
    180 + Math.atan2(sin(stundenwinkel), cos(stundenwinkel) * sin(breite) - (sin(deklination) / cos(deklination)) * cos(breite)) / RAD,
  );
  return { hoehe, richtung };
}

/** Stundenwinkel (0 … 180), bei dem die Sonne die Höhe `hoehe` hat; `null`, wenn sie sie an dem Tag nie erreicht */
export function stundenwinkelBei(hoehe: number, deklination: number, breite: number): number | null {
  const c = (sin(hoehe) - sin(breite) * sin(deklination)) / (cos(breite) * cos(deklination));
  return Math.abs(c) > 1 ? null : Math.acos(c) / RAD;
}

/** Höhe der Sonne, wenn ein Schatten um `laengen` Stablängen länger ist als am Mittag (İkindi/ʿAsr: eine Länge) */
export const hoeheBeiSchatten = (deklination: number, breite: number, laengen = 1) =>
  Math.atan(1 / (Math.tan(Math.abs(breite - deklination) * RAD) + laengen)) / RAD;

/** Verschiebung einer Zeitzone gegen UTC in Minuten am Mittag des Kalendertags „JJJJ-MM-TT“ */
export function zonenMinuten(datum: string, zone = 'Europe/Berlin'): number {
  const mittag = Date.parse(`${datum}T12:00:00Z`);
  const teile = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(mittag)
    .split(':')
    .map(Number);
  return teile[0] * 60 + teile[1] - 720;
}

/** Zeitpunkt der Uhrzeit `minuten` (ab Mitternacht) am Kalendertag, mit der Verschiebung aus `zonenMinuten` */
export const zeitpunkt = (datum: string, minuten: number, verschiebung: number) =>
  Date.parse(`${datum}T00:00:00Z`) + (minuten - verschiebung) * 60_000;

/** Stundenwinkel der Sonne (−180 … 180, Westen positiv) */
export function stundenwinkelDerSonne(ms: number, laenge: number): number {
  const h = mod360(sternzeit(ms, laenge) - sonne(ms).rektaszension);
  return h > 180 ? h - 360 : h;
}

/** Uhrzeit in Minuten, zu der die Sonne an diesem Tag den Stundenwinkel `h` hat (0 = höchster Stand) */
export function uhrzeitBei(h: number, datum: string, laenge: number, verschiebung: number): number {
  let m = 720 + h * 4;
  for (let i = 0; i < 3; i++) m += (h - stundenwinkelDerSonne(zeitpunkt(datum, m, verschiebung), laenge)) * 4;
  return m;
}

/** Uhrzeit (Minuten), zu der die Sonne über dem Horizont in der Richtung `richtung` steht; `null`, wenn sie dort nie steht */
export function uhrzeitInRichtung(richtung: number, datum: string, breite: number, laenge: number, verschiebung: number): number | null {
  let davor: { m: number; d: number } | null = null;
  for (let m = 120; m <= 1320; m += 2) {
    const ms = zeitpunkt(datum, m, verschiebung);
    const s = stand(stundenwinkelDerSonne(ms, laenge), sonne(ms).deklination, breite);
    const d = s.richtung - richtung;
    if (davor && davor.d < 0 && d >= 0) return s.hoehe > 0 ? davor.m + (2 * -davor.d) / (d - davor.d) : null;
    davor = { m, d };
  }
  return null;
}
