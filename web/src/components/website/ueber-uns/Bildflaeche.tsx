import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import type { FliesenTon } from '@/components/website/ornament/Fliese';

/**
 * Bildbeschreibung ohne angehängte Platzhalter der Gemeinde: „Foto: Neue Fatih-Moschee [Foto – von der Gemeinde]“ wird
 * zu „Foto: Neue Fatih-Moschee“ (für Bildfläche und Alternativtext; die Klammer ist hier ein Vermerk, kein Satzteil).
 */
export function ohneFotoVermerk(beschriftung: string): string {
  return beschriftung
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Bildfläche statt Foto (M-018, ADR 0055): die Fliese aus `Bildplatzhalter`, gerechnet aus der Bildbeschreibung ohne
 * Vermerke in eckigen Klammern – so bleibt sie gleich, wenn der Vermerk entfällt.
 */
export function Bildflaeche({ beschriftung, ton, className }: { beschriftung: string; ton?: FliesenTon; className?: string }) {
  return <Bildplatzhalter beschriftung={ohneFotoVermerk(beschriftung)} ton={ton} className={className} />;
}
