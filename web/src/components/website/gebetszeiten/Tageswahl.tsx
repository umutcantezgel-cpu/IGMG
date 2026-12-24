'use no memo';

import '@/app/gestaltung/tageslauf.css';
import type { CSSProperties } from 'react';
import { klassen } from '@/lib/klassen';

/**
 * „Heute | Morgen“ (Welle 20, D2): zwei große Wörter über den Tagesbahnen, unter jedem sein Datum, der Strich liegt unter dem Tag,
 * dessen Zeiten dastehen. Nach dem Nachtgebet rückt er von selbst zu „Morgen“. `lebt` erst nach dem ersten Wechsel: Beim Laden
 * steht der Strich gleich richtig, danach gleitet er. Ohne Skript und am letzten bekannten Tag steht nur „Heute“ da.
 */
export function Tageswahl({
  aria,
  heute,
  morgen,
  istMorgen,
  lebt,
  onWahl,
  className,
}: {
  aria: string;
  heute: { wort: string; datum: string };
  morgen: { wort: string; datum: string } | null;
  istMorgen: boolean;
  lebt: boolean;
  onWahl: (morgen: boolean) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={aria}
      data-lebt={lebt || undefined}
      className={klassen('tageswahl', className)}
      style={{ '--tag': istMorgen ? 1 : 0 } as CSSProperties}
    >
      {[heute, morgen].map((tag, i) =>
        tag ? (
          <button
            key={i}
            type="button"
            aria-pressed={istMorgen === (i === 1)}
            onClick={() => onWahl(i === 1)}
            className={klassen(
              'flex min-h-14 druck cursor-pointer flex-col items-start gap-0.5 pb-2 text-start outline-licht-text transition-colors duration-(--dauer-rueckmeldung)',
              istMorgen === (i === 1) ? 'text-licht-text' : 'text-licht-text-2 hover:text-licht-text',
            )}
          >
            <span
              className={klassen(
                'font-display text-30 leading-none md:text-36 gross:text-[min(1.875rem,7.8vw)]',
                istMorgen === (i === 1) ? 'font-bold' : 'font-medium',
              )}
            >
              {tag.wort}
            </span>
            <span className="text-16 leading-tight md:text-18">{tag.datum}</span>
          </button>
        ) : null,
      )}
    </div>
  );
}
