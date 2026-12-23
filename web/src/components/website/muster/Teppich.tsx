import type { ReactNode } from 'react';

/** Borte: Schäfte mit Pfeilköpfen und Flechtknoten wie in kufischer Zierschrift, Knoten für Knoten (ohne Bedeutung) */
const BORTE = [
  '....#...........#.......',
  '...###.........###......',
  '..#####.......#####.....',
  '.#######.....#######....',
  '....##.........##.......',
  '....##...###...##...###.',
  '....##..##.##..##..##.##',
  '....##.##...##.##.##...#',
  '....##..##.##..##..##.##',
  '....##...###...##...###.',
  '....##.........##.......',
  '....#############.......',
  '........................',
  '########################',
];
/** Feld: Achtecke mit Raute, Reihe um Reihe versetzt */
const FELD = [
  '.....######.....',
  '....#......#....',
  '...#........#...',
  '..#....##....#..',
  '.#....####....#.',
  '#....######....#',
  '#...####.###...#',
  '#....######....#',
  '.#....####....#.',
  '..#....##....#..',
  '...#........#...',
  '....#......#....',
  '.....######.....',
  '................',
];

/** Waagerechte Läufe eines Knotenbilds als ein Pfad */
function knoten(bild: readonly string[]): string {
  return bild.flatMap((zeile, y) => [...zeile.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join('');
}
const MUSTER = {
  borte: { d: knoten(BORTE), b: BORTE[0].length, h: BORTE.length },
  feld: { d: knoten(FELD), b: FELD[0].length, h: FELD.length },
};

function Knotenflaeche({ art, id, knoten: k, className }: { art: keyof typeof MUSTER; id: string; knoten: number; className: string }) {
  const m = MUSTER[art];
  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern id={id} width={m.b * k} height={m.h * k * (art === 'feld' ? 2 : 1)} patternUnits="userSpaceOnUse">
          <path d={m.d} transform={`scale(${k})`} fill="currentColor" shapeRendering="crispEdges" />
          {art === 'feld'
            ? [-0.5, 0.5].map((x) => (
                <path
                  key={x}
                  d={m.d}
                  transform={`translate(${m.b * k * x} ${m.h * k}) scale(${k})`}
                  fill="currentColor"
                  shapeRendering="crispEdges"
                />
              ))
            : null}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

function Fransen({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={className}
      style={{ background: 'repeating-linear-gradient(to bottom, var(--color-gold) 0 3px, transparent 3px 8px)' }}
    />
  );
}

/**
 * Knüpfteppich nach dem Vorbild der seldschukischen Teppiche aus Konya (ADR 0055): große Borte, kleines gereihtes Feld.
 * Beim Rollen wird er ausgerollt (`teppich-rollt`, globals.css); ohne Rollsteuerung liegt er da.
 */
export function Teppich({ children }: { children: ReactNode }) {
  return (
    <div className="teppich-rollt relative px-3 md:px-8">
      <Fransen className="absolute inset-y-2 left-0 w-3 md:w-8" />
      <Fransen className="absolute inset-y-2 right-0 w-3 md:w-8" />
      <div className="relative isolate overflow-clip rounded-sm bg-koralle p-14 max-md:px-0 md:p-28">
        <Knotenflaeche
          art="borte"
          id="borte-oben"
          knoten={6}
          className="absolute inset-x-0 top-0 -z-10 h-21 w-full text-gold max-md:w-[167%] max-md:origin-top-left max-md:scale-60"
        />
        <Knotenflaeche
          art="borte"
          id="borte-unten"
          knoten={6}
          className="absolute inset-x-0 bottom-0 -z-10 h-21 w-full text-gold max-md:w-[167%] max-md:origin-bottom-left max-md:scale-60"
        />
        <div className="relative isolate overflow-clip bg-zypresse p-4 md:p-12">
          <Knotenflaeche art="feld" id="teppich-feld" knoten={5} className="absolute inset-0 -z-10 size-full text-zypresse" />
          <div className="bg-papier px-5 py-8 md:max-w-2xl md:px-12 md:py-14">{children}</div>
        </div>
      </div>
    </div>
  );
}
