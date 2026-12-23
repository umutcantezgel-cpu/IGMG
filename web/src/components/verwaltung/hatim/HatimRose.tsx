import type { CuzStand } from '@/lib/hatim/dienst';

/** Ein Blatt der Rose: Spitzbogen von der Mitte weg (wie `website/quran/CuzRose`) */
const BLATT = 'M-4.500-50C-9-71-4-91 0-98C4-91 9-71 4.500-50z';

/**
 * Rose aus dreißig Blättern, je Cüz eines (cüz gülü, ADR 0055): gelesen = golden, übernommen = nur der Umriss mit Ader, frei =
 * blass. In der Mitte steht, wie viele gelesen sind. Ohne `teile` füllen sich die Blätter der Reihe nach nach Anzahl.
 */
export function HatimRose({
  gelesen,
  vergeben,
  teile,
  className,
}: {
  gelesen: number;
  vergeben: number;
  teile?: readonly CuzStand[];
  className?: string;
}) {
  const stand = (i: number): CuzStand => teile?.[i] ?? (i < gelesen ? 'gelesen' : i < vergeben ? 'vergeben' : 'frei');
  return (
    <svg viewBox="-104 -104 208 208" aria-hidden className={className}>
      {Array.from({ length: 30 }, (_, i) => {
        const s = stand(i);
        return (
          <g key={i} transform={`rotate(${i * 12})`}>
            <path
              d={BLATT}
              className={
                s === 'gelesen'
                  ? 'fill-gold stroke-gold'
                  : s === 'vergeben'
                    ? 'fill-gruen-800 stroke-gold'
                    : 'fill-gruen-800 stroke-tuerkis-hell'
              }
              strokeWidth={1.4}
            />
            {s === 'vergeben' ? <path d="M0-56V-86" className="fill-none stroke-gold" strokeWidth={2.2} /> : null}
          </g>
        );
      })}
      <circle r={45} className="fill-none stroke-gold" strokeWidth={1.4} />
      <text textAnchor="middle" y={4} className="fill-weiss zeit" fontSize={44}>
        {gelesen}
      </text>
      <text textAnchor="middle" y={24} className="fill-gruen-100 zeit" fontSize={15}>
        / 30
      </text>
    </svg>
  );
}
