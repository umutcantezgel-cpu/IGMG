import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';

/** Poststempel mit dem Ort und dem Gründungsjahr der Gemeinde; `id` für die Bahn der Schrift, je Seite eindeutig; `rund`: nur der Ring, damit das Wort darunter lesbar bleibt */
export function Stempel({ id, rund = false, className }: { id: string; rund?: boolean; className?: string }) {
  return (
    <svg viewBox={rund ? '182 2 146 146' : '0 0 330 150'} aria-hidden className={cn('text-gruen-950/90', className)}>
      <g fill="none" stroke="currentColor" strokeWidth={4}>
        <circle cx={255} cy={75} r={70} />
        <circle cx={255} cy={75} r={45} strokeWidth={2.5} />
        {/* Nur wo neben der Marke Platz ist, sonst liefen die Wellen durch die Anschrift */}
        {(rund ? [] : [0, 1, 2, 3, 4]).map((i) => (
          <path key={i} className="@max-[66rem]:hidden" d={`M4 ${31 + i * 22}q22-13 44 0t44 0t44 0t${i % 4 ? 44 : 58} 0`} />
        ))}
      </g>
      {rund ? null : <path d={stern(8, 30, 22)} transform="translate(255 75)" fill="currentColor" />}
      <path id={id} d="M255 129a54 54 0 1 1 .1 0" fill="none" />
      <text className="fill-current font-display text-18 font-bold">
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle" textLength={250}>
          WETZLAR ✦ 1978
        </textPath>
      </text>
    </svg>
  );
}
