import '@/app/gestaltung/heft.css';
import type { ReactNode } from 'react';

/**
 * Das Heft des Kindes (Welle 28): Stufen, Hifz, Lernwoche und Anwesenheit als Seiten eines gehefteten Schulhefts – grüner Deckel mit
 * Namensschild, am Rücken der goldene Faden. Es zeigt nur, was eingetragen ist.
 */
export function Heft({ titel, name, children }: { titel: string; name: string; children: ReactNode }) {
  return (
    <section id="heft" aria-labelledby="heft-titel" className="schulheft scroll-mt-6">
      <div className="schulheft-deckel">
        <div data-taglicht="" className="schulheft-schild">
          <h2 id="heft-titel" className="text-24 leading-tight font-bold md:text-30">
            {titel}
          </h2>
          <p aria-hidden className="text-18">
            {name}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** Eine Seite im Heft; `id` ist das Sprungziel, `rechts` steht neben der Überschrift */
export function Heftseite({ id, titel, rechts, children }: { id: string; titel: string; rechts?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titel`} className="schulheft-seite scroll-mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 id={`${id}-titel`} className="text-20 font-bold md:text-24">
          {titel}
        </h3>
        {rechts ? <p className="text-16 text-tinte-2">{rechts}</p> : null}
      </div>
      {children}
    </section>
  );
}
