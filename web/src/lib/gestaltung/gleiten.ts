/** Dauer wie `--dauer-geste`; der Wert der Eigenschaft wird beim Bau gekürzt und taugt nicht zum Rechnen */
const DAUER = 480;
const VERSATZ = 40;
/** Wie `--dauer-rueckmeldung`: Wegfallende Einträge gehen, dann erst kommen die neuen */
const ABGANG = 150;
/** So weit reicht die Bewegung: der Inhalt der Seite oder ein Fenster darüber */
const RAHMEN = 'main, [popover], body';

/**
 * Eine Liste wechselt ihre Auswahl (ADR 0055, „Flüssig“ Nr. 16): Einträge, die bleiben, gleiten an ihren neuen Platz, neue kommen
 * nacheinander dazu, sobald die anderen unterwegs sind, wegfallende blenden kurz aus, und alles unter der Liste rückt mit.
 * Einträge tragen `data-gleitet` mit einer Kennung, die vor und nach dem Wechsel gleich ist; ihre Elemente dürfen dabei neu entstehen. `wechsel` muss die Seite sofort ändern (`flushSync`).
 * Bewegt wird nur `translate` und `opacity`; mit reduzierter Bewegung wechselt die Liste ohne Weg.
 */
export function gleite(flaeche: HTMLElement | null, wechsel: () => void, dauer = DAUER): void {
  if (!flaeche || matchMedia('(prefers-reduced-motion: reduce)').matches) return wechsel();
  const eintraege = () => [...flaeche.querySelectorAll<HTMLElement>('[data-gleitet]')];
  const imBild = (r: DOMRect) => r.top < innerHeight && r.bottom > 0;
  const alte = eintraege().map((e) => ({ e, id: e.dataset.gleitet, lage: e.getBoundingClientRect() }));
  const vorher = new Map(alte.map((a) => [a.id, a.lage]));
  const abbilder = alte.filter((a) => imBild(a.lage)).map((a) => ({ ...a, bild: a.e.cloneNode(true) as HTMLElement }));
  const ende = flaeche.getBoundingClientRect().bottom;
  wechsel();
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease-eintritt').trim() || 'ease-out';
  const weg = (e: Element, y: number, x = 0) => (x || y) && e.animate({ translate: [`${x}px ${y}px`, '0 0'] }, { duration: dauer, easing });
  // Erst alles messen, dann bewegen: so rechnet der Browser die Seite nur einmal
  const lagen = eintraege().map((e) => ({ e, neu: e.getBoundingClientRect(), alt: vorher.get(e.dataset.gleitet) }));
  const schub = Math.max(-innerHeight, Math.min(innerHeight, ende - flaeche.getBoundingClientRect().bottom));
  const bleibt = lagen.some((l) => l.alt);
  let neue = 0;
  for (const { e, neu, alt } of lagen) {
    if (alt && (imBild(alt) || imBild(neu))) weg(e, alt.top - neu.top, alt.left - neu.left);
    else if (!alt && imBild(neu))
      e.animate(
        { opacity: [0, 1], translate: ['0 1.5rem', '0 0'] },
        { duration: dauer, delay: (bleibt ? ABGANG * 0.6 : 0) + Math.min(neue++, 8) * VERSATZ, easing, fill: 'backwards' },
      );
  }
  for (let e: Element | null = flaeche; schub && e && !e.matches(RAHMEN); e = e.parentElement)
    for (let n = e.nextElementSibling; n; n = n.nextElementSibling) weg(n, schub);
  const jetzt = new Set(lagen.map((l) => l.e.dataset.gleitet));
  for (const { id, lage, bild } of abbilder) if (!jetzt.has(id)) blendeAus(bild, lage, flaeche.closest(RAHMEN));
}

/** Abbild eines Eintrags, der wegfällt: steht noch einen Augenblick an seiner Stelle, für Zeiger und Hilfstechnik nicht da */
function blendeAus(bild: HTMLElement, { left, top, width, height }: DOMRect, rahmen: Element | null) {
  bild.inert = true;
  bild.setAttribute('aria-hidden', 'true');
  bild.removeAttribute('data-gleitet');
  Object.assign(bild.style, {
    position: 'fixed',
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    margin: '0',
    listStyle: 'none',
  });
  rahmen?.append(bild);
  bild.animate({ opacity: [1, 0] }, { duration: ABGANG, easing: 'ease-in', fill: 'forwards' }).finished.finally(() => bild.remove());
}
