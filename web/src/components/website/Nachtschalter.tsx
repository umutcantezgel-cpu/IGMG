import { Sun } from 'lucide-react';
import { klassen } from '@/lib/klassen';
import { Nachtzeichen } from './Icons';

/**
 * Schalter der Nachtfassung (ADR 0056), ohne eigenen Browser-Code: Das Skript aus `LichtDerZeit` hört auf
 * `data-nachtwahl`. Die Beschriftung nennt immer, was der Knopf tut; welche der beiden gilt, entscheidet CSS
 * (`nur-tags`, `nur-nachts`).
 */
export function Nachtschalter({
  texte,
  className,
  beschriftet = false,
}: {
  texte: { nacht: string; tag: string };
  className: string;
  /** Text sichtbar neben dem Zeichen, sonst nur für Vorlesehilfen */
  beschriftet?: boolean;
}) {
  const text = beschriftet ? undefined : 'sr-only';
  return (
    <button type="button" data-nachtwahl="um" className={className}>
      <Nachtzeichen aria-hidden className="nur-tags size-6" />
      <span className={klassen(text, 'nur-tags')}>{texte.nacht}</span>
      <Sun aria-hidden className="nur-nachts size-6" />
      <span className={klassen(text, 'nur-nachts')}>{texte.tag}</span>
    </button>
  );
}
