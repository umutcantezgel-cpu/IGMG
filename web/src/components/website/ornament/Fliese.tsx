import { flechtband, kachel, stern, VORLAGEN, zufall, type OrnamentArt } from '@/lib/ornament/geometrie';

/** Glasuren einer Fliese (Werte = Tokens aus globals.css): Grund, Hauptstern, zweite und dritte Form. */
type Glasur = readonly [grund: string, haupt: string, zweit: string, akzent: string];
const G = {
  tiefgruen: 'var(--color-gruen-950)',
  gruen: 'var(--color-gruen-700)',
  mint: 'var(--color-gruen-100)',
  zypresse: 'var(--color-zypresse)',
  salbei: 'var(--color-salbei)',
  minze: 'var(--color-minze)',
  himmel: 'var(--color-tuerkis-hell)',
  kobalt: 'var(--color-kobalt)',
  koralle: 'var(--color-koralle)',
  gold: 'var(--color-gold)',
  glasur: 'var(--color-papier)',
} as const;

/**
 * Farbfamilien: Die Rubrik bestimmt die Familie, die Kennung nur den Brand (ADR 0055). Grund und Hauptstern nie in
 * Papierweiß – sonst löst sich die Fliese in der Seite auf.
 */
const TOENE = {
  gruen: [
    [G.gruen, G.tiefgruen, G.himmel, G.gold],
    [G.tiefgruen, G.gruen, G.gold, G.glasur],
    [G.mint, G.gruen, G.salbei, G.gold],
  ],
  salbei: [
    [G.salbei, G.zypresse, G.minze, G.gold],
    [G.minze, G.salbei, G.kobalt, G.glasur],
    [G.zypresse, G.salbei, G.minze, G.glasur],
  ],
  zypresse: [
    [G.zypresse, G.minze, G.glasur, G.kobalt],
    [G.minze, G.zypresse, G.glasur, G.gold],
    [G.zypresse, G.salbei, G.gold, G.himmel],
  ],
  koralle: [
    [G.koralle, G.gold, G.glasur, G.tiefgruen],
    [G.gold, G.koralle, G.glasur, G.zypresse],
    [G.zypresse, G.koralle, G.minze, G.glasur],
  ],
  nacht: [
    [G.tiefgruen, G.gold, G.salbei, G.glasur],
    [G.tiefgruen, G.salbei, G.gold, G.himmel],
  ],
  kt: [
    ['var(--color-org-kt)', G.himmel, G.gold, G.glasur],
    ['var(--color-org-kt-toenung)', 'var(--color-org-kt)', G.salbei, G.gold],
  ],
  kgt: [
    ['var(--color-org-kgt)', G.gold, G.glasur, G.himmel],
    ['var(--color-org-kgt-toenung)', 'var(--color-org-kgt)', G.gold, G.salbei],
  ],
  gt: [
    ['var(--color-org-gt-text)', G.himmel, G.gold, G.glasur],
    [G.himmel, 'var(--color-org-gt-text)', G.glasur, G.gold],
  ],
} satisfies Record<string, readonly Glasur[]>;
export type FliesenTon = keyof typeof TOENE | 'bunt';

const ARTEN = [
  'acht',
  'feld36',
  'feld54',
  'quadrat10',
  'kranz36',
  'tuer72',
  'zwoelf3',
  'zwoelf34',
] as const satisfies readonly OrnamentArt[];
const FREI = ['gruen', 'salbei', 'zypresse', 'koralle', 'nacht'] as const;
/** Blickpunkt: Hier liegt immer die Mitte eines Hauptsterns (Anteil der Bildfläche). */
const BLICK = [
  [0.5, 0.5],
  [0.7, 0.42],
  [0.3, 0.58],
] as const;

/**
 * Fliese statt Foto (ADR 0055): aus einer Kennung (Adresse des Beitrags, Name der Station) entsteht immer dieselbe Fliese.
 * Ausführungen wie im Handwerk: „cini“ (glasierte Stücke mit weißer Fuge), „gecme“ (Flechtband) und „tezhip“ (feine
 * Goldlinie). Erhabene Fugen und Bänder werfen ihren Schatten
 * dorthin, wo die Sonne gerade nicht steht (`relief-schatten`). So hat jeder Inhalt ohne Foto ein eigenes, wiedererkennbares Bild, ohne etwas vorzutäuschen. Dekorativ.
 */
