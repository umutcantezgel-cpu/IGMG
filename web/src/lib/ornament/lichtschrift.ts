/**
 * Lichtschrift (Mahya, ADR 0055): Schrift aus Lampen an gespannten Seilen, wie sie in Istanbul im Ramadan über den
 * Moscheen leuchtet. Fünf mal sieben Lampen je Buchstabe; Punkte und Bögen stehen darüber, die Cedille hängt darunter.
 * Reine Rechnung ohne DOM.
 */

/** Je Zeile eine Ziffer zur Basis 32: fünf Lampen, links die höchste Stelle */
const ZEICHEN: Record<string, string> = {
  A: 'ehhvhhh',
  B: 'uhhuhhu',
  C: 'ehggghe',
  D: 'uhhhhhu',
  E: 'vgguggv',
  F: 'vgguggg',
  G: 'ehgnhhe',
  H: 'hhhvhhh',
  J: '72222ic',
  K: 'hikokih',
  L: 'ggggggv',
  M: 'hrllhhh',
  N: 'hpljhhh',
  O: 'ehhhhhe',
  P: 'uhhuggg',
  Q: 'ehhhlid',
  R: 'uhhukih',
  S: 'fgge11u',
  T: 'v444444',
  U: 'hhhhhhe',
  V: 'hhhhha4',
  W: 'hhhllrh',
  X: 'hha4ahh',
  Y: 'hha4444',
  Z: 'v1248gv',
  '0': 'ehjlphe',
  '1': '4c4444e',
  '2': 'eh1248v',
  '3': 'v2421he',
  '4': '26aiv22',
  '5': 'vgu11he',
  '6': '68guhhe',
  '7': 'v124888',
  '8': 'ehhehhe',
  '9': 'ehhf12c',
  '-': '000e000',
};
/** Schmale Zeichen: eine einzige Reihe Lampen */
const SCHMAL: Record<string, string> = { I: '1111111', '!': '1111101', '.': '0000001', "'": '1100000' };
/** Lampen über (negativ) und unter (ab 7) dem Buchstaben, als [Spalte, Zeile] */
const DAZU: Record<string, readonly [string, readonly (readonly [number, number])[]]> = {
  İ: ['I', [[0, -2]]],
  Î: ['I', [[0, -2]]],
  Ä: [
    'A',
    [
      [1, -2],
      [3, -2],
    ],
  ],
  Ö: [
    'O',
    [
      [1, -2],
      [3, -2],
    ],
  ],
  Ü: [
    'U',
    [
      [1, -2],
      [3, -2],
    ],
  ],
  Â: [
    'A',
    [
      [1, -2],
      [2, -3],
      [3, -2],
    ],
  ],
  Û: [
    'U',
    [
      [1, -2],
      [2, -3],
      [3, -2],
    ],
  ],
  Ğ: [
    'G',
    [
      [1, -3],
      [2, -2],
      [3, -3],
    ],
  ],
  Ç: [
    'C',
    [
      [2, 7],
      [1, 8],
    ],
  ],
  Ş: [
    'S',
    [
      [2, 7],
      [1, 8],
    ],
  ],
};

/** Raum über und unter den sieben Lampenreihen: Seil, Punkte, Cedille */
const OBEN = 4;
const UNTEN = 3;
export const ZEILENHOEHE = OBEN + 7 + UNTEN;
const WORTLUECKE = 3;

type Lampe = readonly [spalte: number, zeile: number];

