import type { ReactNode } from 'react';

/**
 * Navigation von „Mein Bereich“ – ein einziges Verzeichnis für alle Breiten (`.meine-leiste`, bereich.css): unter 1024 px eine
 * feste Leiste in Reichweite des Daumens nach dem Vorbild der Daumenleiste der Website (die es auf Konto-Seiten nicht gibt), ab
 * 1024 px die Seitenleiste. Ohne Browser-Programm; im flachen Querformat steht sie im Textfluss.
 */
export function BereichLeiste({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label} className="meine-leiste print:hidden">
      {children}
    </nav>
  );
}
