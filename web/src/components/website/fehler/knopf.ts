/**
 * Sekundärer Knopf der Fehlerseiten und Zustände (REFERENZ §2): mindestens 48 px hoch, Rand 2 px Grün, fette Schrift,
 * Hover-Fläche Grün-50. Rückmeldung nach B-01: Farbe in `dauer-rueckmeldung`, Druck über `druck` (reduziert nur Farbe).
 * `transition` statt `transition-colors`, damit auch die Skalierung weich läuft.
 */
export const knopfRahmen =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border-2 border-gruen-700 bg-weiss px-5.5 font-bold text-gruen-800 no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-50 hover:text-gruen-800 druck';

/**
 * Primärer Knopf der Fehlerseite „nicht gefunden“ (H-B14): der eine Hauptweg, Grün gefüllt, dieselbe Höhe und
 * Rückmeldung wie `knopfRahmen`.
 */
export const knopfPrimaer =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-gruen-700 px-6 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss druck';

/** Knöpfe auf der Bühne der Zustandsseiten (ADR 0055): im Licht der Tageszeit, gefüllt bzw. mit Rand. */
export const knopfBuehne =
  'inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill bg-licht-knopf px-7 text-20 font-bold text-licht-knopf-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:text-licht-knopf-text hover:opacity-90';
export const knopfBuehneRand =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill border-2 border-licht-text/50 px-7 text-20 font-bold text-licht-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:border-licht-text hover:text-licht-text';
