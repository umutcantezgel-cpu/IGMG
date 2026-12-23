import { knuepfe } from '@/lib/ornament/knoten';

/*
 * Bildvorrat des Gartenteppichs (Seite „Alle Seiten“, ADR 0055): Bäume am Ufer, Wellen im Wasser, Rosetten im Rand. Vorbild
 * sind die Gartenteppiche aus Persien, die einen Garten von oben zeigen; hier ohne ihre Tiere.
 */
const G = 'var(--color-gold)';
const W = 'var(--color-papier)';
const D = 'var(--color-gruen-950)';
const H = 'var(--color-tuerkis-hell)';
const K = 'var(--color-koralle)';

/** Eine Reihe Bäume: Zypresse, blühender Baum, kleiner Strauch. Wurzeln unten (y = 17) */
function baum(x: number, y: number): string | null {
  if (y === 17) return G;
  // Zypresse
  const zypresse = Math.abs(x - 6);
  const breite = [0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 3, 2][y];
  if (breite !== undefined && zypresse <= breite) return zypresse === 0 && y % 3 === 1 && y > 3 ? G : H;
  if (y > 13 && zypresse === 0) return G;
  // Blühender Baum
  const dx = x - 20;
  const krone = (dx / 6.6) ** 2 + ((y - 6.5) / 6.6) ** 2;
  if (krone < 1) return (dx + y + 40) % 4 === 0 && (dx - y + 40) % 4 === 0 ? D : W;
  if (y > 12 && dx === 0) return G;
  // Strauch
  const sx = Math.abs(x - 31);
  if (y >= 11 && y <= 14 && sx <= [1, 2, 2, 1][y - 11]) return sx === 0 && y === 12 ? D : G;
  if (y > 14 && sx === 0) return G;
  return null;
}

/** Zwei Wellenzüge, gegeneinander versetzt */
function welle(x: number, y: number): string | null {
  const zug = (versatz: number, mitte: number) => Math.round(mitte + 1.7 * Math.sin(((x + versatz) / 24) * 2 * Math.PI));
  if (y === zug(0, 3)) return W;
  if (y === zug(9, 9)) return 'var(--color-tuerkis)';
  return null;
}

/** Rosette und Raute im Wechsel auf dem Rand */
function rosette(x: number, y: number): string | null {
  const dx = Math.abs(x - 6.5);
  const dy = Math.abs(y - 6.5);
  const r = Math.hypot(dx, dy);
  if (x < 14) {
    if (r < 1.6) return K;
    if (r < 5.6 && !(Math.abs(dx - dy) < 1 && r > 3.6)) return r < 2.8 ? W : G;
    return null;
  }
  const raute = Math.abs(x - 20.5) + dy;
  return raute < 2 ? W : raute < 4 && raute >= 3 ? H : null;
}

export const BILDER = {
  ufer: knuepfe(38, 18, baum),
  'ufer-gedreht': knuepfe(18, 38, (x, y) => baum(y, x)),
  'ufer-unten': knuepfe(38, 18, (x, y) => baum(x, 17 - y)),
  'ufer-links': knuepfe(18, 38, (x, y) => baum(y, 17 - x)),
  wasser: knuepfe(24, 12, welle),
  'wasser-laengs': knuepfe(12, 24, (x, y) => welle(y, x)),
  rand: knuepfe(28, 14, rosette),
  'rand-laengs': knuepfe(14, 28, (x, y) => rosette(y, x)),
} as const;
export type Bild = keyof typeof BILDER;
/** Kante eines Knotens in px */
export const KNOTEN = 4;
