import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Aufklappbarer Block im Fuß (ADR 0055, Welle 13): am Telefon eine Zeile, die ohne Skript aufgeht; ab 768 px steht der Inhalt offen
 * da und die Zeile entfällt (`gabe.css`).
 */
export function Klappe({ titel, children, className = '' }: { titel: ReactNode; children: ReactNode; className?: string }) {
  return (
    <details className={`fuss-klappe ${className}`}>
      <summary className="fuss-griff flex min-h-12 cursor-pointer items-center justify-between gap-x-4 outline-licht-text">
        {titel}
        <ChevronDown aria-hidden className="fuss-pfeil size-5 shrink-0" />
      </summary>
      {children}
    </details>
  );
}
