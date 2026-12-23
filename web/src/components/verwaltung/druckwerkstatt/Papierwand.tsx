import type { Glasur } from '@/lib/aushang/angaben';
import { hankin, pfad, type Punkt, stern, VORLAGEN, zufall } from '@/lib/ornament/geometrie';

const f = (name: string) => `var(--color-${name})`;
/** Brand je Glasur: Grund, zwei Sterne im Wechsel (nie in Papierweiß, sonst verliert die Kante ihre Zacken), Zwischenfeld, Kern */
type Brand = readonly [grund: string, stern: string, wechsel: string, feld: string, kern: string];
const BRAND: Record<Glasur, readonly Brand[]> = {
  kobalt: [
    ['kobalt', 'tuerkis-hell', 'tuerkis-hell', 'gold', 'koralle'],
    ['kobalt', 'gold', 'tuerkis-hell', 'papier', 'kobalt'],
    ['kobalt', 'tuerkis', 'tuerkis', 'gold', 'papier'],
  ],
  tuerkis: [
    ['tuerkis', 'kobalt', 'kobalt', 'tuerkis-hell', 'gold'],
    ['tuerkis', 'tuerkis-hell', 'kobalt', 'gold', 'papier'],
    ['tuerkis', 'gold', 'gold', 'papier', 'tuerkis'],
  ],
  koralle: [
    ['koralle', 'gold', 'gold', 'papier', 'kobalt'],
    ['koralle', 'kobalt', 'gold', 'tuerkis-hell', 'papier'],
    ['koralle', 'tuerkis-hell', 'tuerkis-hell', 'gold', 'koralle'],
  ],
  nacht: [
    ['gruen-950', 'gold', 'gold', 'tuerkis', 'papier'],
    ['gruen-950', 'gruen-700', 'gold', 'tuerkis-hell', 'papier'],
    ['gruen-950', 'tuerkis', 'tuerkis', 'gold', 'gruen-950'],
  ],
  gold: [
    ['gold', 'kobalt', 'kobalt', 'papier', 'gold'],
    ['gold', 'koralle', 'kobalt', 'papier', 'gold'],
    ['gold', 'tuerkis', 'tuerkis', 'papier', 'koralle'],
  ],
  himmel: [
    ['tuerkis-hell', 'kobalt', 'kobalt', 'papier', 'gold'],
    ['tuerkis-hell', 'tuerkis', 'kobalt', 'gold', 'papier'],
    ['tuerkis-hell', 'koralle', 'koralle', 'papier', 'gold'],
  ],
};

/** Zeichnung in Zehntelmillimetern, damit die Rundung im Pfad fein genug für den Druck bleibt */
const Z = 10;
const EINHEIT = VORLAGEN.acht.w;
const zug = (vieleck: Punkt[], breite: number, winkel: number) =>
  hankin(vieleck, winkel)
    .map((z) => pfad(z.map((p): Punkt => [(p[0] * breite) / EINHEIT, (p[1] * breite) / EINHEIT])))
    .join('');

/**
 * Sternwand fürs Papier (ADR 0055): Achtstern und Quadrat wie in `ornament/geometrie`, aber jeder Stern einzeln gesetzt statt
 * als Füllmuster – so bleiben die Linien im PDF scharf, und die Wand kann an einer Seite mit ganzen Sternen enden (`kante`).
 * `linien`: nur Umrisse, für wenig Tinte und zum Ausmalen. Dekorativ.
 */
