import { kachel } from '@/lib/ornament/geometrie';

/** Töne der Holzstücke: Hauptstern, zweite und dritte Form */
const STUECKE = ['var(--color-koralle)', 'var(--color-tuerkis)', 'var(--color-gruen-700)'];

/**
 * Türfeld nach Kündekâri (ADR 0055): farbige Holzstücke, dazwischen Leisten mit dunkler Nut und goldenem Steg. Dekorativ.
 * `id` eindeutig je Seite (Muster-Kennung im SVG).
 */
export function Holzfeld({ id, groesse = 260, className }: { id: string; groesse?: number; className?: string }) {
  const k = kachel('tuer72', groesse);
  const nut = groesse / 20;
  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern id={id} width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse">
          {k.flaechen.map((d, i) => (
            <path key={i} d={d} style={{ fill: STUECKE[Math.min(i, 2)] }} />
          ))}
          <g fill="none" strokeLinejoin="round">
            <path d={k.linien} strokeWidth={nut} className="stroke-gruen-950" />
            <path d={k.linien} strokeWidth={nut * 0.38} className="stroke-gold" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