/** Großbuchstaben, die es als Lampen gibt; alles andere fällt weg. Türkisch wird „i“ zu „İ“. */
export function lesbar(text: string, sprache = 'tr'): string {
  return [...text.replace(/ß/g, 'ss').replace(/[’‘`]/g, "'").toLocaleUpperCase(sprache)]
    .map((z) => (/\s/.test(z) ? ' ' : z in ZEICHEN || z in SCHMAL || z in DAZU ? z : ''))
    .join('')
    .replace(/ +/g, ' ')
    .trim();
}

/** Lampen eines Worts oder einer Zeile, ab Spalte 0; dazu die Breite in Spalten. */
export function lampen(zeile: string): { breite: number; punkte: Lampe[] } {
  const punkte: Lampe[] = [];
  let x = 0;
  for (const zeichen of zeile) {
    if (zeichen === ' ') {
      x += WORTLUECKE - 1;
      continue;
    }
    const [grund, dazu] = DAZU[zeichen] ?? [zeichen, []];
    const schmal = SCHMAL[grund];
    const bild = schmal ?? ZEICHEN[grund];
    if (!bild) continue;
    const breite = schmal ? 1 : 5;
    [...bild].forEach((ziffer, y) => {
      const wert = parseInt(ziffer, 32);
      for (let s = 0; s < breite; s++) if ((wert >> (breite - 1 - s)) & 1) punkte.push([x + s, y]);
    });
    for (const [s, y] of dazu) punkte.push([x + s, y]);
    x += breite + 1;
  }
  return { breite: Math.max(0, x - 1), punkte };
}

/** Umbruch mit den größten Lampen, die in den Kasten passen; bei mehr als acht Wörtern hängt jedes an seinem Seil. */
export function haengeAuf(text: string, breite: number, hoehe: number): { zeilen: string[]; schritt: number } {
  const woerter = text.split(' ').filter(Boolean);
  if (!woerter.length) return { zeilen: [], schritt: 0 };
  let bestes = { zeilen: [] as string[], schritt: 0 };
  const faelle = woerter.length > 8 ? [2 ** (woerter.length - 1) - 1] : Array.from({ length: 2 ** (woerter.length - 1) }, (_, i) => i);
  for (const fall of faelle) {
    const zeilen: string[] = [];
    woerter.forEach((w, i) => {
      if (i === 0 || (fall >> (i - 1)) & 1) zeilen.push(w);
      else zeilen[zeilen.length - 1] += ` ${w}`;
    });
    const schritt = Math.min(breite / Math.max(...zeilen.map((z) => lampen(z).breite)), hoehe / (zeilen.length * ZEILENHOEHE));
    if (schritt > bestes.schritt * 1.001) bestes = { zeilen, schritt };
  }
  return bestes;
}

export type Lichtzeile = {
  /** Seil von Rand zu Rand, durchhängend */
  seil: string;
  /** Schnüre vom Seil zu den Lampen */
  schnuere: string;
  /** Lampen spaltenweise: Pfad aus Punkten (runde Linienenden) und die laufende Nummer der Spalte */
  spalten: { d: string; nr: number }[];
  lampen: { x: number; y: number }[];
};

/**
 * Lampen und Seile in Zeichenkoordinaten. Das Seil hängt in der Mitte durch, die Schrift hängt mit: jede Spalte an ihrer
 * eigenen Schnur.
 */
export function lichtschrift(
  text: string,
  kasten: { x: number; y: number; breite: number; hoehe: number },
  rand = 0,
): { schritt: number; zeilen: Lichtzeile[] } {
  const { zeilen, schritt: voll } = haengeAuf(text, kasten.breite, kasten.hoehe);
  const schritt = Math.min(voll, kasten.breite / 24);
  const mitte = kasten.x + kasten.breite / 2;
  const halb = kasten.breite / 2 + rand;
  const durchhang = schritt * 2.2;
  const hang = (x: number) => durchhang * (1 - ((x - mitte) / halb) ** 2);
  const r = (n: number) => Math.round(n * 10) / 10;
  const oben = kasten.y + (kasten.hoehe - zeilen.length * ZEILENHOEHE * schritt) / 2;
  let nr = 0;
  return {
    schritt,
    zeilen: zeilen.map((zeile, i) => {
      const y0 = oben + i * ZEILENHOEHE * schritt - durchhang / 2;
      const { breite, punkte } = lampen(zeile);
      const x0 = mitte - ((breite - 1) * schritt) / 2;
      const spalten = new Map<number, number[]>();
      for (const [s, z] of punkte) spalten.set(s, [...(spalten.get(s) ?? []), z]);
      const x = (s: number) => x0 + s * schritt;
      const y = (s: number, z: number) => y0 + (z + OBEN + 0.5) * schritt + hang(x(s));
      const reihen = [...spalten].toSorted(([a], [b]) => a - b);
      return {
        // Quadratische Kurve: Der Steuerpunkt liegt doppelt so tief wie der Durchhang
        seil: `M${r(mitte - halb)} ${r(y0)}Q${r(mitte)} ${r(y0 + 2 * durchhang)} ${r(mitte + halb)} ${r(y0)}`,
        schnuere: reihen.map(([s, z]) => `M${r(x(s))} ${r(y0 + hang(x(s)))}V${r(y(s, Math.max(...z)))}`).join(''),
        spalten: reihen.map(([s, z]) => ({ nr: nr++, d: z.map((zeile) => `M${r(x(s))} ${r(y(s, zeile))}h.01`).join('') })),
        lampen: reihen.flatMap(([s, z]) => z.map((zeile) => ({ x: r(x(s)), y: r(y(s, zeile)) }))),
      };
    }),
  };
}
