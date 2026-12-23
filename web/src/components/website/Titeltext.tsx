import { Fragment } from 'react';

/** Bis zu dieser Länge passt ein Wort mit Bindestrich auch im schmalsten Titelfeld ab lg in eine Zeile */
const LAENGE = 16;

/**
 * Titel, in dem kurze Wörter mit Bindestrich ab lg zusammenbleiben: „Student / Pre-Registration“ statt „Student Pre- / Registration“
 * (Browser brechen nach jedem Bindestrich um). Lange wie „Schüler-Voranmeldung“ dürfen weiter am Bindestrich umbrechen.
 */
export function Titeltext({ children }: { children: string }) {
  if (!children.includes('-')) return children;
  return children.split(/(\s+)/).map((wort, i) =>
    /\S-\S/.test(wort) && wort.length <= LAENGE ? (
      <span key={i} className="lg:whitespace-nowrap">
        {wort}
      </span>
    ) : (
      <Fragment key={i}>{wort}</Fragment>
    ),
  );
}
