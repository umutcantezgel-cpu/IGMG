import { richtung, type UiSprache } from '../typen';

export type Fachstand = 'leer' | 'gelegt' | 'geloest';

/**
 * Das leere Fach auf der Tafel: Hier gehört die Antwort hin. Die eigene Wahl liegt weiß darin, nach dem Prüfen setzt sich die
 * Lösung in Gold hinein („_ocuk“ wird „çocuk“). Nur zum Ansehen: Das Wort kommt aus `data-wort` (CSS), damit es für
 * Screenreader, Suche und Kopieren nicht doppelt dasteht; vorgelesen wird es bei der Antwort und in der Live-Region.
 */
export function Loesungsfach({
  wort,
  stand,
  sprache,
  im = 'satz',
}: {
  wort: string | null;
  stand: Fachstand;
  sprache: UiSprache;
  /** im Satz, im Wort (Buchstabe) oder als eigene Zeile unter der Vorgabe */
  im?: 'satz' | 'wort' | 'zeile';
}) {
  return (
    <span
      aria-hidden
      key={stand}
      lang={sprache}
      dir={richtung(sprache)}
      data-wort={wort ?? undefined}
      className={`loesungsfach loesungsfach-${im} ${stand === 'leer' ? '' : `loesungsfach-${stand}`} ${sprache === 'ar' ? 'font-arabic' : ''}`}
    />
  );
}
