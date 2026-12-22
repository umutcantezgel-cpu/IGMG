import { kachel, type OrnamentArt } from '@/lib/ornament/geometrie';

/** Fläche füllendes Gitter aus einem Sternmuster (nur Linien, `currentColor`), rein dekorativ. */
export function Gitter({
  art,
  groesse = 120,
  winkel,
  strich = 1.5,
  className,
}: {
  art: OrnamentArt;
  /** Breite einer Kachel in px */
  groesse?: number;
  winkel?: number;
  strich?: number;
  className?: string;
}) {
  const k = kachel(art, groesse, winkel);
  const id = `gitter-${art}-${groesse}-${Math.round((winkel ?? 0) * 10)}-${String(strich).replace('.', '_')}`;
  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern id={id} width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse">
          <path d={k.linien} fill="none" stroke="currentColor" strokeWidth={strich} strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
