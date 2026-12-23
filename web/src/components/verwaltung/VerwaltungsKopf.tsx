import { type ReactNode, Suspense } from 'react';
import { ModulFliese } from './shell/ModulFliese';

/**
 * Kopf jeder Verwaltungsseite (H-B06): Kennung der Gruppe, Titel als h1 im Display, optional
 * eine Einleitung im Lesemaß und rechts eine Aktion (Knopf). Auf dem Telefon steht die Aktion in voller Breite unter dem
 * Titel, und der Kopf rückt an den Rücksprung darüber heran.
 * Links die Fliese des Bereichs (`ModulFliese`). Die Kennung ist die Gruppe des Moduls (`shell.gruppe.<gruppe>`), die Übersicht nennt „Verwaltung“.
 */
export function VerwaltungsKopf({
  titel,
  kennung,
  einleitung,
  aktion,
  titelLang,
}: {
  titel: string;
  kennung?: string;
  einleitung?: ReactNode;
  aktion?: ReactNode;
  titelLang?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 max-md:[&>[data-slot=button]]:w-full max-md:[a+&]:-mt-6">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 items-center gap-4 md:gap-5">
          <Suspense>
            <ModulFliese />
          </Suspense>
          <div className="flex min-w-0 flex-col">
            {kennung ? <span className="text-18 font-bold text-tinte-2">{kennung}</span> : null}
            <h1 lang={titelLang} className="text-display-2 font-bold">
              {titel}
            </h1>
          </div>
        </div>
        {einleitung ? (
          <p className="max-w-einleitung text-18 leading-snug text-pretty text-tinte-2 md:text-20 md:leading-einleitung">{einleitung}</p>
        ) : null}
      </div>
      {aktion}
    </div>
  );
}
