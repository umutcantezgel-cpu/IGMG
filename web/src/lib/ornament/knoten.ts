/**
 * Geknüpftes: ein Bild aus Knoten, als Pfade für SVG (ADR 0055). `farbe` sagt je Knoten die Farbe oder null (Grund); gleiche
 * Farben in einer Reihe werden ein Lauf. Rechnung auf dem Server, im Browser kommen nur Pfade an.
 */
export type Knotenbild = { b: number; h: number; pfade: [farbe: string, d: string][] };

export function knuepfe(b: number, h: number, farbe: (x: number, y: number) => string | null): Knotenbild {
  const nach = new Map<string, string>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < b;) {
      const f = farbe(x, y);
      let ende = x + 1;
      while (ende < b && farbe(ende, y) === f) ende++;
      if (f) nach.set(f, `${nach.get(f) ?? ''}M${x} ${y}h${ende - x}v1h${x - ende}z`);
      x = ende;
    }
  return { b, h, pfade: [...nach] };
}
