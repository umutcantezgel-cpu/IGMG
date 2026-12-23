/** Unsichtbarer Streifen, dessen Sichtbarkeit den Rollstand verrät */
function marke(ort: Element, lage: string, hoehe: string): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `position:absolute;${lage}:0;inset-inline-start:0;inline-size:1px;block-size:${hoehe};pointer-events:none;visibility:hidden`;
  ort.append(el);
  return el;
}

/**
 * Meldet, ob die Seite weiter als `ab` gerollt ist (`null`: gleich, ob) – und, mit `ende`, ob von diesem Bauteil (positioniert, z. B. der Fuß)
 * noch mehr als `ende.abstand` unter dem Fensterrand liegt. Zwei Marken und ein IntersectionObserver statt eines Zuhörers für
 * `scroll`: Wer dort `scrollY` oder `scrollHeight` liest, zwingt den Browser bei jedem Bild zu einer vollen Berechnung
 * (ADR 0055 „Flüssig“). Rückgabe: aufräumen.
 */
export function beobachteRollstand(
  ab: string | null,
  melde: (dort: boolean) => void,
  ende?: { von: Element; abstand: string },
): () => void {
  const oben = ab ? marke(document.body, 'inset-block-start', ab) : null;
  const unten = ende ? marke(ende.von, 'inset-block-end', ende.abstand) : null;
  const zuSehen = new Map<Element, boolean>(oben ? [[oben, true]] : []);
  const beobachter = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) zuSehen.set(e.target, e.isIntersecting);
    melde(![...zuSehen.values()].some(Boolean));
  });
  if (oben) beobachter.observe(oben);
  if (unten) beobachter.observe(unten);
  return () => {
    beobachter.disconnect();
    oben?.remove();
    unten?.remove();
  };
}
