import type { Sprache } from './alphabet';
import { buchstabenDer, type Lektion } from './lektionen';
import { silbentafel } from './silben';

/** Silbe einer Lektionsrunde: Text, Umschrift in der Sprache der Seite, Buchstabe */
export type VorratSilbe = readonly [text: string, umschrift: string, buchstabe: string];

/** So viele verschiedene Silben braucht eine Runde: Keine Aufgabe kommt zweimal */
const GENUG = 8;

/**
 * Alle Silben einer Lektion zum Üben (`/elifbe/ueben#lektion-1`), dieselben wie in ihrer Silbentafel. Reichen sie nicht für eine Runde,
 * ist der Vorrat leer, und die Lektion führt wie früher zur Auswahl der Übungen.
 */
export function lektionsvorrat(l: Lektion, sprache: Sprache): VorratSilbe[] {
  const silben = silbentafel(buchstabenDer(l), l.arten).flatMap((zeile) =>
    zeile.silben.flatMap((s): VorratSilbe[] => (s ? [[s.text, s.umschrift[sprache], s.buchstabe]] : [])),
  );
  return new Set(silben.map(([, umschrift]) => umschrift)).size >= GENUG ? silben : [];
}
