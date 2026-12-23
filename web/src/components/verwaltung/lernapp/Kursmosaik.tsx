import type { Status } from '@/lib/lernapp/freigabe';
import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

const FELD = 28;
const STEIN = stern(8, 13, 13 * 0.7654);
const KERN = stern(8, 6, 6 * 0.7654);

/** Stein je Status: Farbe und Form zusammen, damit er auch ohne Farbe zu unterscheiden ist */
const ART: Record<Status, { stein: string; kern: string | null }> = {
  veroeffentlicht: { stein: 'fill-gruen-700', kern: 'fill-gold' },
  automatisch_geprueft: { stein: 'fill-weiss stroke-kobalt', kern: 'fill-kobalt' },
  entwurf: { stein: 'fill-weiss stroke-rand', kern: null },
  gesperrt: { stein: 'fill-koralle', kern: null },
};

/** Ein Stein (Legende und Zeichen vor einer Einheit) */
export function Stein({ status, className }: { status: Status; className?: string }) {
  const { stein, kern } = ART[status];
  return (
    <svg viewBox="-14 -14 28 28" aria-hidden className={cn('size-7 shrink-0', className)}>
      <path d={STEIN} strokeWidth={2} className={stein} />
      {kern ? <path d={KERN} className={kern} /> : null}
    </svg>
  );
}

/** Eine Stufe als Reihe von Steinen, je Einheit einer – der Weg der Lernenden, wie weit er schon gelegt ist. Dekorativ. */
export function Steinreihe({ status, className }: { status: Status[]; className?: string }) {
  const spalten = 12;
  const reihen = Math.max(1, Math.ceil(status.length / spalten));
  return (
    <svg
      viewBox={`0 0 ${spalten * FELD} ${reihen * FELD}`}
      preserveAspectRatio="xMinYMid meet"
      aria-hidden
      className={cn('w-full max-w-120', className)}
    >
      {status.map((s, i) => (
        <g key={i} transform={`translate(${((i % spalten) + 0.5) * FELD} ${(Math.floor(i / spalten) + 0.5) * FELD})`}>
          <path d={STEIN} strokeWidth={2} className={ART[s].stein} />
          {ART[s].kern ? <path d={KERN} className={ART[s].kern} /> : null}
        </g>
      ))}
    </svg>
  );
}
