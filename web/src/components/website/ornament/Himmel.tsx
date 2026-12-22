import type { CSSProperties } from 'react';
import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

/** {8/2}-Stern: Spitzen auf dem Kachelrand, Innenradius cos 45° / cos 22,5° */
const INNEN = 0.7654;

/**
 * Himmel aus Fliesen (ADR 0055) – das Kennzeichen der Website: Stern-und-Kreuz-Fliesen, wie sie seit den Seldschuken Wände
 * decken, Reihe für Reihe in den Farben der laufenden Gebetszeit gebrannt. Die Sterne greifen mit ihren Spitzen in die
 * Nachbarreihe und verzahnen so den Verlauf. Die Sonne – nachts der Stern – ist eine einzelne helle Fliese im selben
 * Raster. Alle Farben sind Variablen (`--reihe-n`, `--kreuz-n`, `--kern-n`), ein SVG gilt für alle sechs Zeiten.
 *
 * Die Reihen füllen die Höhe des Kastens. Rein dekorativ; braucht einen Elternkasten mit `relative`.
 */
export function Himmel({
  id,
  reihen = [1, 2, 3, 4, 5, 6, 7, 8],
  sonne = false,
  kante,
  kanteOben,
  auslauf,
  className,
}: {
  /** Eindeutig je Seite (Muster-Kennungen im SVG) */
  id: string;
  /** Farbreihen von oben nach unten (1 = Zenit, 8 = Horizont); bis 7 trägt jede Reihe Text */
  reihen?: readonly number[];
  /**
   * `breit`: erst ab 768 px (Seitenköpfe: am Telefon steht dort Text über die ganze Breite). `fehlt`: An ihrer Stelle ist
   * eine Lücke in der Wand, die Fliese liegt daneben (Seite nicht gefunden).
   */
  sonne?: boolean | 'breit' | 'fehlt';
  /** Farbe der folgenden bzw. vorigen Fläche: Sie wächst in die Fugen der letzten bzw. ersten Reihe hinein */
  kante?: string;
  kanteOben?: string;
  /** Maske der Fliesen (`himmel-auslauf…`); die Kante bleibt davon unberührt */
  auslauf?: string;
  className?: string;
}) {
  const letzte = reihen[reihen.length - 1] ?? 8;
  const hoehe = reihen.length * 100;
  const kasten = { viewBox: `0 0 3600 ${hoehe}`, preserveAspectRatio: 'xMinYMin slice' } as const;
  return (
    <div aria-hidden className={cn('himmel-raster absolute inset-0 overflow-clip', className)}>
      <div className={cn('absolute inset-0', auslauf)}>
        <svg {...kasten} className="absolute inset-0 size-full">
          <defs>
            <pattern id={`${id}-s`} width="100" height="100" patternUnits="userSpaceOnUse">
              <path d={stern(8, 50, 50 * INNEN)} transform="translate(50 50)" fill="#fff" />
            </pattern>
            <pattern id={`${id}-k`} width="100" height="100" patternUnits="userSpaceOnUse">
              <path d={stern(8, 28, 28 * INNEN, -67.5)} transform="translate(50 50)" fill="#fff" />
            </pattern>
            <pattern id={`${id}-l`} width="100" height="100" patternUnits="userSpaceOnUse">
              <g transform="translate(50 50)" fill="none" strokeWidth="1.4" strokeLinejoin="round" style={{ stroke: 'var(--licht-linie)' }}>
                <path d={stern(8, 50, 50 * INNEN)} />
                <path d={stern(8, 28, 28 * INNEN, -67.5)} />
              </g>
            </pattern>
            <mask id={`${id}-ms`}>
              <rect width="3600" height={hoehe} fill={`url(#${id}-s)`} />
            </mask>
            <mask id={`${id}-mk`}>
              <rect width="3600" height={hoehe} fill={`url(#${id}-k)`} />
            </mask>
          </defs>
          {/* Zwischenräume (Kreuze) liegen über der Reihengrenze, darum um eine halbe Kachel versetzt */}
          {reihen.map((r, i) => (
            <rect key={i} y={i * 100 - 50} width="3600" height="101" style={{ fill: `var(--kreuz-${r})` }} />
          ))}
          <rect y={hoehe - 50} width="3600" height="50" style={{ fill: `var(--kreuz-${letzte})` }} />
          <g mask={`url(#${id}-ms)`}>
            {reihen.map((r, i) => (
              <rect key={i} y={i * 100} width="3600" height="100" style={{ fill: `var(--reihe-${r})` }} />
            ))}
          </g>
          <g mask={`url(#${id}-mk)`}>
            {reihen.map((r, i) => (
              <rect key={i} y={i * 100} width="3600" height="100" style={{ fill: `var(--kern-${r})` }} />
            ))}
          </g>
        </svg>
        <div className="absolute inset-0 buehne-schein" />
        <svg {...kasten} className="absolute inset-0 size-full buehne-lichtkegel">
          <rect width="3600" height={hoehe} fill={`url(#${id}-l)`} />
        </svg>
        {sonne ? (
          <svg
            viewBox="-52 -52 104 104"
            className={cn(
              sonne === 'fehlt' ? 'himmel-luecke' : 'himmel-sonne',
              'overflow-visible text-licht-glanz',
              sonne === 'breit' && 'max-md:hidden',
            )}
            style={{ '--reihen': reihen.length } as CSSProperties}
          >
            {sonne === 'fehlt' ? (
              <>
                <path d={stern(8, 50, 50 * INNEN)} className="fill-tinte stroke-licht-linie" strokeWidth={2} />
                <path d={stern(8, 41, 41 * INNEN)} className="fill-none stroke-weiss/45" strokeWidth={1.6} strokeDasharray="5 6" />
                <g className="fliese-lose">
                  <path d={stern(8, 50, 50 * INNEN)} transform="translate(5 7)" className="fill-tinte/30" />
                  <path d={stern(8, 50, 50 * INNEN)} className="fill-tuerkis-hell stroke-weiss" strokeWidth={2.5} />
                  <path d={stern(8, 28, 28 * INNEN, -67.5)} className="fill-kobalt stroke-gold" strokeWidth={2} />
                </g>
              </>
            ) : (
              <path d={stern(8, 50, 50 * INNEN)} fill="currentColor" />
            )}
          </svg>
        ) : null}
      </div>
      {kante || kanteOben ? (
        // Die Nachbarfläche füllt die halben Fugen am Rand – ohne Auslauf, damit die Kante über die ganze Breite steht
        <svg {...kasten} className="absolute inset-0 size-full">
          <defs>
            <pattern id={`${id}-sk`} width="100" height="100" patternUnits="userSpaceOnUse">
              <path d={stern(8, 50.6, 50.6 * INNEN)} transform="translate(50 50)" fill="#000" />
            </pattern>
            <mask id={`${id}-mr`}>
              <rect width="3600" height={hoehe} fill="#fff" />
              <rect width="3600" height={hoehe} fill={`url(#${id}-sk)`} />
            </mask>
          </defs>
          <g mask={`url(#${id}-mr)`}>
            {kanteOben ? <rect width="3600" height="50" style={{ fill: kanteOben }} /> : null}
            {kante ? <rect y={hoehe - 50} width="3600" height="51" style={{ fill: kante }} /> : null}
          </g>
        </svg>
      ) : null}
    </div>
  );
}
