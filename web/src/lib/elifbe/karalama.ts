/**
 * Karalama: das Übungsblatt der Elifbe. Reine Rechnung ohne Importe: aus der Spur des Fingers wird der Strich einer schrägen Feder,
 * aus den Buchstaben ein Blatt mit sechs Zeilen von rechts nach links. Einheiten der Züge: Schrifteinheiten wie in `glyphen.json`,
 * Grundlinie bei 0; Einheiten des Blatts: `BLATT`.
 */

export type Punkt = readonly [number, number];
/** Umriss eines Buchstabens [links, oben, rechts, unten] in Schrifteinheiten */
export type Kasten = readonly number[];
/** `b`: Kennung des Buchstabens, `z`: seine Züge als [x, y, x, y, …] */
export type Zeichen = { b: string; z: number[][] };
export type Uebungsblatt = { version: 1; zeichen: Zeichen[] };

/** An den Umrissen der Amiri gemessen; die Hoca bestätigt Winkel und Strichfolge (MN-07). Winkel in Grad. */
export const FEDER = { breite: 70, winkel: 75, kante: 25 } as const;
/** Blatt im Seitenverhältnis A4 */
export const BLATT = {
  b: 1240,
  h: 1754,
  links: 170,
  rechts: 1070,
  linie: 380,
  abstand: 214,
  zeilen: 6,
  mass: 0.33,
  luecke: 30,
} as const;
/** Die Feder wird mit jedem Buchstaben trockener und taucht nach fünf neu ein. */
export const TINTE = [0.96, 0.9, 0.84, 0.77, 0.7] as const;

/** Obergrenzen des Gespeicherten: Mehr passt auf kein Blatt */
const HOECHSTENS = { zeichen: 40, zuege: 4, zahlen: 400 };
const [VON, BIS] = [-2000, 3000];

/** Fingerspur in gleichen Schritten, dreimal gemittelt, als ganze Zahlen [x, y, x, y, …] */
export function glaette(spur: readonly Punkt[], schritt = 28): number[] {
  let a = spur[0];
  if (!a || spur.length < 2) return spur.flat().map(Math.round);
  let rest = 0;
  let p: Punkt[] = [a];
  for (const b of spur.slice(1)) {
    let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (d > 0 && rest + d >= schritt) {
      const t = (schritt - rest) / d;
      a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      p.push(a);
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      rest = 0;
    }
    rest += d;
    a = b;
  }
  p.push(a);
  for (let n = 0; n < 3; n++)
    p = p.map((m, i) => {
      const v = p[i - 1];
      const w = p[i + 1];
      return v && w ? [(v[0] + 2 * m[0] + w[0]) / 4, (v[1] + 2 * m[1] + w[1]) / 4] : m;
    });
  return p.flat().map(Math.round);
}

/**
 * Strich einer schrägen Feder: je Teilstück ein Viereck. Alle laufen in dieselbe Richtung, sonst höben sich ihre Überlappungen auf.
 * Gezeichnet mit Füllung und runder Kante (`FEDER.kante`) in derselben Farbe.
 */
export function rohrstrich(z: readonly number[]): string {
  const w = (FEDER.winkel * Math.PI) / 180;
  const nx = (Math.cos(w) * FEDER.breite) / 2;
  const ny = (-Math.sin(w) * FEDER.breite) / 2;
  let d = '';
  for (let i = 0; i + 3 < z.length; i += 2) {
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = z.slice(i, i + 4);
    const s = (x1 - x0) * ny - (y1 - y0) * nx < 0 ? -1 : 1;
    const a = nx * s;
    const b = ny * s;
    const ecken = [
      [x0 + a, y0 + b],
      [x1 + a, y1 + b],
      [x1 - a, y1 - b],
      [x0 - a, y0 - b],
    ];
    d += `M${ecken.map((e) => e.map(Math.round).join(' ')).join('L')}z`;
  }
  return d;
}

/**
 * Goldflitter auf dem Rand des vollen Blatts: So streuten Werkstätten Blattgold auf den Rand von Schriftblättern (zerefşan). Jedes Blatt
 * bekommt dieselbe Streuung, damit Bildschirm, Bild und Druck gleich aussehen. Pfad aus kleinen schiefen Plättchen, `rand` = Breite.
 */
