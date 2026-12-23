import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Glasuren der Stufen in fester Reihenfolge: dieselbe Stufe hat im Planer der Lehrkraft und auf dem Lernweg des Kindes dieselbe Farbe. */
const GLASUREN = [
  'bg-gruen-700 text-weiss',
  'bg-gold text-tinte',
  'bg-minze text-gruen-950',
  'bg-koralle text-weiss',
  'bg-salbei text-weiss',
];

/**
 * Nummer einer Lehrplan-Stufe als achtstrahlige Fliese (ADR 0055). `offen`: noch nicht eingeplant oder erreicht, ohne
 * Glasur. `children` ersetzt die Nummer (z. B. Haken einer geschafften Stufe).
 */
export function StufenStern({
  nr,
  offen = false,
  className,
  style,
  children,
}: {
  nr: number;
  offen?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <span
      style={style}
      className={cn(
        'flex size-11 shrink-0 items-center justify-center font-display text-18 font-bold tabular-nums transition-colors duration-(--dauer-wechsel) sternform motion-reduce:transition-none',
        offen ? 'bg-gruen-100 text-tinte-2' : GLASUREN[(nr - 1 + GLASUREN.length) % GLASUREN.length],
        className,
      )}
    >
      {children ?? nr}
    </span>
  );
}
