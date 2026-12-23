import '@/app/gestaltung/start.css';
import { kachel, stern, type OrnamentArt } from '@/lib/ornament/geometrie';

/** Umriss des Fensters (400 × 520): osmanischer Spitzbogen wie `bogenform`, `e` = Abstand vom Rand */
function bogen(e: number): string {
  const l = e;
  const r = 400 - e;
  const u = 520 - e;
  const s = 190 + e * 0.25;
  return `M${l} ${u}V${s}C${l} ${124 + e * 0.5} ${52 + e * 0.8} ${80 + e * 0.8} ${116 + e * 0.6} ${57 + e}C${160 + e * 0.3} ${40 + e} ${188} ${26 + e} 200 ${e * 1.35}C212 ${26 + e} ${240 - e * 0.3} ${40 + e} ${284 - e * 0.6} ${57 + e}C${348 - e * 0.8} ${80 + e * 0.8} ${r} ${124 + e * 0.5} ${r} ${s}V${u}Z`;
}

/** Scheiben: große Sterne gold, Rauten hell, Zwickel im Lampenlicht, Blütenblätter grün (ADR 0055, „Grün trägt“). Blau nur im Kern der Mitte */
const GLAS = ['--color-gold', '--color-minze', '--color-lampe', '--color-zypresse'];

/**
 * Glasfenster nach osmanischem Vorbild („revzen-i menkuş“: farbiges Glas in durchbrochenem Gips, wie in Moscheen und
 * Bürgerhäusern des 16. bis 18. Jahrhunderts; ADR 0055). Hinter dem Glas steht der Himmel der laufenden Gebetszeit
 * (`--licht-*`), davor wandert eine Sonne mit dem Rollen (`gestaltung/start.css`). Rein dekorativ.
 *
 * `fleck`: nur das farbige Licht, das durch das Glas auf den Boden fällt – ohne Himmel, Gips und Rahmen.
 */
export function Revzen({
  art = 'feld54',
  breite = 236,
  fleck = false,
  id,
  className,
}: {
  art?: OrnamentArt;
  breite?: number;
  fleck?: boolean;
  /** eindeutig je Seite (Verläufe und Muster im SVG) */
  id: string;
  className?: string;
}) {
  const k = kachel(art, breite);
  const mitte = 'translate(200 268)';
  return (
    <svg viewBox="0 0 400 520" aria-hidden="true" className={className}>
      <defs>
        <clipPath id={`${id}-glas`}>
          <path d={bogen(34)} />
        </clipPath>
        <pattern id={`${id}-m`} width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse" patternTransform={mitte}>
          {k.flaechen.map((d, i) => (
            <path key={i} d={d} style={{ fill: `var(${GLAS[i % 3]})` }} />
          ))}
          <path
            d={k.linien}
            fill="none"
            className="stroke-tinte"
            strokeWidth={fleck ? 9 : 7}
            strokeLinejoin="round"
            strokeOpacity={fleck ? 0.9 : 1}
          />
          {fleck ? null : <path d={k.linien} fill="none" className="stroke-gruen-100/35" strokeWidth={1.4} strokeLinejoin="round" />}
        </pattern>
        {fleck ? null : (
          <>
            <linearGradient id={`${id}-h`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--licht-1)' }} />
              <stop offset=".7" style={{ stopColor: 'var(--licht-2)' }} />
              <stop offset="1" style={{ stopColor: 'var(--licht-3)' }} />
            </linearGradient>
            <radialGradient id={`${id}-s`}>
              <stop offset="0" style={{ stopColor: 'var(--licht-glanz)' }} />
              <stop offset=".25" style={{ stopColor: 'var(--licht-glanz)', stopOpacity: 0.85 }} />
              <stop offset="1" style={{ stopColor: 'var(--licht-glanz)', stopOpacity: 0 }} />
            </radialGradient>
          </>
        )}
      </defs>
      <g clipPath={`url(#${id}-glas)`}>
        {fleck ? null : <rect width="400" height="520" fill={`url(#${id}-h)`} />}
        <rect width="400" height="520" style={{ fill: `var(${GLAS[3]})` }} opacity={fleck ? 1 : 0.86} />
        <rect width="400" height="520" fill={`url(#${id}-m)`} opacity={fleck ? 1 : 0.94} />
        {fleck ? null : <circle className="revzen-sonne" cx="200" cy="210" r="210" fill={`url(#${id}-s)`} />}
      </g>
      {fleck ? null : (
        <>
          {/* Gipsrahmen mit „fil gözü“: runde Glasaugen am Rand */}
          <path d={bogen(17)} fill="none" className="stroke-tinte" strokeWidth={34} />
          <path
            d={bogen(18)}
            fill="none"
            className="revzen-augen stroke-gold"
            strokeWidth={13}
            strokeLinecap="round"
            strokeDasharray="0 23.5"
          />
          <path d={bogen(33)} fill="none" className="stroke-gold" strokeWidth={2.5} />
          <path d={bogen(2)} fill="none" className="stroke-gold" strokeWidth={3} />
          <g transform={mitte}>
            <path d={stern(10, 27, 15)} className="fill-papier stroke-tinte" strokeWidth={5} />
            <path d={stern(10, 12, 7)} className="fill-kobalt" />
          </g>
        </>
      )}
    </svg>
  );
}
