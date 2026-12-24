import '@/app/gestaltung/formular.css';
import { stern } from '@/lib/ornament/stern';

/**
 * Gegenstände für den Kopf der Formularseiten (`FormularKopf`, ADR 0055), je Seite einer: Er sagt vor dem ersten Feld, worum es
 * geht. Zeichenfläche 280 × 240, dekorativ; Papier bleibt nachts hell (`--tag-weiss`); Schatten nach der Sonne (`packliste-schatten`). Voranmeldung: `Schultasche.tsx`.
 */
const SVG = { 'aria-hidden': true, viewBox: '0 0 280 240', className: 'h-auto w-full overflow-visible' } as const;

/** Newsletter: drei Briefe, je Sprache einer */
export function DreiBriefe() {
  return (
    <svg {...SVG}>
      {(
        [
          [-15, 104, 96, 'fill-salbei', 'EN', -72, 'fill-weiss'],
          [9, 168, 104, 'fill-gold', 'TR', 40, 'fill-tinte'],
          [-3, 138, 160, 'fill-koralle', 'DE', -16, 'fill-weiss'],
        ] as const
      ).map(([w, x, y, farbe, kuerzel, links, schrift]) => (
        <g key={kuerzel} transform={`translate(${x} ${y}) rotate(${w})`}>
          <rect x="-104" y="-64" width="208" height="136" rx="6" className="packliste-schatten fill-tinte/30" />
          <rect x="-104" y="-68" width="208" height="136" rx="6" className="fill-(--tag-weiss)" />
          <path d="M-104-62C-104-66-102-68-98-68H98C102-68 104-66 104-62L4 16C2 18-2 18-4 16Z" className={farbe} />
          <path d={stern(8, 18, 13)} transform="translate(0 14)" className="fill-gruen-950" />
          <text x={links} y="-40" fontSize="24" fontWeight="700" className={`font-display ${schrift}`}>
            {kuerzel}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Meldung: der Kasten für Wünsche und Anliegen („dilek kutusu“), wie er in Moscheen neben der Tür steht */
export function Anliegenkasten({ streifen }: { streifen?: string } = {}) {
  return (
    <svg {...SVG}>
      <path d="M46 98H234V238H46Z" className="packliste-schatten fill-tinte/30" />
      {/* Zettel, halb eingeworfen */}
      <g transform="rotate(-7 140 60)" className="haus-zettel">
        <path d="M96 8H186V112H96Z" className="fill-(--tag-weiss)" />
        {streifen ? <path d="M96 8H186V24H96Z" style={{ fill: streifen }} /> : null}
        <path d="M110 30H172M110 46H172M110 62H150" strokeWidth="5" strokeLinecap="round" className="stroke-salbei" />
      </g>
      {/* Deckel mit Schlitz */}
      <path d="M58 74H222L244 100H36Z" style={{ fill: 'color-mix(in oklab, var(--color-gold) 70%, var(--color-koralle))' }} />
      <path d="M86 84H194L198 91H82Z" className="fill-tinte" />
      <path d="M84 91H196L190 100H90Z" style={{ fill: 'color-mix(in oklab, var(--color-gold) 70%, var(--color-koralle))' }} />
      <rect
        x="36"
        y="98"
        width="208"
        height="140"
        rx="4"
        style={{ fill: 'color-mix(in oklab, var(--color-gold) 48%, var(--color-koralle))' }}
      />
      <rect x="50" y="112" width="180" height="112" rx="3" fill="none" strokeWidth="4" className="stroke-gold" />
      <path d={stern(8, 44, 31)} transform="translate(140 168)" className="fill-gruen-950" />
      <path d={stern(8, 36, 25)} transform="translate(140 168)" fill="none" strokeWidth="2.5" className="stroke-gold" />
      {/* Schlüsselloch */}
      <path d="M140 156A8 8 0 0 1 144 171L147 184H133L136 171A8 8 0 0 1 140 156Z" className="fill-gold" />
    </svg>
  );
}
