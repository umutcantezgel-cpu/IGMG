/**
 * Licht auf der Glasur (ADR 0055 „Flüssig“ Nr. 19): Auf Flächen mit der Klasse `glanz` folgt ein weicher Schein dem Zeiger.
 * Ein Lauscher für die ganze Seite, höchstens eine Messung je Bild; das Nachlaufen macht der Übergang in CSS auf dem
 * Compositor. Nur mit Maus und nur ohne reduzierte Bewegung.
 */
export function beobachteGlanz(): () => void {
  if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return () => {};
  let flaeche: HTMLElement | null = null;
  let bild = 0;
  let x = 0;
  let y = 0;

  function zeichne() {
    bild = 0;
    if (!flaeche?.isConnected) return;
    const r = flaeche.getBoundingClientRect();
    flaeche.style.setProperty('--glanz-x', `${Math.round(x - r.left)}px`);
    flaeche.style.setProperty('--glanz-y', `${Math.round(y - r.top)}px`);
    // Beim Betreten springt der Schein an den Zeiger, erst danach läuft er nach
    if (flaeche.dataset.glanz === undefined) requestAnimationFrame(() => flaeche && (flaeche.dataset.glanz = ''));
  }

  function bewegt(e: PointerEvent) {
    const neu = e.target instanceof Element ? e.target.closest<HTMLElement>('.glanz') : null;
    if (neu !== flaeche) {
      if (flaeche) delete flaeche.dataset.glanz;
      flaeche = neu;
    }
    if (!flaeche) return;
    x = e.clientX;
    y = e.clientY;
    bild ||= requestAnimationFrame(zeichne);
  }

  document.addEventListener('pointermove', bewegt, { passive: true });
  return () => {
    document.removeEventListener('pointermove', bewegt);
    cancelAnimationFrame(bild);
  };
}
