import type { Status } from '@/lib/lernapp/freigabe';
import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

const FELD = 28;
const STEIN = stern(8, 13, 13 * 0.7654);
const KERN = stern(8, 6, 6 * 0.7654);
const RING = stern(8, 7.5, 7.5 * 0.7654);
const PUNKT = stern(8, 4.75, 4.75 * 0.7654);

/** Stein je Status: Farbe und Form zusammen, damit er auch ohne Farbe zu unterscheiden ist */
const ART: Record<Status, { stein: string; ring?: string; kern?: string }> = {
  veroeffentlicht: { stein: 'fill-gruen-800', kern: 'fill-gold' },
  automatisch_geprueft: { stein: 'fill-salbei', ring: 'fill-weiss', kern: 'fill-kobalt' },
  entwurf: { stein: 'fill-weiss stroke-rand' },
  gesperrt: { stein: 'fill-koralle' },
};

/** Ein Stein ohne Fassung: Stern, dazu je Status ein weißer Ring und ein Kern */
function Sternstein({ status }: { status: Status }) {
  const { stein, ring, kern } = ART[status];
  return (
    <>
      <path d={STEIN} strokeWidth={2} className={stein} />
      {ring ? <path d={RING} className={ring} /> : null}
      {kern ? <path d={ring ? PUNKT : KERN} className={kern} /> : null}
    </>
  );
}

/** Ein Stein (Legende und Zeichen vor einer Einheit) */
export function Stein({ status, className }: { status: Status; className?: string }) {
  return (
    <svg viewBox="-14 -14 28 28" aria-hidden className={cn('size-7 shrink-0', className)}>
      <Sternstein status={status} />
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
          <Sternstein status={s} />
        </g>
      ))}
    </svg>
  );
}
