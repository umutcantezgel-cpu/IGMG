import { Dingnische } from '@/components/website/ornament/Dinge';
import { Fliese } from '@/components/website/ornament/Fliese';
import { klassen } from '@/lib/klassen';
import { dingFuerThema } from './themenbild';

/**
 * Das Bild eines Themas (ADR 0055, Welle 13): eine Wandnische mit seinem Gegenstand, überall dieselbe – in der Themenwand,
 * klein beim Blättern und in der Verwaltung. Ohne Gegenstand („Allah“, neue Themen) trägt die Nische reine Geometrie, berechnet aus
 * der Adresse. Dekorativ, Server-Komponente.
 */
export function ThemaFliese({ slug, ausschnitt = 220, className }: { slug: string; ausschnitt?: number; className?: string }) {
  const ding = dingFuerThema(slug);
  if (ding) return <Dingnische name={ding} className={className} />;
  return (
    <span aria-hidden="true" className={klassen('dingnische bogenform', className)}>
      <Fliese kennung={`wissen-${slug}`} ausschnitt={ausschnitt} className="absolute inset-0 size-full" />
    </span>
  );
}
