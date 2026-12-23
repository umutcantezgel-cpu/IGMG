import type { ReactNode } from 'react';
import { Holzfeld } from '@/components/website/ornament/Holzfeld';
import { cn } from '@/lib/utils';

function Fluegel({ seite }: { seite: 'links' | 'rechts' }) {
  return (
    <span data-seite={seite} className="absolute inset-y-0 block w-[calc(50%+1px)] overflow-clip bg-gruen-950 p-3 md:p-6">
      <span className="relative block size-full overflow-clip border-4 border-gold">
        <Holzfeld id={`holztuer-${seite}`} className="absolute inset-0 size-full" />
      </span>
      <span
        data-taglicht=""
        className={cn(
          'absolute top-1/2 size-16 -translate-y-1/2 bg-papier sternform md:size-24',
          seite === 'links' ? '-right-8 md:-right-12' : '-left-8 md:-left-12',
        )}
      />
    </span>
  );
}

/**
 * Holztür (Kündekâri, ADR 0055): Beim Rollen gleiten zwei Flügel auseinander, dahinter steht der Text im warmen Licht. Der
 * Text ist immer da – ohne Rollsteuerung oder bei reduzierter Bewegung steht die Tür schon offen, bei Tastaturfokus geht
 * sie auf (`holztuer`, globals.css). Die Flügel sind Bild.
 */
export function Holztuer({ children, titelId }: { children: ReactNode; titelId: string }) {
  return (
    <section aria-labelledby={titelId} className="holztuer">
      <div className="holztuer-buehne goldbuehne relative isolate grid items-center overflow-clip text-tinte">
        <div className="mx-auto w-full max-w-(--container-inhalt) px-4 py-abschnitt md:px-8 md:max-lg:px-20">{children}</div>
        <div aria-hidden className="tuerfluegel holztuer-fluegel pointer-events-none absolute inset-0 z-10 print:hidden">
          <Fluegel seite="links" />
          <Fluegel seite="rechts" />
        </div>
      </div>
    </section>
  );
}