export function goldflitter(rand = 72, anzahl = 260): string {
  let s = 7;
  const z = () => (s = (s * 48271) % 2147483647) / 2147483647;
  let d = '';
  for (let i = 0; i < anzahl; i++) {
    // Ein Punkt auf dem Umfang, dann ein Stück nach innen
    const u = z() * 2 * (BLATT.b + BLATT.h);
    const tief = 6 + z() * (rand - 12);
    const [x, y] =
      u < BLATT.b
        ? [u, tief]
        : u < 2 * BLATT.b
          ? [u - BLATT.b, BLATT.h - tief]
          : u < 2 * BLATT.b + BLATT.h
            ? [tief, u - 2 * BLATT.b]
            : [BLATT.b - tief, u - 2 * BLATT.b - BLATT.h];
    const r = 1.2 + 4.2 * z() ** 3;
    const a = z() * 6.3;
    d += `M${[0, 1.3, 2.7, 4.4].map((w) => [x + r * Math.cos(a + w) * (0.6 + z() * 0.7), y + r * Math.sin(a + w)].map((n) => n.toFixed(1)).join(' ')).join('L')}z`;
  }
  return d;
}

/** Zeile und Verschiebung eines Buchstabens auf dem Blatt: `translate(tx ty) scale(BLATT.mass)` */
export type Platz = { zeile: number; tx: number; ty: number };

/**
 * Setzt die Buchstaben von rechts nach links. Eine abgeschlossene Zeile verteilt sich auf die volle Breite, die laufende behält ihre
 * feste Lücke: So springt nie ein Buchstabe, den man gerade ansieht. Voll ist das Blatt, wenn in der letzten Zeile der breiteste
 * Buchstabe der Auswahl keinen Platz mehr hätte; mit `fertig` verteilt sich dann auch sie.
 */
export function satz(
  folge: readonly string[],
  boxen: Readonly<Record<string, Kasten>>,
  fertig = false,
): { plaetze: Platz[]; zeile: number; voll: boolean } {
  const platz = BLATT.rechts - BLATT.links;
  const breite = (k: Kasten | undefined) => ((k?.[2] ?? 0) - (k?.[0] ?? 0)) * BLATT.mass;
  const zeilen: { b: string; breite: number }[][] = [[]];
  let x = 0;
  for (const b of folge) {
    const w = breite(boxen[b]);
    if (x > 0 && x + BLATT.luecke + w > platz) {
      zeilen.push([]);
      x = 0;
    }
    zeilen.at(-1)!.push({ b, breite: w });
    x += (x > 0 ? BLATT.luecke : 0) + w;
  }
  const zeile = zeilen.length - 1;
  const breiteste = Math.max(0, ...Object.values(boxen).map(breite));
  const voll = zeile >= BLATT.zeilen || (zeile === BLATT.zeilen - 1 && x + BLATT.luecke + breiteste > platz);
  const plaetze = zeilen.flatMap((reihe, nr) => {
    const summe = reihe.reduce((s, r) => s + r.breite, 0);
    const verteilt = (nr < zeile || (fertig && voll)) && reihe.length > 1;
    const luecke = verteilt ? (platz - summe) / (reihe.length - 1) : BLATT.luecke;
    let rand: number = BLATT.rechts;
    return reihe.map((r) => {
      const stelle = { zeile: nr, tx: Math.round(rand - (boxen[r.b]?.[2] ?? 0) * BLATT.mass), ty: BLATT.linie + nr * BLATT.abstand };
      rand -= r.breite + luecke;
      return stelle;
    });
  });
  return { plaetze, zeile, voll };
}

export const leeresBlatt = (): Uebungsblatt => ({ version: 1, zeichen: [] });

/** Neuer Buchstabe ans Ende des Blatts. Langes Gekritzel endet an der Obergrenze: Es soll nicht das ganze Blatt unlesbar machen. */
export function legeAb(blatt: Uebungsblatt, b: string, z: readonly (readonly number[])[]): Uebungsblatt {
  const zuege = z.slice(0, HOECHSTENS.zuege).map((zug) => zug.slice(0, HOECHSTENS.zahlen).map((n) => Math.min(BIS, Math.max(VON, n))));
  return { version: 1, zeichen: [...blatt.zeichen, { b, z: zuege }] };
}

/** Liest das Gespeicherte. Was nicht genau so aussieht, wie es `legeAb` schreibt, ergibt ein leeres Blatt. */
export function leseBlatt(roh: string | null, bekannte: readonly string[]): Uebungsblatt {
  try {
    const f = JSON.parse(roh ?? '') as Partial<Uebungsblatt> | null;
    const gut =
      f?.version === 1 &&
      Array.isArray(f.zeichen) &&
      f.zeichen.length <= HOECHSTENS.zeichen &&
      f.zeichen.every(
        (c) =>
          bekannte.includes(c?.b) &&
          Array.isArray(c.z) &&
          c.z.length <= HOECHSTENS.zuege &&
          c.z.every(
            (zug) =>
              Array.isArray(zug) &&
              zug.length <= HOECHSTENS.zahlen &&
              zug.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= VON && n <= BIS),
          ),
      );
    if (gut) return { version: 1, zeichen: f.zeichen!.map(({ b, z }) => ({ b, z })) };
  } catch {
    // ungültig oder leer: frisches Blatt
  }
  return leeresBlatt();
}
