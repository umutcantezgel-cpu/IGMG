import type { CuzStand } from '@/lib/hatim/dienst';

/**
 * Zeichen für den Stand eines Cüz in der Verwaltung: frei = leerer Umriss, übernommen = Schraffur, gelesen = volle
 * Fläche. Der frühere Ring der Website ist seit ADR 0055 die Sternwand (`HatimWand`).
 */
const STAND_KLASSE: Record<CuzStand, string> = {
  frei: 'fill-weiss stroke-rand',
  vergeben: 'stroke-gruen-700',
  gelesen: 'fill-gruen-700 stroke-gruen-700',
};

/** Schraffur für „übernommen“ (Muster statt nur Farbe, WCAG 1.4.1). */
function Schraffur({ id }: { id: string }) {
  return (
    <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" className="fill-gruen-50" />
      <line x1="1.5" y1="0" x2="1.5" y2="6" className="stroke-gruen-700" strokeWidth="2.5" />
    </pattern>
  );
}

/** Kleines Zeichen eines Stands für Legende und Cüz-Liste (Verwaltung). */
export function StandZeichen({ stand, kennung }: { stand: CuzStand; kennung: string }) {
  const muster = `hatim-legende-${kennung}`;
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0">
      {stand === 'vergeben' ? (
        <defs>
          <Schraffur id={muster} />
        </defs>
      ) : null}
      <rect
        x="2"
        y="2"
        width="16"
        height="16"
        rx="3"
        className={STAND_KLASSE[stand]}
        fill={stand === 'vergeben' ? `url(#${muster})` : undefined}
        strokeWidth="2"
      />
    </svg>
  );
}
