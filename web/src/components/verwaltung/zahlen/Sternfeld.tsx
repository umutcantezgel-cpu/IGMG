import { stern } from '@/lib/ornament/geometrie';
import type { Kennzahl } from '@/lib/leitung/kennzahlen';
import { cn } from '@/lib/utils';

const FELD = 24;
const STERN = stern(8, 11, 11 * 0.7654);
const UMSCHLAG = 'M-10-7h20v14h-20zM-10-7 0 1.500 10-7';

/** Wofür ein Stern steht: 1, bei großen Zahlen 10, 100 … – für alle Felder eines Abschnitts gleich, damit sie vergleichbar sind */
export function sternWert(werte: (Kennzahl | undefined)[], hoechstens = 100): number {
  const groesster = Math.max(1, ...werte.map((w) => (typeof w === 'number' ? w : 0)));
  return 10 ** Math.max(0, Math.ceil(Math.log10(groesster / hoechstens)));
}

/**
 * Eine Zahl als Feld aus Sternen (ADR 0055): zehn je Reihe, von unten nach oben gelegt wie Fliesen – so zählt man mit den
 * Augen. Werte unter fünf bleiben auch im Bild verdeckt: immer vier blasse Umrisse. Dekorativ, die Zahl steht daneben.
 */
export function Sternfeld({
  wert,
  einheit,
  farbe,
  umriss = 'stroke-rand',
  spalten = 10,
  form = 'stern',
  className,
}: {
  wert: Kennzahl | undefined;
  einheit: number;
  farbe: string;
  umriss?: string;
  spalten?: number;
  form?: 'stern' | 'umschlag';
  className?: string;
}) {
  const verdeckt = wert === '< 5';
  const n = verdeckt ? 4 : Math.ceil((typeof wert === 'number' ? wert : 0) / einheit);
  if (n === 0) return null;
  const reihen = Math.ceil(n / spalten);
  return (
    <svg viewBox={`0 0 ${spalten * FELD} ${reihen * FELD}`} aria-hidden className={cn('glasur-auf-grund w-full', className)}>
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={form === 'stern' ? STERN : UMSCHLAG}
          transform={`translate(${((i % spalten) + 0.5) * FELD} ${(reihen - Math.floor(i / spalten) - 0.5) * FELD})`}
          strokeWidth={1.6}
          strokeLinejoin="round"
          strokeDasharray={verdeckt ? '3 3' : undefined}
          className={verdeckt ? cn('fill-none', umriss) : cn(farbe, form === 'umschlag' && 'stroke-papier')}
        />
      ))}
    </svg>
  );
}

/** Anteil als Kranz aus zwanzig Strahlen, je Strahl fünf Prozent; in der Mitte steht die Zahl. */
export function Strahlenkranz({ prozent, children }: { prozent: number | null; children: React.ReactNode }) {
  return (
    <span className="relative grid aspect-square w-full max-w-60 place-items-center">
      <svg viewBox="-100 -100 200 200" aria-hidden className="absolute inset-0 size-full">
        {Array.from({ length: 20 }, (_, i) => (
          <path
            key={i}
            d="M0-98 11-78 5-54H-5L-11-78Z"
            transform={`rotate(${i * 18})`}
            strokeWidth={1.6}
            className={prozent === null ? 'fill-none stroke-rand' : prozent >= (i + 0.5) * 5 ? 'fill-gold' : 'fill-gruen-100'}
          />
        ))}
      </svg>
      {children}
    </span>
  );
}