export function Papierwand({
  breite: b,
  hoehe: h,
  kachel: k,
  ursprung = [0, 0],
  glasur,
  kennung = '',
  kante,
  linien = false,
  kern = true,
  className,
}: {
  /** Maße in mm */
  breite: number;
  hoehe: number;
  /** Abstand zweier Sterne in mm */
  kachel: number;
  /** Mitte eines Sterns in mm */
  ursprung?: readonly [number, number];
  glasur: Glasur;
  /** Bestimmt Brand und Winkel; ohne Kennung der erste Brand */
  kennung?: string;
  /** Seite, an der die Wand mit Sternspitzen endet; der Grund weicht dort um einen halben Stern zurück */
  kante?: 'links' | 'rechts' | 'unten' | 'oben';
  linien?: boolean;
  kern?: boolean;
  className?: string;
}) {
  const z = zufall(kennung);
  const waehle = <T,>(l: readonly T[]) => (kennung ? l[Math.floor(z() * l.length)] : l[0]) as T;
  const [grund, haupt, wechsel, feld, mitte] = waehle(BRAND[glasur]);
  const winkel = waehle([67.5, 60, 72] as const);
  const schach = waehle([true, false] as const);
  const kehrt = waehle([false, true] as const);
  const r = k / 2;
  const links = kante === 'links' ? r : 0;
  const rechts = kante === 'rechts' ? b - r : b;
  const oben = kante === 'oben' ? r : 0;
  const unten = kante === 'unten' ? h - r : h;
  const [ox, oy] = [
    kante === 'links' ? r : kante === 'rechts' ? b - r : ursprung[0],
    kante === 'oben' ? r : kante === 'unten' ? h - r : ursprung[1],
  ];
  /** Alle Gitterplätze, deren Form in die Fläche ragt; an der Kante nur bis zur Grundlinie */
  const plaetze = (versatz: number) => {
    const reihe = (o: number, von: number, bis: number, a: boolean, e: boolean) => {
      const aus: number[] = [];
      for (let i = Math.floor((von - r - o) / k) - 1; ; i++) {
        const x = o + (i + versatz) * k;
        if (x > bis + (e ? 0.01 : r)) break;
        if (x >= von - (a ? 0.01 : r)) aus.push(i);
      }
      return aus;
    };
    return reihe(oy, oben, unten, kante === 'oben', kante === 'unten').flatMap((j) =>
      reihe(ox, links, rechts, kante === 'links', kante === 'rechts').map((i) => ({ i, j })),
    );
  };
  const [acht, vier] = VORLAGEN.acht.polys;
  const sternform = zug(acht.p, k * Z, winkel);
  const feldform = zug(
    vier.p.map((p): Punkt => [p[0] - EINHEIT / 2, p[1] - EINHEIT / 2]),
    k * Z,
    winkel,
  );
  const strich = Math.max(3, k * Z * 0.022);
  const kerbe = 0.7654;
  const farbe = (name: string) => (linien ? 'none' : f(name));
  const umriss = linien ? { stroke: f('tinte'), strokeWidth: Math.max(2.5, strich * 0.7) } : { stroke: f('papier'), strokeWidth: strich };
  return (
    <svg viewBox={`0 0 ${b * Z} ${h * Z}`} aria-hidden="true" className={className} strokeLinejoin="round">
      <rect x={links * Z} y={oben * Z} width={(rechts - links) * Z} height={(unten - oben) * Z} fill={farbe(grund)} />
      <g {...umriss}>
        {plaetze(0.5).map(({ i, j }) => (
          <path key={`f${i}|${j}`} d={feldform} transform={ort(ox + (i + 0.5) * k, oy + (j + 0.5) * k)} fill={farbe(feld)} />
        ))}
        {plaetze(0).map(({ i, j }) => (
          <path
            key={`s${i}|${j}`}
            d={sternform}
            transform={ort(ox + i * k, oy + j * k)}
            fill={farbe(schach && ((i + j) % 2 !== 0) !== kehrt ? wechsel : haupt)}
          />
        ))}
        {kern
          ? plaetze(0).map(({ i, j }) => (
              <path
                key={`k${i}|${j}`}
                d={stern(8, r * Z * 0.44, r * Z * 0.44 * kerbe)}
                transform={ort(ox + i * k, oy + j * k)}
                fill={farbe(mitte)}
                stroke={linien ? undefined : 'none'}
              />
            ))
          : null}
      </g>
    </svg>
  );
}

const ort = (x: number, y: number) => `translate(${(x * Z).toFixed(1)} ${(y * Z).toFixed(1)})`;
