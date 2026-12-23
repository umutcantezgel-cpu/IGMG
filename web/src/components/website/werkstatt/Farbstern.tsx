import { klassen } from '@/lib/klassen';
import type { Glasur } from '@/lib/ornament/werkstatt';
import { stern } from '@/lib/ornament/stern';

const FARBSTERN = stern(8, 20, 15.3);
/** Glasuren, die auf hellem Grund eine dunkle Kante brauchen */
const HELL: readonly Glasur[] = ['papier', 'gold', 'tuerkis-hell'];

/** Farbe als Stern in einem Auswahlfeld (`group` am Label, davor ein `peer`-Feld); die gewählte liegt auf `grund`. */
export function Farbstern({ glasur, grund = 'group-has-checked:bg-tinte' }: { glasur: Glasur; grund?: string }) {
  return (
    <svg
      viewBox="-24 -24 48 48"
      aria-hidden="true"
      className={klassen(
        'size-14 rounded-pill p-1 outline-offset-2 transition-transform duration-(--dauer-geste) ease-eintritt peer-focus-visible:outline-3 motion-safe:group-hover:rotate-45 md:size-16',
        grund,
      )}
    >
      <g data-taglicht>
        <path
          d={FARBSTERN}
          className={HELL.includes(glasur) ? 'stroke-tinte' : 'stroke-papier'}
          strokeWidth={1.5}
          style={{ fill: `var(--color-${glasur})` }}
        />
      </g>
    </svg>
  );
}
