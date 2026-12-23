import { zufall } from '@/lib/ornament/geometrie';
import { FLAECHEN, form, FORM, GLASUREN, musterAus, ring, WAND } from '@/lib/ornament/werkstatt';

/**
 * Mosaik des Startklar-Cockpits (ADR 0055): Jeder erledigte Punkt setzt weitere Steine, von der Mitte nach außen; was fehlt,
 * steht als punktierte Vorzeichnung da. Erst wenn alles erledigt ist, ist die Wand geschlossen. Dekorativ – die Zahlen
 * stehen daneben.
 */
export function StartklarMosaik({ erledigt, gesamt }: { erledigt: number; gesamt: number }) {
  const farben = musterAus('startklar-3');
  const wuerfel = zufall('startklar-folge');
  const reihe = Array.from({ length: FLAECHEN }, (_, nr) => ({ nr, rang: ring(nr) + wuerfel() * 0.45 })).sort((a, b) => a.rang - b.rang);
  // Der letzte Stein sitzt erst, wenn wirklich nichts mehr offen ist
  const gesetzt = erledigt >= gesamt ? FLAECHEN : Math.min(FLAECHEN - 1, Math.round((FLAECHEN * erledigt) / Math.max(1, gesamt)));
  return (
    <svg viewBox={`-6 -6 ${WAND + 12} ${WAND + 12}`} aria-hidden className="block h-auto w-full overflow-clip">
      {reihe.map(({ nr }, i) => {
        const { d, x, y } = form(nr, FORM.start);
        return i < gesetzt ? (
          <path
            key={nr}
            d={d}
            transform={`translate(${x} ${y})`}
            className="startklar-stein stroke-gruen-950"
            strokeWidth={2.5}
            strokeLinejoin="round"
            style={{ fill: `var(--color-${GLASUREN[farben[nr] ?? 0]})`, '--i': i } as React.CSSProperties}
          />
        ) : (
          <path
            key={nr}
            d={d}
            transform={`translate(${x} ${y})`}
            className="fill-none stroke-gruen-100/55"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeDasharray="0 7.5"
          />
        );
      })}
    </svg>
  );
}
