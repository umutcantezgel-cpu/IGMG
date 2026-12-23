import { useLayoutEffect } from 'react';

/**
 * Ruhige Ansicht (`html[data-lektion]`, `lernapp.css`): Kopf der Website, Leiste der Lern-App und Fuß weichen nur, solange
 * wirklich geübt wird. Vor dem ersten Zeichnen rät die Seite (`RUHE_WIEDERHOLEN`, Üben mit `?l=`); sobald der Stand vom Gerät
 * da ist, steht fest, ob eine Übung läuft – ohne sie kommt im selben Bild der ganze Rahmen zurück. `null`: noch offen.
 */
export function useRuhe(uebungLaeuft: boolean | null): void {
  useLayoutEffect(() => {
    if (uebungLaeuft !== null) document.documentElement.toggleAttribute('data-lektion', uebungLaeuft);
  }, [uebungLaeuft]);
}
