/**
 * Das angetippte Wort wird zur Überschrift (ADR 0055, „Flüssig“): Heißt die neue Seite wie der Verweis im Menü oder in der Suche,
 * wandert das Wort an seinen Platz über der Seite. Verweise kennzeichnen es mit `data-titelwort`; ohne gleichlautende Überschrift
 * bleibt es beim gewöhnlichen Seitenwechsel.
 */
const NAME = 'titelwort';
const KLASSE = 'morph text wort';

/** Weiche Trennstellen zählen nicht mit, geschützte Leerzeichen sind Leerzeichen, Groß und Klein ist gleich */
export function gleichesWort(a: string, b: string, sprache: string): boolean {
  const glatt = (s: string) =>
    s
      .replace(/[\u00AD\u2060\u200B]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  return glatt(a).localeCompare(glatt(b), sprache, { sensitivity: 'accent' }) === 0;
}

function benenne(el: HTMLElement): () => void {
  const vorher = ['view-transition-name', 'view-transition-class'].map((n) => [n, el.style.getPropertyValue(n)] as const);
  el.style.setProperty('view-transition-name', NAME);
  el.style.setProperty('view-transition-class', KLASSE);
  return () => {
    for (const [name, wert] of vorher) el.style.setProperty(name, wert);
  };
}

/** Steht ganz im Fenster und in einem Stück (ein umbrochenes Wort hat zwei Kästen und lässt sich nicht aufnehmen) */
function imFenster(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 2 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
}

/** Das Wort im angetippten Verweis, wenn es gerade zu sehen ist */
export function nimmWort(link: Element): { text: string; loese: () => void } | undefined {
  const el = link.matches('[data-titelwort]') ? link : link.querySelector('[data-titelwort]');
  if (!(el instanceof HTMLElement) || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return undefined;
  if (el.getClientRects().length !== 1 || !imFenster(el)) return undefined;
  return { text: el.textContent, loese: benenne(el) };
}

/** Die Überschrift der neuen Seite, wenn sie genauso heißt. Liefert den Rückweg. */
export function setzeWort(seite: Element | undefined, text: string): (() => void) | undefined {
  const h1 = seite?.querySelector('h1');
  if (!h1 || !imFenster(h1) || !gleichesWort(h1.textContent, text, document.documentElement.lang)) return undefined;
  return benenne(h1);
}
