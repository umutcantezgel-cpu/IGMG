import type { ReactNode } from 'react';
import type { EingangStatus } from '@/lib/eingaenge/arten';
import { cn } from '@/lib/utils';
import type { TicketStatus } from '@/lib/validierung/ticket';

/**
 * gut: voller Stern (veröffentlicht, aktiv, erledigt) · offen: hohler Stern (Entwurf, noch nicht) · warnung, fehler: braucht
 * Aufmerksamkeit · Arbeit an Eingängen und Tickets: neu gold, arbeit goldener Umriss, abgelehnt koralle
 */
export type SternTon = 'gut' | 'offen' | 'warnung' | 'fehler' | 'neu' | 'arbeit' | 'abgelehnt';

const FARBE: Record<SternTon, string> = {
  // Grün auch nachts: Gold heißt „neu“
  gut: 'text-tag-neuigkeiten',
  offen: 'text-tinte-3',
  warnung: 'text-warnung',
  fehler: 'text-fehler',
  neu: 'text-gold',
  arbeit: 'text-gold',
  abgelehnt: 'text-koralle',
};

/** Eine Zuordnung für Liste, Detail und Balken: Neu ist überall gold, Erledigt überall grün */
export const EINGANG_STERN = {
  neu: 'neu',
  in_bearbeitung: 'arbeit',
  erledigt: 'gut',
  abgelehnt: 'abgelehnt',
} as const satisfies Record<EingangStatus, SternTon>;
export const TICKET_STERN = {
  offen: 'neu',
  in_bearbeitung: 'arbeit',
  geloest: 'gut',
  geschlossen: 'offen',
} as const satisfies Record<TicketStatus, SternTon>;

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
      <span aria-hidden data-hohl={ton === 'offen' || ton === 'arbeit' || undefined} className={cn('statusstern', FARBE[ton])} />
      <span className={cn(ton === 'fehler' && 'font-bold text-fehler', nurStern && 'sr-only')}>{children}</span>
    </span>
  );
}
