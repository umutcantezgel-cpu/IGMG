/**
 * Kleiner Teil des Geometrie-Kerns ohne die Vorlagen (`geometrie.ts`): Pfad, Stern und fester Zufall. Nur diesen Teil lädt
 * der Browser – für die Fliesenwerkstatt.
 */
export type Punkt = readonly [number, number];

const GRAD = Math.PI / 180;

const zahl = (x: number) => {
  const s = (Math.abs(x) < 0.05 ? 0 : x).toFixed(1).replace(/\.0$/, '');
  return s === '-0' ? '0' : s;
};
/** Knapper SVG-Pfad mit einer Nachkommastelle und relativen Schritten. */
export function pfad(punkte: readonly Punkt[], zu = true): string {
  let x = 0;
  let y = 0;
  let d = '';
  punkte.forEach((p, i) => {
    const px = Math.round(p[0] * 10) / 10;
    const py = Math.round(p[1] * 10) / 10;
    const a = zahl(i ? px - x : px);
    const b = zahl(i ? py - y : py);
    d += (i === 0 ? 'M' : i === 1 ? 'l' : a.startsWith('-') ? '' : ' ') + a + (b.startsWith('-') ? '' : ' ') + b;
    x = px;
    y = py;
  });
  return d + (zu ? 'z' : '');
}

/** Gefüllter Stern mit n Zacken (Innenradius `innen`). */
export function stern(n: number, r: number, innen: number, dreh = -90): string {
  return pfad(
    Array.from({ length: 2 * n }, (_, i): Punkt => {
      const w = (dreh + (180 * i) / n) * GRAD;
      const l = i % 2 ? innen : r;
      return [l * Math.cos(w), l * Math.sin(w)];
    }),
  );
}

/** Fester Zufall aus einer Kennung (FNV-1a, mulberry32): gleiche Kennung, gleiche Fliese – für immer. */
export function zufall(kennung: string): () => number {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(kennung)) h = Math.imul(h ^ c, 0x01000193) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
