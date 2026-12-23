/** Formen des osmanischen Bucheinbands (Şemse, Salbek): Koordinaten auf eine Stelle gerundet */
const z = (x: number) => String(Math.round(x * 10) / 10);
const punkt = (x: number, y: number) => `${z(x)} ${z(y)}`;

/** Medaillon (Şemse): ovaler Kranz aus Bogenzacken um (cx, cy), oben und unten spitzer */
export function semse(cx: number, cy: number, a: number, b: number, n = 20): string {
  const ort = (i: number) => {
    const w = (i / n) * 2 * Math.PI - Math.PI / 2;
    return [cx + a * Math.cos(w), cy + b * Math.sin(w)] as const;
  };
  let d = `M${punkt(...ort(0))}`;
  for (let i = 1; i <= n; i++) {
    const [x, y] = ort(i);
    const [u, v] = ort(i - 1);
    const r = z(Math.hypot(x - u, y - v) * 0.56);
    d += `A${r} ${r} 0 0 1 ${punkt(x, y)}`;
  }
  return `${d}Z`;
}

/** Anhänger über (s = −1) und unter (s = 1) dem Medaillon (Salbek), Spitze nach außen */
export const anhaenger = (x: number, y: number, s: number) =>
  `M${punkt(x, y)}C${punkt(x - 11, y + s * 9)} ${punkt(x - 9, y + s * 17)} ${punkt(x, y + s * 27)}C${punkt(x + 9, y + s * 17)} ${punkt(x + 11, y + s * 9)} ${punkt(x, y)}Z`;