export function Fliese({
  kennung,
  ton = 'bunt',
  ausschnitt,
  className,
}: {
  kennung: string;
  ton?: FliesenTon;
  /** Breite des Ausschnitts (Zeichenfläche 400 × 300), Hauptstern mittig: für Hochformate, z. B. Vorschaubilder */
  ausschnitt?: number;
  className?: string;
}) {
  const z = zufall(kennung);
  const waehle = <T,>(l: readonly T[]): T => l[Math.floor(z() * l.length)] as T;
  const id = `f${Math.floor(z() * 1e9).toString(36)}`;
  const art = waehle(ARTEN);
  const v = VORLAGEN[art];
  const [grund, haupt, zweit, akzent] = waehle<Glasur>(TOENE[ton === 'bunt' ? waehle(FREI) : ton]);
  const ausfuehrung = waehle(['cini', 'cini', 'cini', 'gecme', 'tezhip'] as const);
  const winkel = waehle(v.winkel);
  const [fx, fy] = waehle(BLICK).map((x, i) => x * [400, 300][i]);
  // Durchmesser des Hauptsterns als Anteil der Höhe → Breite der Kachel
  const inkreis = 0.5 / Math.tan(Math.PI / v.zacken);
  const s = (waehle([0.44, 0.58, 0.74]) * 300) / (2 * inkreis);
  const r = inkreis * s;
  const band = Math.max(6, s * 0.17);
  const k = ausfuehrung === 'gecme' ? flechtband(art, v.w * s, band) : kachel(art, v.w * s, winkel);
  const kerbe = innenradius(v.zacken, ausfuehrung === 'gecme' ? Math.min(...v.winkel) : winkel);
  const stufe = (q: number) => stern(v.zacken, r * q, r * q * kerbe, 0);
  return (
    <svg
      aria-hidden="true"
      viewBox={ausschnitt ? `${Math.min(400 - ausschnitt, Math.max(0, fx - ausschnitt / 2))} 0 ${ausschnitt} 300` : '0 0 400 300'}
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <defs>
        <path id={`${id}l`} d={k.linien} />
        <pattern
          id={id}
          width={k.breite}
          height={k.hoehe}
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${fx.toFixed(0)} ${fy.toFixed(0)})`}
        >
          {ausfuehrung === 'cini' ? (
            <>
              {k.flaechen.map((d, i) => (
                <path key={i} d={d} fill={[haupt, zweit, akzent][Math.min(i, 2)]} />
              ))}
              <g fill="none" strokeLinejoin="round">
                <use href={`#${id}l`} strokeWidth={5} className="relief-schatten stroke-gruen-950/35" />
                <use href={`#${id}l`} strokeWidth={2.4} stroke={G.glasur} />
              </g>
            </>
          ) : ausfuehrung === 'gecme' ? (
            <g fill="none" strokeLinejoin="round">
              <use href={`#${id}l`} strokeWidth={band} className="relief-schatten stroke-gruen-950/40" />
              <use href={`#${id}l`} strokeWidth={band} stroke={grund === G.tiefgruen ? G.gruen : G.tiefgruen} />
              <use href={`#${id}l`} strokeWidth={band * 0.56} stroke={grund === G.gold || grund === G.mint ? haupt : G.gold} />
              <use href={`#${id}l`} strokeWidth={band * 0.12} className="relief-glanz stroke-weiss/70" />
            </g>
          ) : (
            <use
              href={`#${id}l`}
              fill="none"
              stroke={grund === G.gold || grund === G.mint ? haupt : G.gold}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
          )}
        </pattern>
      </defs>
      <rect width="400" height="300" fill={grund} />
      <rect width="400" height="300" fill={`url(#${id})`} />
      {/* Stern im Stern: Blickpunkt genau auf einem Hauptstern des Musters */}
      <g transform={`translate(${fx.toFixed(0)} ${fy.toFixed(0)})`}>
        <path d={stufe(ausfuehrung === 'cini' ? 0.8 : 0.96)} fill={ausfuehrung === 'cini' ? G.glasur : haupt} />
        <path
          d={stufe(ausfuehrung === 'cini' ? 0.72 : 0.8)}
          fill={ausfuehrung === 'cini' ? grund : haupt}
          stroke={G.glasur}
          strokeWidth={ausfuehrung === 'cini' ? 0 : 2}
        />
        <path d={stufe(0.42)} fill={ausfuehrung === 'cini' ? (akzent === G.glasur ? zweit : akzent) : G.glasur} />
      </g>
    </svg>
  );
}

/** Verhältnis Innen- zu Außenradius des Sterns, den der Kontaktwinkel im regelmäßigen n-Eck zeichnet. */
function innenradius(n: number, winkel: number): number {
  const a = Math.PI / n;
  const t = Math.PI / 2 - (winkel * Math.PI) / 180;
  // Dreieck Mitte – Kantenmitte – Knick: Winkel an der Mitte a, an der Kantenmitte t
  return Math.sin(t) / Math.sin(Math.PI - a - t);
}
