/**
 * Der Takt der Zustandswechsel (ADR 0055, „Flüssig“): Was an Ort und Stelle wechselt, steht nach höchstens 350 ms. Die Dauern
 * stehen hier noch einmal als Zahl, weil der Bau die CSS-Zeitwerte kürzt; `tests/unit/takt.test.ts` hält sie gleich.
 */
/** wie `--dauer-rueckmeldung` */
export const RUECKMELDUNG = 150;
/** wie `--dauer-wechsel` */
export const WECHSEL = 320;
/** neue Einträge */
const EINTRITT = 180;
/** So lange warten neue Einträge, wenn alte gerade gehen */
const LUFT = 90;
const STUFE = 20;
const STUFEN = 4;

export const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const kurve = () => getComputedStyle(document.documentElement).getPropertyValue('--ease-eintritt').trim() || 'ease-out';

/** Auftritt des `nr`-ten neuen Eintrags; `geht`: Es blenden gerade andere aus */
export const eintritt = (nr: number, geht: boolean) => ({
  duration: EINTRITT,
  delay: (geht ? LUFT : 0) + Math.min(nr, STUFEN) * STUFE,
});

/** Weg einer Kante von `alt` nach `neu` als Versatz zur neuen Lage. Was hinter dem Fensterrand läge, wird am Rand gekappt. */
export const kante = (alt: number, neu: number, hoehe: number): [number, number] => {
  const sicht = (y: number) => Math.max(0, Math.min(y, hoehe));
  return [sicht(alt) - neu, sicht(neu) - neu];
};

/** Für Übergänge des ganzen Bilds: nie im Hintergrund, nie bei reduzierter Bewegung, nie über einem laufenden Wechsel */
export const darfUebergang = () => {
  const w = document.documentElement.dataset;
  return (
    typeof document.startViewTransition === 'function' &&
    document.visibilityState === 'visible' &&
    w.uebergang === undefined &&
    w.richtung === undefined &&
    !ruhig()
  );
};
