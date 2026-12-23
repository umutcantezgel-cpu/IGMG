import { stern } from '@/lib/ornament/geometrie';

const INNEN = 0.7654;
const SEITE = 38;
const LINKS = 10;
const OBEN = 58;

/**
 * Blatt zum Ausmalen (A4, Millimeter als Einheit): je Fastentag ein Stern mit seiner Zahl. Die Spitzen berühren sich, darum
 * wird aus dem Blatt am Ende eine Fliesenwand. Nur Linien – die Farbe kommt vom Kind.
 */
export function Sternenblatt({
  tage,
  jahr,
  texte,
  className,
}: {
  tage: number;
  jahr: string;
  texte: { titel: string; name: string; hinweis: string; bayram: string };
  className?: string;
}) {
  const felder = Array.from({ length: 30 }, (_, i) => ({
    nr: i + 1,
    x: LINKS + ((i % 5) + 0.5) * SEITE,
    y: OBEN + (Math.floor(i / 5) + 0.5) * SEITE,
  }));
  return (
    <svg viewBox="0 0 210 297" className={className}>
      <rect width="210" height="297" fill="#fff" />
      <g className="fill-tinte font-display font-bold">
        <text x="12" y="27" fontSize="15">
          {texte.titel} {jahr}
        </text>
        <text x="12" y="45" fontSize="5.500">
          {texte.name}
        </text>
      </g>
      <path d="M28 46H110" strokeWidth="0.4" className="stroke-tinte" />
      <text x="198" y="45" textAnchor="end" fontSize="4.600" className="fill-tinte font-text">
        {texte.hinweis}
      </text>
      <g fill="none" strokeWidth="0.55" strokeLinejoin="round" className="stroke-tinte">
        <path d={`M${LINKS} ${OBEN}H${LINKS + 5 * SEITE}V${OBEN + 6 * SEITE}H${LINKS}Z`} />
        {felder.map((f) => (
          <g key={f.nr} transform={`translate(${f.x} ${f.y})`}>
            <path d={stern(8, SEITE / 2, (SEITE / 2) * INNEN)} />
            <path d={stern(8, 13, 13 * INNEN, 22.5)} />
            {f.nr <= tage ? <circle r="7" /> : null}
          </g>
        ))}
      </g>
      <g textAnchor="middle" className="fill-tinte font-display font-bold">
        {felder.map((f) =>
          f.nr <= tage ? (
            <text key={f.nr} x={f.x} y={f.y + 2.6} fontSize="7">
              {f.nr}
            </text>
          ) : (
            <text key={f.nr} x={f.x} y={f.y + 1.6} fontSize="4.600">
              {texte.bayram}
            </text>
          ),
        )}
      </g>
    </svg>
  );
}
