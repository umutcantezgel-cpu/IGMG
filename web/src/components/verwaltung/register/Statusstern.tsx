import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** gut: voller Stern (veröffentlicht, aktiv) · offen: hohler Stern (Entwurf, noch nicht) · warnung, fehler: braucht Aufmerksamkeit */
export type SternTon = 'gut' | 'offen' | 'warnung' | 'fehler';

const FARBE: Record<SternTon, string> = {
  gut: 'text-gruen-700',
  offen: 'text-tinte-3',
  warnung: 'text-warnung',
  fehler: 'text-fehler',
};

/** Stand einer Prüfung (Texte, religiöse Freigaben): Entwurf, wartet auf Prüfung, geprüft */
export const FREIGABE_STERN = { entwurf: 'offen', zur_pruefung: 'warnung', geprueft: 'gut' } as const satisfies Record<string, SternTon>;

/** Stand einer Zeile als kleiner Achtstern mit Wort (ADR 0055): Form und Wort tragen die Bedeutung, die Farbe hilft nur. */
export function Statusstern({
  ton,
  nurStern = false,
  className,
  children,
}: {
  ton: SternTon;
  /** Der übliche Stand (veröffentlicht) braucht am Telefon kein Wort: Es bleibt für die Hilfstechnik, sichtbar ist der Stern */
  nurStern?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span data-nur-stern={nurStern || undefined} className={cn('inline-flex items-center gap-1.5', nurStern && 'h-lh', className)}>
      <span aria-hidden data-hohl={ton === 'offen' || undefined} className={cn('statusstern', FARBE[ton])} />
      <span className={cn(ton === 'fehler' && 'font-bold text-fehler', nurStern && 'sr-only')}>{children}</span>
    </span>
  );
}
