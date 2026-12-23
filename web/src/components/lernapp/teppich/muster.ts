/*
 * Knüpfmuster der Lern-App (ADR 0055, Welle 6). Vorbild ist die Wagireh, der Musterteppich der Knüpferinnen: Motiv neben
 * Motiv auf einem Stück, damit andere danach arbeiten können. Je Einheit eines Kurses ein Motiv, je geschaffter Lektion ein
 * Stück mehr davon. Reine Rechnung ohne DOM; gezeichnet wird in `Knuepfbild.tsx`.
 */

/** Ein Band des Teppichs: eine Einheit mit ihrer Nummer im Kurs, ihren Lektionen und den schon geschafften. */
export type Band = { nr: number; gesamt: number; fertig: number };

/** Knoten je Band in Knüpfrichtung und Höhe eines Motivs quer dazu */
export const BAND = 16;
export const RAPPORT = 24;

/*
 * Motive als Viertel (Rand → Mitte, 8 × 12 Knoten), viermal gespiegelt – so sind sie von selbst ebenmäßig. `.` Grund, `a`
 * bis `w` Wolle nach `WOLLE`. Alte anatolische Formen: Göl (Achteck), Haken, Stern, Raute, Kasten, fließendes Wasser, Kamm.
 */
const MOTIVE = [
  // Göl: das Achteck, um das sich ein Teppichfeld ordnet, mit einer Raute und Blüten in den Ecken
  '.....kkk ....kaaa ...kakab ..kakabw .kakkabw kakaakab kaabbaka kabwwbak kabwwbak kaabbaka kakaakab kaakkabw',
  // Hakenraute
  '.......a ..aaa..a ..a.a.aa ....a.aa .aaa.aaa .a..aakk ...aakka ..aakkaw .aakkaaw aakkawwa aakaawwa aaawwaaw',
  // Achtstern aus zwei Quadraten
  'wwk.kbbb wk...kbb k.....kb .......k .......a ......aa ..aaaaaa ..aaaaaa ..aaaaak ..aaawww .aaaawww aaaakwwb',
  // Rautenband mit Zwickeln
  'k......a kk....ab akk..abb aakkabbw aaakkbww aaaakkwb aaaakkbw aaakkbww aakkwbbk akk.wbbk kk...wbb k.....wb',
  // Kästen, einer im anderen, mit gestufter Raute
  'kkkkkkkk kaaaaaaa kakkkkkk kak....k kak...kb kak..kbb kak.kbbw kakkbbww kak.kbbw kak..kbb kak...kb kak....k',
  // Fließendes Wasser
  'aaa..... ..a.aaa. ..aaa.a. ......aa bbb..... ..b.bbb. ..bbb.b. ......bb www..... ..w.www. ..www.w. ......ww',
  // Kamm und Raute
  'a.a.a.a. a.a.a.a. aaaaaaaa .......a k......k kk....kb bkk..kbb wbkkkbbw bwbkbbww wbkkkbbw bkk..kbb kk....kb',
  // Sanduhr aus zwei Dreiecken, dazwischen eine Raute
  'aaaaaaaa .aaaaaak ..aaaakb ...aakbb ....kbbw ...kbbww ..kbbwwk .kbbwwka ..kbbwwk ...kbbww ....kbbw ...a.kbb',
].map((m) => m.split(' '));

/** Wolle in den Glasuren der Website (Token ohne `--color-`) */
export const WOLLE = ['papier', 'gruen-950', 'zypresse', 'gold', 'salbei', 'koralle', 'gruen-700', 'tuerkis-hell'] as const;
const [W, K, KO, G, T, R, GR, TH] = [0, 1, 2, 3, 4, 5, 6, 7];

/** Je Einheit Grund, a, b, k, w – der Reihe nach wie die Glasur ihrer Station (`GLASUR` im Lernpfad) */
const STRAENGE = [
  [KO, G, W, K, TH],
  [G, R, K, K, W],
  [T, W, G, K, R],
  [R, G, KO, K, W],
  [GR, W, R, K, G],
] as const;

/** Farbe eines Knotens im Feld der Einheit `nr`: `x` in Knüpfrichtung, `y` quer */
export function knoten(nr: number, x: number, y: number): number {
  const motiv = MOTIVE[(nr - 1) % MOTIVE.length]!;
  const straenge = STRAENGE[(nr - 1) % STRAENGE.length]!;
  const v = y % RAPPORT;
  const zeichen = motiv[v < 12 ? v : RAPPORT - 1 - v]![x < 8 ? x : BAND - 1 - x]!;
  return straenge['.abkw'.indexOf(zeichen)]!;
}

/** Bordüre: Haken an Haken zwischen zwei Schnüren, zehn Knoten breit */
export const BORDUERE = 10;
const HAKEN = ['kkkkkkkk', 'wkwkwkwk', 'kkkkkkkk', '.aaaa...', 'aa..aa..', 'aa...a..', '..a...aa', '..aa..aa', '...aaaa.', 'kkkkkkkk'];
export function borduere(x: number, y: number): number {
  return { '.': R, a: G, k: K, w: W }[HAKEN[y]![x % 8]!]!;
}

/** Glatt gewebter Anfang und Schluss in Streifen (Kelim), sechs Knoten */
export const KELIM = [R, K, G, K, W, K] as const;

/** So viele Reihen eines Bands sind geknüpft: jede Lektion ein gleiches Stück, ein ganzes Band erst mit der letzten */
export function geknuepft(b: Band): number {
  if (b.fertig >= b.gesamt) return BAND;
  return Math.min(BAND - 1, Math.max(b.fertig > 0 ? 1 : 0, Math.round((BAND * b.fertig) / Math.max(1, b.gesamt))));
}

/** Spalten eines Fliesenfelds auf breiter Fläche, damit die letzte Reihe möglichst voll ist: 8 → 4 × 2, 6 → 3 × 2 */
export const feldSpalten = (lektionen: number): number => (lektionen % 4 && lektionen % 3 === 0 ? 3 : Math.min(4, lektionen));

/** Felder im Teppich einer kurzen Einheit: am Telefon schneidet der Rand ihn an, am Rechner liegt er ganz da */
export const MITTELFELDER = 9;
/**
 * Reihenfolge der Knoten von der Mitte nach außen (Welle 20): Stelle (`y · b + x`) und Abstand, als Raute mit unruhigem Rand, wie
 * wenn mehrere Hände knüpfen. Immer gleich, kein Zufall.
 */
export function vonDerMitte(b: number, h: number): { stelle: number; abstand: number }[] {
  return Array.from({ length: b * h }, (_, stelle) => {
    const [x, y] = [stelle % b, Math.floor(stelle / b)];
    const unruhe = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 5;
    return { stelle, abstand: Math.abs(x - (b - 1) / 2) + 0.7 * Math.abs(y - (h - 1) / 2) + unruhe };
  }).sort((p, q) => p.abstand - q.abstand);
}
