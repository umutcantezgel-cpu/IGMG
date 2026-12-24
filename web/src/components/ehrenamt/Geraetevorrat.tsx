import '@/app/gestaltung/dienstwand.css';
import { dingFormen } from '@/components/website/ornament/Dinge';
import { type DienstSymbol, SYMBOL_DING, SYMBOLE } from '@/lib/ehrenamt/symbole';

/**
 * Vorrat der Zeichnungen, einmal je Seite: jedes vorkommende Gerät in Farbe und als Vorzeichnung. Die Plätze (`Geraete.tsx`) zeigen
 * nur darauf, so kosten vierzig Dienste kaum mehr HTML als einer. Versteckt über die Größe, nicht über `display: none`.
 * Nur auf dem Server: Die Zeichnungen gehören nicht ins Skript der Seite.
 */
export function Geraetevorrat({ symbole }: { symbole: Iterable<DienstSymbol> }) {
  const da = new Set(symbole);
  return (
    <svg width="0" height="0" aria-hidden="true" className="pointer-events-none absolute">
      {SYMBOLE.filter((s) => da.has(s)).map((s) => {
        const { formen } = dingFormen(SYMBOL_DING[s]);
        return (
          <g key={s}>
            <symbol id={`dienst-${s}`} viewBox="0 0 200 200" overflow="visible">
              {formen}
            </symbol>
            <symbol id={`dienst-${s}-umriss`} viewBox="0 0 200 200" overflow="visible">
              <g className="dienst-umriss">{formen}</g>
            </symbol>
          </g>
        );
      })}
    </svg>
  );
}
