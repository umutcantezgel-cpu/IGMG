import { stern } from '@/lib/ornament/geometrie';

const BLATT = 360 / 30;

/**
 * Cüz-Rose nach den Randrosen osmanischer Handschriften (cüz gülü, ADR 0055): dreißig Blätter für die dreißig Teile, im
 * Uhrzeigersinn. Die gelesenen sind golden, das eigene ragt heraus. Dekorativ – Nummer und Umfang stehen im Text daneben.
 */
export function CuzRose({ nr, className = 'block h-auto w-full' }: { nr: number; className?: string }) {
  // Ein Blatt: schmaler Spitzbogen von der Mitte weg
  const blatt = (von: number, bis: number) => {
    const b = von * 0.09;
    return `M${-b} ${-von}C${-b * 1.9} ${-(von + (bis - von) * 0.55)} ${-b * 0.9} ${-(bis - 5)} 0 ${-bis}C${b * 0.9} ${-(bis - 5)} ${b * 1.9} ${-(von + (bis - von) * 0.55)} ${b} ${-von}z`;
  };
  return (
    <svg viewBox="-104 -104 208 208" aria-hidden="true" className={className}>
      {Array.from({ length: 30 }, (_, i) => {
        const n = i + 1;
        const art = n === nr ? 'fill-weiss' : n < nr ? 'fill-gold' : 'fill-tuerkis stroke-tuerkis-hell';
        return (
          <path
            key={n}
            d={n === nr ? blatt(50, 103) : blatt(50, 86)}
            transform={`rotate(${(i * BLATT).toFixed(0)})`}
            className={art}
            strokeWidth={0.6}
          />
        );
      })}
      <circle r={47} fill="none" strokeWidth={1.4} className="stroke-gold" />
      <path d={stern(8, 43, 33.5)} className="fill-gold" />
      <text textAnchor="middle" dominantBaseline="central" className="fill-tinte zeit text-36">
        {nr}
      </text>
    </svg>
  );
}
