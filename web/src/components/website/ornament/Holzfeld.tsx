import { kachel } from '@/lib/ornament/geometrie';

/** Töne der Holzstücke: Hauptstern, zweite und dritte Form */
const STUECKE = ['var(--color-koralle)', 'var(--color-tuerkis)', 'var(--color-gruen-700)'];

/**
 * Türfeld nach Kündekâri (ADR 0055): farbige Holzstücke, dazwischen Leisten mit dunkler Nut und goldenem Steg. Licht und Schatten der Leisten kommen
 * von dort, wo die Sonne gerade steht (`relief-licht`, `relief-schatten`). Dekorativ.
 * `id` eindeutig je Seite (Muster-Kennung im SVG).
 */
export function Holzfeld({ id, groesse = 260, className }: { id: string; groesse?: number; className?: string }) {
  const k = kachel('tuer72', groesse);
  const nut = groesse / 20;
  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <path id={`${id}-l`} d={k.linien} />
        <pattern id={id} width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse">
          <rect width={k.breite} height={k.hoehe} className="fill-gruen-800" />
          {k.flaechen.map((d, i) => (
            <path key={i} d={d} style={{ fill: STUECKE[Math.min(i, 2)] }} />
          ))}
          <g fill="none" strokeLinejoin="round">
            <use href={`#${id}-l`} strokeWidth={nut} className="relief-schatten stroke-gruen-950/50" />
            <use href={`#${id}-l`} strokeWidth={nut * 0.8} className="stroke-gruen-950" />
            <use href={`#${id}-l`} strokeWidth={nut * 0.5} className="stroke-gold-tief" />
            <use href={`#${id}-l`} strokeWidth={nut * 0.36} className="relief-licht stroke-gold" />
            <use href={`#${id}-l`} strokeWidth={nut * 0.1} className="relief-glanz stroke-lampe" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
