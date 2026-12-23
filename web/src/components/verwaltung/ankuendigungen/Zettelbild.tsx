import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';
import type { Prioritaet } from '@/lib/validierung/ankuendigung';

const NAGEL = { hoch: 'fill-koralle', mittel: 'fill-gold', niedrig: 'fill-salbei' } as const satisfies Record<Prioritaet, string>;
const STERN = stern(8, 11, 11 * 0.7654);

/**
 * Bild einer Listenzeile: der Zettel vom Anschlagbrett darüber, mit einem Nagel in der Farbe der Priorität (das Wort steht in der
 * Zeile). Entwürfe, Abgelaufenes und der Papierkorb treten zurück (`blass`). Dekorativ.
 */
export function Zettelbild({ kennung, prioritaet, blass = false }: { kennung: string; prioritaet: Prioritaet; blass?: boolean }) {
  // Jeder Zettel hängt ein wenig anders, aber immer gleich
  const neigung = ((kennung.charCodeAt(0) + kennung.charCodeAt(kennung.length - 1)) % 7) - 3;
  return (
    <svg
      viewBox="0 0 80 80"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
      className={cn('absolute inset-0 size-full bg-gruen-950', blass && 'opacity-45 grayscale')}
    >
      <g transform={`rotate(${neigung} 40 20)`}>
        <path d="M16 20h50v48H16z" className="fill-zypresse" />
        <path d="M14 18h50v48H14z" className="fill-weiss" />
        <path d="M22 37h34M22 46h34M22 55h20" className="fill-none stroke-salbei" strokeWidth="4" />
        <path d={STERN} transform="translate(39 18)" className={NAGEL[prioritaet]} />
      </g>
    </svg>
  );
}
