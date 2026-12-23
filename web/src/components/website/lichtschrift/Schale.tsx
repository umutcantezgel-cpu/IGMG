import '@/app/gestaltung/lichtschrift.css';
import { schalenschrift } from '@/lib/ornament/schale';

/**
 * Schriftschale von oben als SVG-Gruppe um den Ursprung: weißer Grund, der Gruß am Rand, in der Mitte nur ein Punkt
 * (Vorbild: samanidische Schalen, 10. Jahrhundert). Farben als Variablen im `style`, damit ein gespeichertes Bild sie
 * auflösen kann; die Buchstaben stehen einzeln, so schreibt `alsBild` sie auf der Leinwand an dieselbe Stelle.
 */
export function Schale({ id, text, r }: { id: string; /** schon durch `lesbar` gegangen */ text: string; r: number }) {
  const grund = r * 0.665;
  const s = schalenschrift(text, grund, r * 0.23);
  return (
    <g data-taglicht>
      <defs>
        <radialGradient id={`${id}-schatten`}>
          <stop offset="0.8" stopOpacity="0.42" />
          <stop offset="1" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-glasur`}>
          <stop offset="0" style={{ stopColor: 'var(--color-weiss)' }} />
          <stop offset="0.36" style={{ stopColor: 'var(--color-papier)' }} />
          <stop offset="0.56" style={{ stopColor: 'var(--color-sand)' }} />
          <stop offset="0.62" style={{ stopColor: 'var(--color-papier)' }} />
          <stop offset="0.96" style={{ stopColor: 'var(--color-weiss)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-linie)' }} />
        </radialGradient>
      </defs>
      <circle cy={r * 0.07} r={r * 1.13} fill={`url(#${id}-schatten)`} />
      <circle r={r} fill={`url(#${id}-glasur)`} />
      <g fill="none">
        <circle r={r * 0.985} strokeWidth={r * 0.016} style={{ stroke: 'var(--color-tinte)' }} />
        <circle r={r * 0.6} strokeWidth={r * 0.005} style={{ stroke: 'var(--color-tinte)' }} />
      </g>
      <circle r={r * 0.036} style={{ fill: 'var(--color-tinte)' }} />
      <g className="schale-schrift">
        {s.punkte.map((w) => (
          <circle
            key={w}
            r={s.groesse * 0.13}
            transform={`rotate(${w}) translate(0 ${-s.mitte})`}
            style={{ fill: 'var(--color-koralle)' }}
          />
        ))}
        {s.zeichen.map(({ z, w }) => (
          <text
            key={w}
            transform={`rotate(${w}) translate(0 ${-grund}) scale(1 ${s.streckung})`}
            textAnchor="middle"
            fontSize={s.groesse}
            style={{ fill: 'var(--color-tinte)', fontFamily: 'var(--font-display)', fontWeight: 800 }}
          >
            {z}
          </text>
        ))}
      </g>
    </g>
  );
}
