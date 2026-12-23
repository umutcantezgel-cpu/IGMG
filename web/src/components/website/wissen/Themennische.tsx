import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import type { Anzeige } from './typen';

/** Klassen des Knopfs bzw. Links um eine Nische der Themenwand */
export const THEMENNISCHE = 'themennische druck';

/**
 * Inhalt einer Nische der Themenwand (ADR 0055, Welle 13): Bogen mit dem Ding, Brett, darunter Name und gegebenenfalls „Entwurf“.
 * Auf der Übersicht steht er in einem Schalter, auf der Themenseite in einem Link. Ohne Hooks, für Server und Browser.
 */
export function Themennische({ bild, label, marke, an }: { bild: ReactNode; label: Anzeige; marke?: ReactNode; an: boolean }) {
  return (
    <>
      <span aria-hidden className="themennische-laibung bogenform">
        {bild}
      </span>
      <span aria-hidden className="themennische-brett" />
      <span className="themennische-name">
        <span lang={label.lang} className={klassen(an && 'themennische-an')}>
          {label.text}
          {an ? <Check aria-hidden className="ms-1.5 inline size-5 align-[-0.15em]" strokeWidth={3} /> : null}
        </span>{' '}
        {marke}
      </span>
    </>
  );
}
