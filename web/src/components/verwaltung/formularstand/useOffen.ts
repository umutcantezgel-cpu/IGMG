'use client';

import { type SyntheticEvent, useState } from 'react';

/**
 * Eigenschaften für ein `details` (oder `Klappe`), das ein Fehler darin öffnet, aber nichts von selbst schließt: Hinge `open` direkt an der
 * Fehlerliste, klappte der Abschnitt nach dem Beheben beim Speichern zu, samt Feld und Fokus. Schließen geht von Hand.
 * `anlass` ist die Antwort der Server Action: Jede neue Antwort mit Fehlern öffnet wieder.
 */
export function useOffen(auf: boolean, anlass: unknown) {
  const [offen, setOffen] = useState(auf);
  const [letzter, setLetzter] = useState(anlass);
  if (letzter !== anlass) {
    setLetzter(anlass);
    if (auf) setOffen(true);
  }
  return { open: offen, onToggle: (e: SyntheticEvent<HTMLDetailsElement>) => setOffen(e.currentTarget.open) };
}
