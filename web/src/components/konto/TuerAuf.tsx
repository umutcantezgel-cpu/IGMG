'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

const nie = () => () => undefined;

/** Beim Neuladen war die Tür schon offen (der Browser schickt dieselbe Herkunft noch einmal) */
const SCHON_OFFEN =
  "if(performance.getEntriesByType('navigation')[0]?.type==='reload')document.currentScript.previousElementSibling.dataset.offen='';";

/**
 * Nach dem Anmelden (ADR 0055): Die Haustür steht über der neuen Seite und geht auf, der Inhalt ist dahinter schon da. Nur
 * CSS (`eintritt`, `bereich.css`), nie im Weg, bei reduzierter Bewegung gar nicht. Das kleine Skript gibt es nur im
 * Server-HTML – ein Wechsel ohne Neuladen braucht es nicht.
 */
export function TuerAuf({ nonce, children }: { nonce?: string; children: ReactNode }) {
  const vomServer = useSyncExternalStore(
    nie,
    () => false,
    () => true,
  );
  return (
    <>
      <div aria-hidden suppressHydrationWarning className="eintritt print:hidden">
        {children}
      </div>
      {vomServer ? <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SCHON_OFFEN }} /> : null}
    </>
  );
}
