import { cn } from '@/lib/utils';
import type { SurenStand, SurenStufe } from '@/server/queries/verwaltung/rezitationen';

const SUREN = 114;
const SCHRITT = 10;
const HOEHE = 160;

const STRICH: Record<SurenStufe, string> = {
  leer: 'stroke-gruen-700',
  audio: 'stroke-gold',
  verse: 'stroke-tuerkis-hell',
  fertig: 'stroke-weiss',
};

/** Länge einer Sure als Ausschlag: Wurzel aus der Verszahl (3 bis 286), damit auch die kurzen Suren zu sehen sind */
const ausschlag = (verse: number) => Math.max(4, Math.sqrt(verse / 286) * (HOEHE / 2 - 4));

/**
 * Der ganze Koran als Tonspur (ADR 0055): je Sure ein Strich, so hoch, wie die Sure lang ist; die Farbe zeigt, wie weit die
 * Aufnahme ist. Dekorativ – die Zahlen stehen als Text daneben, jede Sure einzeln im Raster.
 */
export function Gesamtspur({ suren, className }: { suren: SurenStand[]; className?: string }) {
  return (
    <svg viewBox={`0 0 ${SUREN * SCHRITT} ${HOEHE}`} preserveAspectRatio="none" aria-hidden className={cn('w-full', className)}>
      {suren.map((s, i) => {
        const h = ausschlag(s.verseAnzahl);
        return (
          <path
            key={s.nr}
            d={`M${(i + 0.5) * SCHRITT} ${HOEHE / 2 - h}v${2 * h}`}
            strokeWidth={6}
            strokeLinecap="butt"
            className={STRICH[s.stufe]}
          />
        );
      })}
    </svg>
  );
}

/** Eine Spur von 114 Suren: so weit gefüllt, wie Suren fertig sind (Anzahl, nicht welche). Dekorativ. */
export function Spur({ wert, farbe }: { wert: number; farbe: string }) {
  return (
    <svg viewBox={`0 0 ${SUREN} 4`} preserveAspectRatio="none" aria-hidden className="h-4 w-full">
      <path d="M0 2h114" className="stroke-gruen-100" strokeWidth={4} strokeDasharray="0.7 0.3" />
      {wert > 0 ? <path d={`M0 2h${Math.min(wert, SUREN)}`} className={farbe} strokeWidth={4} strokeDasharray="0.7 0.3" /> : null}
    </svg>
  );
}
