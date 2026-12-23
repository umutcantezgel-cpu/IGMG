'use client';

import { useFehlerTexte } from '@/components/lernapp/FehlerTexte';
import { Fliesenwand } from '@/components/lernapp/Leerfeld';

/**
 * Fehlerseite der Lern-App (ADR 0037 Nr. 2): eigene Gestalt, Texte in der Oberflächensprache aus dem Wurzel-Layout
 * (`FehlerTexteAnbieter`, kein next-intl im Client); `lang` und `dir` setzt das Wurzel-Layout. „Erneut versuchen“
 * rendert den Abschnitt neu. Fehler im Wurzel-Layout selbst fängt `app/global-error.tsx`.
 */
export default function LernAppFehler({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useFehlerTexte();
  if (!t) return null;
  return (
    <main id="inhalt" className="flex min-h-svh flex-col justify-between gap-10 bg-gruen-950 pt-abschnitt-klein pb-6 text-weiss md:pb-10">
      <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col items-start gap-6 px-4 md:px-8">
        <h1 className="text-display-1 text-balance">{t.titel}</h1>
        <p className="max-w-einleitung text-20 leading-einleitung text-gruen-100">{t.text}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-14 druck cursor-pointer items-center rounded-pill bg-gold px-8 text-20 font-bold text-tinte outline-weiss hover:bg-weiss hover:text-tinte"
          >
            {t.nochmal}
          </button>
          <a
            href={t.startAdresse}
            className="inline-flex min-h-14 druck items-center rounded-pill border-2 border-weiss px-6 text-20 font-bold text-weiss no-underline outline-weiss hover:bg-weiss hover:text-tinte"
          >
            {t.start}
          </a>
        </div>
      </div>
      <Fliesenwand lage="lose" breit />
    </main>
  );
}
