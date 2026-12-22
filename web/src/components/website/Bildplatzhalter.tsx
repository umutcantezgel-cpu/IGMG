import { cn } from '@/lib/utils';
import { Fliese, type FliesenTon } from './ornament/Fliese';

/**
 * Bildfläche ohne Foto: eine glasierte Fliese, berechnet aus der Kennung des Inhalts (ADR 0055) – jeder Beitrag, Termin
 * und jede Station hat ihr eigenes Bild, solange die Gemeinde kein Foto hinterlegt hat (M-018). Es wird nichts
 * vorgetäuscht: keine erzeugten Moscheebilder, keine Figuren. Rein dekorativ (`aria-hidden`); `beschriftung` nennt
 * weiterhin, welches Foto hierher gehört, und dient ohne `kennung` als Kennung.
 */
export function Bildplatzhalter({
  beschriftung,
  kennung,
  ton,
  className,
  morph,
}: {
  /** Welches Foto hierher gehört (Dokumentation im Aufruf; nicht sichtbar) */
  beschriftung: string;
  /** Kennung des Inhalts (z. B. Slug): gleiche Kennung, gleiche Fliese – auf Karte und Detailseite */
  kennung?: string;
  /** Farbfamilie, z. B. der Organisation; ohne Angabe frei gewählt */
  ton?: FliesenTon;
  className?: string;
  /** Früher: kurze sichtbare Beschriftung; ohne Wirkung */
  kurz?: string;
  /** Früher: kurze Beschriftung unter 768 px; ohne Wirkung */
  kurzBisMd?: string;
  /** Markierung für den Seitenwechsel (O-13): SeitenUebergang vergibt beim Klick den Übergangsnamen */
  morph?: string;
  /** Früher: Sprache der Beschriftung; ohne Wirkung */
  lang?: string;
}) {
  return (
    <div aria-hidden="true" data-morph={morph} data-bildflaeche className={cn('relative overflow-hidden bg-sand', className)}>
      <Fliese kennung={kennung ?? beschriftung} ton={ton} className="absolute inset-0 size-full" />
    </div>
  );
}
