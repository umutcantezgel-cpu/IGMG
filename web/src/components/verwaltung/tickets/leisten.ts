import type { TicketStatus } from '@/lib/validierung/ticket';

/** Die Leisten des Zettelbretts von links nach rechts; Geschlossenes steht nur in der Liste */
export const LEISTEN = ['offen', 'in_bearbeitung', 'geloest'] as const satisfies readonly TicketStatus[];
export type Leiste = (typeof LEISTEN)[number];
