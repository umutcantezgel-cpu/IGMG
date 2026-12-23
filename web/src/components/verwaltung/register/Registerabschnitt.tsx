import type { ReactNode } from 'react';

/**
 * Abschnitt einer Arbeitsseite wie in einem Register (ADR 0055): kräftige Linie, links steht, worum es geht, rechts
 * wird gearbeitet. Gleiche Bauweise wie die Formularabschnitte (`.formabschnitt` in gestaltung/verwaltung.css).
 */
export function Registerabschnitt({
  id,
  titel,
  einleitung,
  children,
}: {
  id: string;
  titel: string;
  /** Erklärung und Stand unter der Überschrift */
  einleitung?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="formabschnitt">
      <header className="flex flex-col gap-3">
        <h2 id={id} className="text-24 leading-tight font-bold">
          {titel}
        </h2>
        {einleitung}
      </header>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}
