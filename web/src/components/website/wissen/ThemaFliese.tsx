import { Fliese } from '@/components/website/ornament/Fliese';
import { klassen } from '@/lib/klassen';

/**
 * Die Fliese eines Themas (ADR 0055): aus der Adresse berechnet, überall dieselbe – als Muster vor der Zeile in den
 * Themenlisten, groß beim Weg zum nächsten Thema und als Kopf der Themenseite. Kein Muster steht für ein bestimmtes Thema;
 * es macht sie nur wiedererkennbar. Dekorativ, Server-Komponente.
 */
export function ThemaFliese({ slug, ausschnitt, className }: { slug: string; ausschnitt?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={klassen('relative block shrink-0 overflow-clip', className)}>
      <Fliese kennung={`wissen-${slug}`} ausschnitt={ausschnitt} className="absolute inset-0 size-full" />
    </span>
  );
}
