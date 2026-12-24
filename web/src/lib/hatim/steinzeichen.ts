/**
 * Zwölf Zeichen, mit denen jemand den eigenen Cüz im Kasten wiederfindet. Ein fester, von Hand gezeichneter Vorrat statt gewürfelter
 * Striche: Aus Zufall entstünden irgendwann Kreuze, Runen oder verbotene Kennzeichen. Jedes Zeichen ist ein einziger offener Zug aus drei
 * bis fünf geraden Strichen, der sich nie selbst berührt (`tests/unit/steinzeichen.test.ts`). Raster 0 bis 6, y nach unten.
 */
type Zug = readonly (readonly [x: number, y: number])[];

export const STEINZEICHEN: readonly Zug[] = [
  // Schnecke
  [
    [1, 5],
    [1, 1],
    [5, 1],
    [5, 5],
    [3, 5],
    [3, 3],
  ],
  // Tor mit Schwelle
  [
    [0.4, 5],
    [1.8, 5],
    [1.8, 1],
    [4.2, 1],
    [4.2, 5],
    [5.6, 5],
  ],
  // Treppe
  [
    [0.8, 5.4],
    [0.8, 3.9],
    [3, 3.9],
    [3, 2.1],
    [5.2, 2.1],
    [5.2, 0.6],
  ],
  // Giebel
  [
    [1, 5.3],
    [1, 2.8],
    [3, 0.8],
    [5, 2.8],
    [5, 5.3],
  ],
  // Schale
  [
    [0.6, 1.4],
    [1.9, 4.8],
    [4.1, 4.8],
    [5.4, 1.4],
  ],
  // Winkel mit Stufe
  [
    [1, 0.8],
    [1, 5],
    [5.2, 5],
    [5.2, 3],
  ],
  // Offene Raute
  [
    [3.4, 5.4],
    [0.8, 3],
    [3, 0.8],
    [5.3, 3],
  ],
  // Bogen
  [
    [1, 5.3],
    [1, 2.6],
    [2.2, 0.9],
    [3.8, 0.9],
    [5, 2.6],
    [5, 5.3],
  ],
  // Zelt
  [
    [2.6, 5],
    [0.6, 5],
    [3, 0.9],
    [5.4, 5],
  ],
  // Welle
  [
    [0.3, 2],
    [1.4, 4],
    [2.5, 2],
    [3.6, 4],
    [4.7, 2],
    [5.8, 4],
  ],
  // Schild
  [
    [1, 0.7],
    [1, 3.2],
    [3, 5.2],
    [5, 3.2],
    [5, 0.7],
  ],
  // Schlüssel
  [
    [0.9, 1],
    [5, 1],
    [5, 3.1],
    [2.6, 3.1],
    [2.6, 5.4],
  ],
];

/** Immer dasselbe Zeichen für dasselbe Konto in derselben Hatim (FNV-1a). Andere sehen es nie, gleiche Zeichen stören also nicht. */
export function zeichenFuer(benutzerId: string, hatimId: string): number {
  let h = 0x811c9dc5;
  for (const c of `${benutzerId}:${hatimId}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return (h >>> 0) % STEINZEICHEN.length;
}

/** Pfad um (0,0), 60 Einheiten breit */
export const zeichenPfad = (nr: number): string =>
  `M${(STEINZEICHEN[nr] ?? STEINZEICHEN[0]!).map(([x, y]) => `${Math.round((x - 3) * 100) / 10} ${Math.round((y - 3) * 100) / 10}`).join('L')}`;
