import '@/app/gestaltung/werkstatt.css';
import type { CSSProperties } from 'react';
import { stern } from '@/lib/ornament/geometrie';
import { drehungen, KRAENZE, nische } from '@/lib/ornament/muqarnas';

const NISCHEN = KRAENZE.map((_, nr) => nische(nr));
/** Glasur der Kränze von innen nach außen, zwei im Wechsel */
const GLASUR = [
  ['minze', 'salbei'],
  ['zypresse', 'zypresse'],
  ['salbei', 'salbei'],
  ['papier', 'gold'],
  ['kobalt', 'zypresse'],
  ['minze', 'minze'],
  ['salbei', 'salbei'],
  ['papier', 'papier'],
  ['zypresse', 'gruen-700'],
] as const;
/** Zusammen gebaute Kränze: innen zuerst, damit die unteren (äußeren) darüber liegen */
const STUFEN = [
  [0, 1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
] as const;
const FELD = '-720 -720 1440 1440';

/** Erst alle Nischen des Kranzes, dann die Zapfen über den Fugen */
function Kranz({ nr }: { nr: number }) {
  const winkel = drehungen(nr);
  return (
    <g className="mq-kranz">
      {winkel.map((grad, i) => (
        <use
          key={grad}
          href={`#mq-${nr}`}
          transform={`rotate(${grad})`}
          style={{ '--dreh': `${grad}deg`, '--glasur': `var(--color-${GLASUR[nr][i % 2]})` } as CSSProperties}
        />
      ))}
      {winkel.map((grad) => (
        <use key={grad} href={`#mz-${nr}`} transform={`rotate(${grad})`} style={{ '--dreh': `${grad}deg` } as CSSProperties} />
      ))}
    </g>
  );
}

/**
 * Blick senkrecht hinauf in ein Muqarnas-Gewölbe (ADR 0055). Unten liegt der Plan als Ritzzeichnung in Gips, darüber steigen
 * beim Rollen die Kränze auf, der unterste zuerst; ohne Rollsteuerung steht das Gewölbe fertig da. Jede Wand rechnet ihre
 * Helligkeit aus ihrer Richtung und dem Stand der Sonne (`--sonne-r`, `--sonne-h`; gestaltung/werkstatt.css). Dekorativ.
 */
export function Gewoelbe() {
  return (
    <div aria-hidden="true" className="gewoelbe">
      <div className="gewoelbe-blick">
        <svg viewBox={FELD} className="gewoelbe-plan">
          <defs>
            {NISCHEN.map((n, nr) => (
              <g key={KRAENZE[nr].zapfen} id={`mq-${nr}`}>
                <path d={n.links} className="mq-wand mq-links" />
                <path d={n.rechts} className="mq-wand mq-rechts" />
                <path d={n.kante} className="mq-kante" />
              </g>
            ))}
            {NISCHEN.map((n, nr) => (
              <g key={KRAENZE[nr].zapfen} id={`mz-${nr}`}>
                <path d={n.zapfen} className="mq-zapfen" />
                <path d={n.zapfenSchatten} className="mq-zapfen-schatten" />
              </g>
            ))}
          </defs>
          {KRAENZE.map((k, nr) => (
            <g key={k.zapfen}>
              <circle r={k.zapfen} strokeDasharray="1 9" />
              {drehungen(nr).map((grad) => (
                <path key={grad} d={NISCHEN[nr].plan} transform={`rotate(${grad})`} />
              ))}
            </g>
          ))}
          <path d={stern(8, 92, 52)} />
        </svg>
        {STUFEN.map((stufe, s) => (
          <svg key={stufe[0]} viewBox={FELD} className="gewoelbe-stufe" style={{ '--stufe': STUFEN.length - 1 - s } as CSSProperties}>
            {s === 0 ? (
              <>
                <circle r={190} className="fill-gruen-950" />
                <path d={stern(8, 92, 52)} className="fill-gold" />
                <circle r={20} className="fill-gruen-950" />
              </>
            ) : null}
            {stufe.map((nr) => (
              <Kranz key={nr} nr={nr} />
            ))}
          </svg>
        ))}
      </div>
    </div>
  );
}
