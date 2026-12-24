'use client';
'use no memo';

import { lazy, Suspense, useState, type ReactNode } from 'react';
import type { PushTexte, PushThemaSchluessel } from './PushEinstellungen';

const PushEinstellungen = lazy(() => import('./PushEinstellungen').then((m) => ({ default: m.PushEinstellungen })));

/**
 * Einstieg „Erinnerung an die Gebetszeiten“ (ADR 0034): nur ein Knopf im ersten Code; die Einstellungen laden erst
 * nach dem Klick. Erscheint nur, wenn Push eingeschaltet und ein VAPID-Schlüssel gesetzt ist.
 */
export function PushStart({
  titel,
  einleitung,
  knopf,
  symbol,
  ...props
}: {
  titel: string;
  einleitung: string;
  knopf: string;
  symbol: ReactNode;
  texte: PushTexte;
  oeffentlich: string;
  themen: readonly PushThemaSchluessel[];
  gebete: Record<string, string>;
  sprache: 'de' | 'tr' | 'en';
}) {
  const [offen, setOffen] = useState(false);
  return (
    <section aria-labelledby="push-titel" className="flex flex-col gap-6 border-t-2 border-tinte pt-5 print:hidden">
      <div className="flex max-w-text flex-col gap-2">
        <h2 id="push-titel" className="flex items-center gap-3 text-30 leading-tight font-bold md:text-36">
          {symbol}
          {titel}
        </h2>
        <p className="text-20 leading-einleitung">{einleitung}</p>
      </div>
      {offen ? (
        <Suspense fallback={<p className="min-h-12 text-tinte-2">{props.texte.laedt}</p>}>
          <PushEinstellungen {...props} />
        </Suspense>
      ) : (
        <button
          type="button"
          onClick={() => setOffen(true)}
          className="inline-flex min-h-14 druck cursor-pointer items-center self-start rounded-pill bg-gruen-950 px-8 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
        >
          {knopf}
        </button>
      )}
    </section>
  );
}
