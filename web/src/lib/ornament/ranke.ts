import { zufall } from './geometrie';

/**
 * Ranke (ADR 0055, Musterkatalog 2 B): die zweite Stimme des Ornaments neben Stern und Vieleck. Gebaut wie in seldschukischen
 * und osmanischen Friesen: Kreise berühren sich im Zickzack, der Stängel läuft außen um jeden Kreis und wechselt am
 * Berührungspunkt die Seite – darum hat er nie einen Knick. In jedem Kreis rollt ein Zweig nach innen und endet in einer Blüte.
 * Rein gerechnet, ohne Zufall in der Form; die Saat bestimmt nur Blätter und Blüten.
 */
export type Blattart = 'rumi' | 'saz' | 'knospe';
export type Bluetenart = 'penc' | 'hatayi' | 'rosette';
export interface Blatt {
  x: number;
  y: number;
  /** Wuchsrichtung in Grad */
  winkel: number;
  groesse: number;
  /** −1: Blatt schlägt zur anderen Seite aus */
  seite: 1 | -1;
  art: Blattart;
}
export interface Glied {
  mitte: readonly [number, number];
  /** Zweig, der im Kreis nach innen rollt */
  zweig: string;
  blaetter: Blatt[];
  bluete: { art: Bluetenart; groesse: number; winkel: number };
}
export interface Ranke {
  laenge: number;
  hoehe: number;
  stamm: string;
  glieder: Glied[];
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const GRAD = 180 / Math.PI;

/** Weiche Kurve durch Punkte (Catmull-Rom als Bézier) */
function kurve(p: readonly (readonly [number, number])[]): string {
  let d = `M${r1(p[0]![0])} ${r1(p[0]![1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)]!, p[i]!, p[i + 1]!, p[Math.min(p.length - 1, i + 2)]!];
    d += `C${r1(b[0] + (c[0] - a[0]) / 6)} ${r1(b[1] + (c[1] - a[1]) / 6)} ${r1(c[0] - (e[0] - b[0]) / 6)} ${r1(c[1] - (e[1] - b[1]) / 6)} ${r1(c[0])} ${r1(c[1])}`;
  }
  return d;
}

/** Waagerechte Ranke mit `anzahl` Kreisen vom Radius `r`; `neigung` 0…0,9 schiebt die Kreise aus der Mittellinie. */
export function ranke({ anzahl, r, neigung = 0.42, saat }: { anzahl: number; r: number; neigung?: number; saat: string }): Ranke {
  const z = zufall(saat);
  const versatz = r * neigung;
  const schritt = 2 * Math.sqrt(r * r - versatz * versatz);
  const rand = r * 1.42;
  const hoehe = 2 * (versatz + rand);
  const m = (k: number): [number, number] => [rand + k * schritt, hoehe / 2 + (k % 2 === 0 ? versatz : -versatz)];
  const stamm: [number, number][] = [];
  const glieder: Glied[] = [];
  const erste = Math.floor(z() * 3);
  for (let k = 0; k < anzahl; k++) {
    const [cx, cy] = m(k);
    const davor = m(k - 1);
    const danach = m(k + 1);
    // Drehsinn wechselt je Kreis; der Stängel nimmt den äußeren Weg
    const sinn = k % 2 === 0 ? -1 : 1;
    const von = Math.atan2(davor[1] - cy, davor[0] - cx);
    const bis = Math.atan2(danach[1] - cy, danach[0] - cx);
    let weg = (bis - von) * sinn;
    while (weg <= 0) weg += 2 * Math.PI;
    const n = Math.max(4, Math.round(weg / 0.4));
    for (let i = k === 0 ? 0 : 1; i <= n; i++) {
      const w = von + sinn * weg * (i / n);
      stamm.push([cx + r * Math.cos(w), cy + r * Math.sin(w)]);
    }
    // Zweig: verlässt den Stängel am Berührungspunkt und rollt mit demselben Drehsinn nach innen
    const drehung = 1.12 * 2 * Math.PI;
    const ort = (s: number) => {
      const radius = r * (1 - 0.64 * s ** 0.95);
      const w = bis + sinn * drehung * s;
      return { radius, w, x: cx + radius * Math.cos(w), y: cy + radius * Math.sin(w) };
    };
    const zweig = Array.from({ length: 23 }, (_, i) => ort(i / 22)).map((p) => [p.x, p.y] as [number, number]);
    const blaetter: Blatt[] = [];
    const setze = (x: number, y: number, w: number, radius: number, aussen: 1 | -1, art: Blattart, g: number) => {
      // Wuchsrichtung: Tangente, nach außen leicht, nach innen stärker gedreht (dort läuft der Stängel dem Blatt entgegen)
      const tangente = (w + (sinn * Math.PI) / 2) * GRAD;
      const seite = (aussen * sinn) as 1 | -1;
      const drall = seite * (aussen === 1 ? 26 : 58);
      blaetter.push({ x: r1(x), y: r1(y), winkel: r1(tangente - drall), groesse: r1(g * (0.5 + (0.5 * radius) / r)), seite, art });
    };
    // Außen am Stängel
    for (const s of [0.22, 0.46, 0.7]) {
      const w = von + sinn * weg * s;
      setze(cx + r * Math.cos(w), cy + r * Math.sin(w), w, r, 1, s === 0.46 ? 'saz' : 'rumi', r * (s === 0.46 ? 0.62 : 0.46));
    }
    // Innen am Zweig, abwechselnd
    [0.16, 0.24, 0.34, 0.43, 0.54].forEach((s, i) => {
      const p = ort(s);
      setze(p.x, p.y, p.w, p.radius, i % 2 === 0 ? -1 : 1, i === 1 ? 'knospe' : z() < 0.5 ? 'rumi' : 'saz', r * (i % 2 === 0 ? 0.46 : 0.4));
    });
    const arten = ['penc', 'hatayi', 'rosette'] as const;
    glieder.push({
      mitte: [r1(cx), r1(cy)],
      zweig: kurve(zweig),
      blaetter,
      bluete: { art: arten[(k + erste) % 3]!, groesse: r1(r * 0.46), winkel: Math.round(z() * 40 - 20) },
    });
  }
  return { laenge: r1(2 * rand + (anzahl - 1) * schritt), hoehe: r1(hoehe), stamm: kurve(stamm), glieder };
}

/**
 * Formen in Einheitsgröße (Länge bzw. Radius 100, Wuchs nach rechts). Rumi: gespaltenes Blatt mit eingerollter Spitze. Saz:
 * gebogenes Dolchblatt mit Zacken. Knospe: geschlossene Blüte am Stiel.
 */
export const BLATT: Record<Blattart, string> = {
  rumi: 'M0 0C10-26 38-44 66-36C86-30 98-12 92 4C89 13 78 16 72 9C78 8 82 2 79-4C74-14 60-14 52-6C46 0 44 8 47 16C36 14 28 6 26-3C18-4 8-3 0 0Z',
  saz: 'M0 0C8-16 20-25 33-28L31-34C41-33 47-32 52-29L52-36C61-33 67-29 71-25L73-31C84-22 94-9 100 8C86 6 77 4 68 8C52 14 38 14 26 9C15 5 7 3 0 0Z',
  knospe: 'M0-2C16-6 26-4 34-10C38-26 58-34 84-24C74-18 74-10 84 0C74 10 74 18 84 24C58 34 38 26 34 10C26 4 16 6 0 2Z',
};

/** Kranz aus `n` runden Blütenblättern (Penç, von oben gesehen) vom Radius `a`, eingekerbt bis `i`. */
export function kranz(n: number, a: number, i: number, drehung = 0): string {
  const p = (r: number, w: number) => `${r1(r * Math.cos(w))} ${r1(r * Math.sin(w))}`;
  const d = (2 * Math.PI) / n;
  let s = `M${p(i, drehung - d / 2)}`;
  for (let k = 0; k < n; k++) {
    const w = drehung + k * d;
    s += `C${p(a * 0.92, w - d * 0.52)} ${p(a * 1.12, w - d * 0.24)} ${p(a, w)}C${p(a * 1.12, w + d * 0.24)} ${p(a * 0.92, w + d * 0.52)} ${p(i, w + d / 2)}`;
  }
  return s + 'Z';
}

/** Hatayi: aufgeschnittene Phantasieblüte im Profil, Blattpaare ineinander, Wuchs nach rechts */
export const HATAYI = [
  'M-70 0C-78-34-52-78-8-86C-16-70-10-60 4-56C26-74 58-66 74-40C62-38 58-30 62-20C82-22 98-12 104 0C98 12 82 22 62 20C58 30 62 38 74 40C58 66 26 74 4 56C-10 60-16 70-8 86C-52 78-78 34-70 0Z',
  'M-50 0C-54-26-34-52-6-54C-10-42-2-36 10-36C30-44 48-30 52-14C62-14 72-8 76 0C72 8 62 14 52 14C48 30 30 44 10 36C-2 36-10 42-6 54C-34 52-54 26-50 0Z',
  'M-32 0C-30-20-12-30 8-26C26-22 40-12 48 0C40 12 26 22 8 26C-12 30-30 20-32 0Z',
] as const;
