/**
 * Stationen im gezeichneten Gebetsraum (`Raumbild`, 2400 × 1000): Mitte und Ausschnitt der Kamera, dazu der Platz des
 * goldenen Sterns. Reihenfolge wie beim Hineingehen: Hof, Tür, Raum, Wand nach Mekka.
 */
export const RAUM = { b: 2400, h: 1000 } as const;

export const STATIONEN = [
  { id: 'brunnen', x: 232, y: 600, naehe: 2.1, stern: [232, 396] },
  { id: 'tuer', x: 620, y: 520, naehe: 1.9, stern: [620, 372] },
  { id: 'buecher', x: 960, y: 600, naehe: 2.5, stern: [960, 452] },
  { id: 'fenster', x: 1000, y: 260, naehe: 2.5, stern: [1000, 250] },
  { id: 'kuersue', x: 1190, y: 610, naehe: 2.5, stern: [1190, 456] },
  { id: 'leuchter', x: 1480, y: 170, naehe: 2.2, stern: [1480, 62] },
  { id: 'mihrab', x: 1480, y: 500, naehe: 1.9, stern: [1480, 322] },
  { id: 'minbar', x: 1815, y: 440, naehe: 1.6, stern: [1968, 300] },
  { id: 'mahfil', x: 2215, y: 560, naehe: 2.1, stern: [2215, 428] },
  { id: 'uhr', x: 2215, y: 240, naehe: 2.8, stern: [2215, 330] },
  { id: 'teppich', x: 1700, y: 880, naehe: 2.4, stern: [1700, 880] },
  { id: 'rahle', x: 1130, y: 860, naehe: 3, stern: [1130, 800] },
] as const;

export type Station = (typeof STATIONEN)[number]['id'];
