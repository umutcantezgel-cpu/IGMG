import { kachel, stern, sternvieleck, WINKEL, zufall, type OrnamentArt } from '@/lib/ornament/geometrie';

/** Glasuren einer Fliese: Grund, großer Stern, kleine Formen, mittlere Formen, Fuge (Werte = Tokens aus globals.css). */
type Glasur = readonly [grund: string, gross: string, klein: string, mittel: string, fuge: string];
const G = {
  tiefgruen: 'var(--color-gruen-950)',
  gruen: 'var(--color-gruen-700)',
  mint: 'var(--color-gruen-100)',
  tuerkis: 'var(--color-tuerkis)',
  himmel: 'var(--color-tuerkis-hell)',
  kobalt: 'var(--color-kobalt)',
  koralle: 'var(--color-koralle)',
  gold: 'var(--color-gold)',
  glasur: 'var(--color-papier)',
} as const;

/** Farbfamilien; je Familie mehrere Brände, damit Nachbarn verschieden sind und trotzdem zusammengehören. */
const TOENE = {
  gruen: [
    [G.tiefgruen, G.himmel, G.gold, G.gruen, G.glasur],
    [G.gruen, G.glasur, G.gold, G.tiefgruen, G.mint],
    [G.mint, G.gruen, G.koralle, G.tuerkis, G.glasur],
  ],
  tuerkis: [
    [G.tuerkis, G.glasur, G.kobalt, G.himmel, G.glasur],
    [G.himmel, G.kobalt, G.glasur, G.tuerkis, G.glasur],
    [G.kobalt, G.himmel, G.glasur, G.tuerkis, G.glasur],
  ],
  kobalt: [
    [G.kobalt, G.glasur, G.koralle, G.himmel, G.glasur],
    [G.glasur, G.kobalt, G.koralle, G.himmel, G.kobalt],
    [G.kobalt, G.gold, G.himmel, G.tuerkis, G.glasur],
  ],
  koralle: [
    [G.koralle, G.glasur, G.kobalt, G.gold, G.glasur],
    [G.glasur, G.koralle, G.kobalt, G.gruen, G.koralle],
    [G.koralle, G.gold, G.glasur, G.tiefgruen, G.glasur],
  ],
  nacht: [
    [G.tiefgruen, G.gold, G.tuerkis, G.gruen, G.gold],
    [G.tiefgruen, G.glasur, G.gold, G.tuerkis, G.himmel],
  ],
  kt: [
    ['var(--color-org-kt)', G.glasur, G.gold, G.himmel, G.glasur],
    ['var(--color-org-kt-toenung)', 'var(--color-org-kt)', G.gold, G.tuerkis, G.glasur],
  ],
  kgt: [
    ['var(--color-org-kgt)', G.glasur, G.gold, G.himmel, G.glasur],
    ['var(--color-org-kgt-toenung)', 'var(--color-org-kgt)', G.gold, G.tuerkis, G.glasur],
  ],
  gt: [
    ['var(--color-org-gt-text)', G.himmel, G.gold, G.glasur, G.glasur],
    [G.himmel, 'var(--color-org-gt-text)', G.glasur, G.gold, G.glasur],
  ],
} satisfies Record<string, readonly Glasur[]>;
export type FliesenTon = keyof typeof TOENE | 'bunt';

const ARTEN: readonly OrnamentArt[] = ['acht', 'zwoelf', 'zwoelfDicht', 'sechs', 'acht', 'zwoelf'];
const FREI = ['gruen', 'tuerkis', 'kobalt', 'koralle', 'nacht'] as const;

/**
 * Fliese statt Foto (ADR 0055): aus einer Kennung (Adresse des Beitrags, Name der Station) entsteht immer dieselbe
 * glasierte Fliese – Muster, Winkel, Maßstab, Glasur und Ausschnitt kommen aus einem festen Zufall. So hat jeder Inhalt
 * ohne Foto ein eigenes, wiedererkennbares Bild, ohne etwas vorzutäuschen. Dekorativ (`aria-hidden`).
 */
export function Fliese({ kennung, ton = 'bunt', className }: { kennung: string; ton?: FliesenTon; className?: string }) {
  const z = zufall(kennung);
  const waehle = <T,>(l: readonly T[]): T => l[Math.floor(z() * l.length)] as T;
  const id = `f${Math.floor(z() * 1e9).toString(36)}`;
  const art = waehle(ARTEN);
  const [grund, gross, klein, mittel, fuge] = waehle<Glasur>(TOENE[ton === 'bunt' ? waehle(FREI) : ton]);
  const [schmal, , weit] = WINKEL[art];
  const winkel = Math.round(schmal + (weit - schmal) * z());
  const breite = Math.round((art === 'zwoelf' ? 190 : art === 'zwoelfDicht' ? 150 : art === 'sechs' ? 96 : 104) * (0.85 + z() * 0.9));
  const k = kachel(art, breite, winkel);
  const dreh = waehle([0, 0, 15, 30, 45]);
  // Jede dritte Fliese trägt eine große Rosette – der Blickfang der Reihe
  const rosette = z() < 0.36 ? { zacken: waehle([8, 12, 16] as const), x: 120 + z() * 160, y: 90 + z() * 120, r: 78 + z() * 46 } : null;
  return (
    <svg aria-hidden="true" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <pattern
          id={id}
          width={k.breite}
          height={k.hoehe}
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${Math.round(z() * 100)} ${Math.round(z() * 100)}) rotate(${dreh})`}
        >
          <rect width={k.breite + 1} height={k.hoehe + 1} fill={grund} />
          {k.sterne.mittel ? <path d={k.sterne.mittel} fill={mittel} /> : null}
          {k.sterne.klein ? <path d={k.sterne.klein} fill={klein} /> : null}
          <path d={k.sterne.gross} fill={gross} />
          <path d={k.linien} fill="none" stroke={fuge} strokeWidth={2.5} strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width="400" height="300" fill={`url(#${id})`} />
      {rosette ? (
        <g transform={`translate(${rosette.x.toFixed(0)} ${rosette.y.toFixed(0)})`}>
          <circle r={rosette.r * 1.12} fill={fuge} />
          <circle r={rosette.r * 1.06} fill={grund} />
          <path d={stern(rosette.zacken, rosette.r, rosette.r * 0.64)} fill={gross} />
          <path d={sternvieleck(rosette.zacken, Math.floor(rosette.zacken / 2) - 1, rosette.r)} fill="none" stroke={fuge} strokeWidth={2} />
          <path d={stern(rosette.zacken, rosette.r * 0.42, rosette.r * 0.27)} fill={klein} stroke={fuge} strokeWidth={2} />
        </g>
      ) : null}
    </svg>
  );
}
