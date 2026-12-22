import { NachRuhe } from '@/components/website/NachRuhe';
import { cn } from '@/lib/utils';
import { KENNUNG, KUERZEL_ALLE, type Kuerzel } from './stil';

/**
 * Familie der vier (großer Moment B-09): ein Achtstern aus vier Segmenten – je Organisation eines, im Uhrzeigersinn
 * AT, KT, GT, KGT. Er steht als Kopfbild groß auf der vollen Farbe der Organisation (ADR 0055): Das eigene Segment in
 * Gold wächst einmal aus der Mitte (900 ms, reines CSS ab dem ersten Bild); die übrigen bleiben als Schimmer der
 * Schriftfarbe sichtbar. Dekorativ: Name und Zugehörigkeit stehen im Text. Die Kürzel (H-E05) stehen AT oben, KT rechts,
 * GT unten, KGT links außerhalb des Achtsterns, das eigene fett in Gold; sie bewegen sich nicht.
 * Das Aufziehen wartet, bis die Seite nach der Hydrierung zur Ruhe kommt (`NachRuhe`, Z-05: vorher fiel es in die
 * Hydrierung, 7,8 % verworfene Bilder bei 4-facher Drosselung). Das eigene Segment liegt als zweites SVG über den Tönungen und wird als Ganzes skaliert: Alle Segmente beginnen im
 * Mittelpunkt, Skalieren um die Mitte wirkt wie Enthüllen – und läuft nur im Compositor (E3-Tor: die frühere Maske
 * erzwang Neuzeichnen je Bild, 13,9 % verworfene Bilder bei 4-facher Drosselung).
 * Geometrie: Quadrat 30–90 und dasselbe Quadrat um 45° gedreht (Spitzen bei 17,57 und 102,43), geteilt an den Diagonalen.
 * Ausschnitt 16 16 88 88.
 */
const SEGMENT: Record<Kuerzel, string> = {
  at: 'M60 60 30 30h17.57L60 17.57 72.43 30H90z',
  kt: 'M60 60 90 30v17.57L102.43 60 90 72.43V90z',
  gt: 'M60 60 90 90H72.43L60 102.43 47.57 90H30z',
  kgt: 'M60 60 30 90V72.43L17.57 60 30 47.57V30z',
};

/** Lage der Kürzel außerhalb des Achtsterns: oben, rechts, unten, links. */
const LAGE: Record<Kuerzel, string> = {
  at: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  kt: 'left-full top-1/2 ml-3 -translate-y-1/2',
  gt: 'top-full left-1/2 mt-2 -translate-x-1/2',
  kgt: 'right-full top-1/2 mr-3 -translate-y-1/2',
};

export function FamilieDerVier({ org, className }: { org: Kuerzel; className?: string }) {
  return (
    <NachRuhe className={cn('relative mx-14 my-10 block size-44 shrink-0 md:size-60 lg:size-88', className)}>
      <svg viewBox="16 16 88 88" aria-hidden="true" className="size-full">
        {KUERZEL_ALLE.map((k) => (
          <path key={k} d={SEGMENT[k]} className="fill-current stroke-current opacity-25" strokeWidth="0.4" strokeLinejoin="round" />
        ))}
      </svg>
      <svg viewBox="16 16 88 88" aria-hidden="true" className="familie-eigen absolute inset-0 size-full">
        <path d={SEGMENT[org]} className="fill-gold" />
      </svg>
      {KUERZEL_ALLE.map((k) => (
        <span
          key={k}
          aria-hidden
          className={cn(
            'absolute font-display text-24 leading-none lg:text-30',
            LAGE[k],
            k === org ? 'font-bold text-gold' : 'font-medium',
          )}
        >
          {KENNUNG[k]}
        </span>
      ))}
    </NachRuhe>
  );
}
