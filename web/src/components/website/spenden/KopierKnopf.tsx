'use client';

import { useState, type ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/**
 * Kleine Insel „IBAN kopieren“ (AUFTRAG 3.10): schreibt den Text in die Zwischenablage und meldet das Ergebnis in
 * einer Live-Region. Symbol und Texte kommen vom Server (K-12). Ohne Zwischenablage (unsicherer Kontext, alter
 * Browser) erscheint der Hinweis zum Markieren.
 */
export function KopierKnopf({
  text,
  kinder,
  texte,
  gross = false,
}: {
  text: string;
  kinder: ReactNode;
  texte: { kopiert: string; fehler: string };
  /** Große weiße Pille für farbige Fläche (Spendenseite); die Meldung steht dann in der Schriftfarbe der Fläche. */
  gross?: boolean;
}) {
  const [stand, setStand] = useState<'ruhe' | 'kopiert' | 'fehler'>('ruhe');
  async function kopieren() {
    try {
      await navigator.clipboard.writeText(text);
      setStand('kopiert');
    } catch {
      setStand('fehler');
    }
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        onClick={kopieren}
        className={klassen(
          'inline-flex druck cursor-pointer items-center font-bold transition duration-(--dauer-rueckmeldung) print:hidden',
          gross
            ? 'min-h-14 gap-3 rounded-pill bg-weiss px-7 text-20 text-tinte outline-weiss hover:bg-gold'
            : 'min-h-12 gap-2 rounded-md border-2 border-gruen-700 bg-weiss px-4 text-gruen-800 hover:bg-gruen-50',
        )}
      >
        {kinder}
      </button>
      <span role="status" className={klassen('font-bold', gross ? 'text-20' : 'text-16 text-gruen-800')}>
        {stand === 'kopiert' ? (
          texte.kopiert
        ) : stand === 'fehler' ? (
          <span className={gross ? undefined : 'text-fehler'}>{texte.fehler}</span>
        ) : null}
      </span>
    </span>
  );
}
