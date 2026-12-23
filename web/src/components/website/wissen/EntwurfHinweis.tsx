import { TriangleAlert } from 'lucide-react';
import { klassen } from '@/lib/klassen';

/**
 * Hinweis „Entwurf zur Prüfung – noch nicht vom Imam geprüft“ an einem Wissensthema der Website (Schalter
 * `website_wissen_vorschau`, ADR 0047): große Platte in der Warntönung, das Zeichen ist nur Schmuck. `kompakt`: eine Zeile für eingebettete Erklärungen (`WissenErklaerung`) – ohne eigene
 * Überschrift, damit die Gliederung der einbettenden Seite stimmt. Texte vom Aufrufer (`wissen.entwurf.*`).
 * `data-wissen-entwurf` für E2E. Server-Komponente ohne Client-Code (K-12).
 */
export function EntwurfHinweis({
  titel,
  text,
  kompakt = false,
  className,
}: {
  titel: string;
  text: string;
  kompakt?: boolean;
  className?: string;
}) {
  if (kompakt)
    return (
      <p
        role="note"
        data-wissen-entwurf="kompakt"
        className={klassen('flex gap-3 rounded-md bg-warnung-toenung px-4 py-3 text-18 text-tinte', className)}
      >
        <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warnung" />
        <span>
          <strong>{titel}</strong> {text}
        </span>
      </p>
    );
  return (
    <section
      data-wissen-entwurf="hinweis"
      aria-label={titel}
      className={klassen(
        'grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 rounded-lg bg-warnung-toenung p-5 text-tinte md:gap-x-8 md:p-8',
        className,
      )}
    >
      <TriangleAlert aria-hidden className="size-9 text-warnung md:row-span-2 md:size-14" />
      <h2 className="text-24 leading-tight font-bold text-balance md:text-30">{titel}</h2>
      <p className="max-w-einleitung text-18 text-pretty max-md:col-span-2 md:text-20">{text}</p>
    </section>
  );
}
