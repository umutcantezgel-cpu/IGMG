/**
 * Der Augenblick (B-36, ADR 0055): Beginnt eine Gebetszeit, während die Seite offen ist, wächst der neue Himmel Fliese für
 * Fliese von unten über den alten. Aufdecken statt überblenden: Zwischen hellen und dunklen Tageszeiten wäre Text in jedem
 * Mischton zu blass. Bewegt wird nur die Fläche mit dem meisten sichtbaren Himmel, alles andere wechselt sofort.
 *
 * Nie beim Laden, nie im Hintergrund, nie bei reduzierter Bewegung oder während eines Seitenwechsels – dann schaltet
 * `umschalten` einfach um.
 */
let laeuft: ViewTransition | null = null;

/** Fläche (Kopf, Bühne, Fuß) mit dem meisten sichtbaren Himmel; Himmel mit eigenem, festem Licht zählen nicht. */
function buehne(): HTMLElement | null {
  let beste: HTMLElement | null = null;
  let flaeche = 0;
  for (const himmel of document.querySelectorAll('.himmel-raster')) {
    const kasten = himmel.parentElement;
    if (!kasten || kasten.closest('[data-licht]') !== document.documentElement) continue;
    const r = kasten.getBoundingClientRect();
    const sichtbar = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0)) * r.width;
    if (sichtbar > flaeche) {
      beste = kasten;
      flaeche = sichtbar;
    }
  }
  return beste;
}

export function wechsleHimmel(umschalten: () => void): void {
  const wurzel = document.documentElement;
  const ohne =
    typeof document.startViewTransition !== 'function' ||
    document.visibilityState !== 'visible' ||
    wurzel.dataset.uebergang !== undefined ||
    wurzel.dataset.richtung !== undefined ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kasten = ohne ? null : buehne();
  if (!kasten) {
    umschalten();
    return;
  }
  wurzel.dataset.uebergang = 'himmel';
  wurzel.style.setProperty('--strecke', `${Math.round(kasten.offsetHeight)}px`);
  kasten.style.setProperty('view-transition-name', 'himmel');
  const uebergang = document.startViewTransition(umschalten);
  laeuft = uebergang;
  void uebergang.finished.finally(() => {
    kasten.style.removeProperty('view-transition-name');
    // Ein Seitenwechsel kann inzwischen übernommen haben; sein Kennzeichen bleibt stehen
    if (laeuft !== uebergang) return;
    laeuft = null;
    wurzel.style.removeProperty('--strecke');
    if (wurzel.dataset.uebergang === 'himmel') delete wurzel.dataset.uebergang;
  });
}
