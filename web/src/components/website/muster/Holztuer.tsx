import type { ReactNode } from 'react';
import { kachel } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

/** Töne der Holzstücke: Hauptstern, zweite und dritte Form */
const STUECKE = ['var(--color-koralle)', 'var(--color-tuerkis)', 'var(--color-gruen-700)'];

function Fluegel({ seite }: { seite: 'links' | 'rechts' }) {
  const k = kachel('tuer72', 260);
  const id = `holztuer-${seite}`;
  return (
    <span data-seite={seite} className="absolute inset-y-0 block w-[calc(50%+1px)] overflow-clip bg-gruen-950 p-3 md:p-6">
      <span className="relative block size-full overflow-clip border-4 border-gold">
        <svg aria-hidden="true" className="absolute inset-0 size-full">
          <defs>
            <pattern id={id} width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse">
              {k.flaechen.map((d, i) => (
                <path key={i} d={d} style={{ fill: STUECKE[Math.min(i, 2)] }} />
              ))}
              {/* Leisten: dunkle Nut, darauf der goldene Steg */}
              <g fill="none" strokeLinejoin="round">
                <path d={k.linien} strokeWidth={13} className="stroke-gruen-950" />
                <path d={k.linien} strokeWidth={5} className="stroke-gold" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
      </span>
      <span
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
      <div className="holztuer-buehne relative isolate grid items-center overflow-clip bg-gold text-tinte">
        <div className="mx-auto w-full max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">{children}</div>
        <div aria-hidden className="tuerfluegel holztuer-fluegel pointer-events-none absolute inset-0 z-10 print:hidden">
          <Fluegel seite="links" />
          <Fluegel seite="rechts" />
        </div>
      </div>
    </section>
  );
}
