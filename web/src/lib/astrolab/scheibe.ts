import { hoeheBeiSchatten, SCHIEFE, stundenwinkelBei } from './himmel';

/**
 * Zeichnung des Astrolabiums: stereografische Projektion vom Südpol des Himmels auf die Ebene des Äquators, wie auf den
 * Instrumenten aus Messing. In der Mitte liegt der Himmelsnordpol, oben Süden, links Osten; der Himmel dreht sich mit der
 * Uhr. Alle Linien sind gerechnet, nichts ist abgezeichnet. Reine Funktionen, nur auf dem Server gebraucht.
 */
const RAD = Math.PI / 180;
const tan = (g: number) => Math.tan(g * RAD);
const sin = (g: number) => Math.sin(g * RAD);
const cos = (g: number) => Math.cos(g * RAD);
export const rund = (x: number) => Math.round(x * 10) / 10;

/** Außenrand der Platte = Wendekreis des Steinbocks */
export const PLATTE = 400;
export const AEQUATOR = PLATTE / tan((90 + SCHIEFE) / 2);
/** Abstand vom Pol zur Deklination */
export const radius = (deklination: number) => AEQUATOR * tan((90 - deklination) / 2);
export const KREBS = radius(SCHIEFE);

export type Punkt = { x: number; y: number };
/** Punkt zum Stundenwinkel (0 = Süden, oben; Westen rechts) */
export function punkt(stundenwinkel: number, deklination: number): Punkt {
  const r = radius(deklination);
  return { x: r * sin(stundenwinkel), y: -r * cos(stundenwinkel) };
}
/** Punkt im Netz: Rektaszension läuft gegen die Uhr */
export const netzPunkt = (rektaszension: number, deklination: number) => punkt(-rektaszension, deklination);

export type Kreis = { x: number; y: number; r: number };
/** Höhenkreis (Muqantara): alle Punkte in der Höhe `hoehe` über dem Horizont */
export function hoehenkreis(hoehe: number, breite: number): Kreis {
  const n = sin(breite) + sin(hoehe);
  return { x: 0, y: (-AEQUATOR * cos(breite)) / n, r: (AEQUATOR * cos(hoehe)) / n };
}

/** Kreis der Himmelsrichtung `richtung` (und ihrer Gegenrichtung) durch Zenit und Nadir */
export function richtungskreis(richtung: number, breite: number): Kreis {
  const r = AEQUATOR / cos(breite);
  const schraeg = richtung - 90; // Abweichung vom Ost-West-Kreis
  return { x: -r * tan(schraeg), y: AEQUATOR * tan(breite), r: r / Math.abs(cos(schraeg)) };
}

/** Kreis als Pfad (für Masken und Flächen) */
export const kreisPfad = ({ x, y, r }: Kreis) =>
  `M${rund(x - r)} ${rund(y)}a${rund(r)} ${rund(r)} 0 1 0 ${rund(2 * r)} 0a${rund(r)} ${rund(r)} 0 1 0 ${rund(-2 * r)} 0Z`;

const zug = (p: Punkt[]) => p.map((q, i) => `${i ? 'L' : 'M'}${rund(q.x)} ${rund(q.y)}`).join('');

/** Linie des Nachmittagsgebets: Schatten = Mittagsschatten + eine Stablänge, von Wendekreis zu Wendekreis (Westseite) */
export function nachmittagsLinie(breite: number): string {
  const p: Punkt[] = [];
  for (let d = -SCHIEFE; d <= SCHIEFE + 0.01; d += SCHIEFE / 16) {
    const h = stundenwinkelBei(hoeheBeiSchatten(d, breite), d, breite);
    if (h !== null) p.push(punkt(h, d));
  }
  return zug(p);
}

/** Himmelsrichtung `richtung` nur vom Horizont bis zum Zenit (eine Seite des Kreises), z. B. die Qibla-Linie */
export function richtungsLinie(richtung: number, breite: number, schritte = 40): string {
  const p: Punkt[] = [];
  for (let i = 0; i <= schritte; i++) {
    const hoehe = (i / schritte) * 89.9;
    // Höhe und Richtung → Deklination und Stundenwinkel
    const a = richtung - 180;
    const dekl = Math.asin(sin(breite) * sin(hoehe) - cos(breite) * cos(hoehe) * cos(a)) / RAD;
    const stunde = Math.atan2(sin(a) * cos(hoehe), cos(a) * cos(hoehe) * sin(breite) + sin(hoehe) * cos(breite)) / RAD;
    p.push(punkt(stunde, dekl));
  }
  return zug(p.filter((q) => Math.hypot(q.x, q.y) <= PLATTE + 0.5));
}

/** Tierkreis-Ring des Netzes: Bahn der Sonne im Jahr */
export const EKLIPTIK: Kreis = { x: AEQUATOR * tan(SCHIEFE), y: 0, r: AEQUATOR / cos(SCHIEFE) };
