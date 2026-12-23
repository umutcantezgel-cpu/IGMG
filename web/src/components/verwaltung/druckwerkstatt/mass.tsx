import type { CSSProperties, ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/**
 * Maße der Druckwerkstatt: Jedes Stück rechnet in `--e` (ein Millimeter seines Entwurfs, `druckwerkstatt.css`). Auf Papier
 * ist das ein echter Millimeter, in der Vorschau ein Anteil der Blattbreite – darum sieht beides gleich aus.
 */
export const e = (n: number) => `calc(var(--e) * ${Math.round(n * 1000) / 1000})`;

export const kasten = (x: number, y: number, b: number, h: number): CSSProperties => ({
  position: 'absolute',
  left: e(x),
  top: e(y),
  width: e(b),
  height: e(h),
});

/** Druckbögen: A4 und der größere Bogen des Faltblatts für die Druckerei (A4 quer mit 12 mm Rand für Beschnitt und Marken) */
export const A4 = { hoch: { b: 210, h: 297 }, quer: { b: 297, h: 210 }, bogen: { b: 321, h: 234 } } as const;
export type Lage = keyof typeof A4;

/** Ein Blatt; `data-lage` wählt im Druck die Seite (`@page`) */
export function Seite({ lage = 'hoch', children, className }: { lage?: Lage; children: ReactNode; className?: string }) {
  return (
    <div className={klassen('dw-seite', className)} data-lage={lage} style={{ '--b': A4[lage].b, '--h': A4[lage].h } as CSSProperties}>
      {children}
    </div>
  );
}

/** Ein Stück mit eigenen Maßen; `faktor` vergrößert den ganzen Entwurf (A5 → A4: √2) */
export function Stueck({
  x = 0,
  y = 0,
  b,
  h,
  faktor = 1,
  className,
  style,
  children,
}: {
  x?: number;
  y?: number;
  b: number;
  h: number;
  faktor?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div className="dw-platz" style={{ ...kasten(x, y, b * faktor, h * faktor), '--f': faktor } as CSSProperties}>
      <div data-taglicht className={klassen('dw-stueck', className)} style={style}>
        {children}
      </div>
    </div>
  );
}

/** Weißer Stern vor der Wand, mit einem Hof in der Grundfarbe, damit er sich von den Sternen dahinter löst */
export function Stern({ x, y, d, className, children }: { x: number; y: number; d: number; className?: string; children: ReactNode }) {
  return (
    <div className="dw-hof" style={kasten(x - d / 2, y - d / 2, d, d)}>
      <div className={klassen('dw-stern', className)}>{children}</div>
    </div>
  );
}

/** Schnittmarken außerhalb der Stücke: an jeder Schnittlinie oben, unten, links und rechts ein kurzer Strich */
export function Schnittmarken({ xs, ys }: { xs: readonly number[]; ys: readonly number[] }) {
  const [l, r] = [Math.min(...xs), Math.max(...xs)];
  const [o, u] = [Math.min(...ys), Math.max(...ys)];
  const d = xs.map((x) => `M${x} ${o - 2}v-5M${x} ${u + 2}v5`).join('') + ys.map((y) => `M${l - 2} ${y}h-5M${r + 2} ${y}h5`).join('');
  return (
    <svg viewBox="0 0 210 297" aria-hidden="true" className="dw-marken">
      <path d={d} />
    </svg>
  );
}

type P = readonly [number, number];
const bezier = ([a, b, c, d]: readonly [P, P, P, P], n: number): P[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n;
    const s = 1 - t;
    const k = (j: 0 | 1) => s ** 3 * a[j] + 3 * s * s * t * b[j] + 3 * s * t * t * c[j] + t ** 3 * d[j];
    return [k(0), k(1)];
  });

/** Umriss des Spitzbogens der Website (`bogenform`) auf einem Rechteck b × h, als Vieleck für `clip-path` in Prozent */
function spitzbogen(b: number, h: number): P[] {
  const links: P[] = [
    ...bezier(
      [
        [0, 46],
        [0, 30],
        [13, 19],
        [29, 13.5],
      ],
      12,
    ),
    ...bezier(
      [
        [29, 13.5],
        [40, 9.7],
        [47, 6],
        [50, 0],
      ],
      10,
    ),
  ];
  const hoch = (y: number) => (y * b) / h;
  const seite: P[] = [[0, 46], ...links].map(([x, y]) => [x, hoch(y)]);
  const rechts = seite.map(([x, y]): P => [100 - x, y]).reverse();
  return [[0, 100], ...seite, ...rechts, [100, 100]];
}
const vieleck = (p: P[]) => `polygon(${p.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',')})`;
export const BOGEN = (b: number, h: number) => vieleck(spitzbogen(b, h));
/** Klappe eines Umschlags: der Bogen allein, auf die Höhe `h` gestaucht, in den Maßen des Entwurfs */
export function kielPunkte(b: number, h: number): P[] {
  const p = spitzbogen(100, 100).slice(1, -1);
  return p.map(([x, y]): P => [(x * b) / 100, (y * h) / 46]);
}
export const KIEL = (b: number, h: number) => vieleck(kielPunkte(b, h).map(([x, y]): P => [(x * 100) / b, (y * 100) / h]));
/** Wimpel: derselbe Bogen, Spitze nach unten */
export const WIMPEL = (b: number, h: number) => vieleck(spitzbogen(b, h).map(([x, y]): P => [x, 100 - y]));
export const wimpelPfad = (b: number, h: number) =>
  `M${spitzbogen(b, h)
    .map(([x, y]) => `${((x * b) / 100).toFixed(2)} ${(((100 - y) * h) / 100).toFixed(2)}`)
    .join('L')}Z`;
