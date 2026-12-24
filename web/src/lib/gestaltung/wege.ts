/** Wohin ein Verweis führt (Seitenwechsel, ADR 0055 „Flüssig“): reine Funktionen, die jede Seite sofort braucht. */

/** Tiefe eines Pfads ohne Sprachpräfix: „/tr/kuran/2“ → 2, „/“ → 0. */
export function pfadTiefe(pfad: string): number {
  return pfad
    .split('/')
    .filter(Boolean)
    .filter((teil, i) => !(i === 0 && (teil === 'tr' || teil === 'en' || teil === 'de'))).length;
}

/** B-26: Richtung des Seitenwechsels – tiefer und seitlich von oben, höher von unten. */
export function richtungZwischen(von: string, nach: string): 'tiefer' | 'hoeher' | 'seitlich' {
  const a = pfadTiefe(von);
  const b = pfadTiefe(nach);
  return b > a ? 'tiefer' : b < a ? 'hoeher' : 'seitlich';
}

/**
 * Ziele ohne Seitenwechsel-Übergang: die Verwaltung (auch mit Sprachpräfix). Sie hat einen eigenen Rahmen ohne `seite`
 * und `kopf` – der Übergang wartete dort bis zur Höchstzeit auf einen Seitenrahmen, und der Rundgang der Vorführung
 * (ADR 0051) ist sehr lang: Die alte Seite blieb sekundenlang über der neuen stehen. Dort bleibt es beim normalen Klick.
 */
export function ohneUebergang(pfad: string): boolean {
  return /^\/(?:(?:de|tr|en)\/)?verwaltung(?:\/|$)/.test(pfad);
}

/** Interner Verweis mit Seitenwechsel: gleiche Herkunft, anderes Ziel, kein Download, kein neues Fenster, nicht in die Verwaltung. */
export type Weg = { link: HTMLAnchorElement; url: URL; ziel: string };
export function internesZiel(e: Event): Weg | null {
  const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement)) return null;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return null;
  // Das Band „So geht das“ und die Verweise in seinem Blatt bleiben auf dieser Seite. Nur ohne JavaScript führen sie weg.
  if (link.matches('[role="button"], [data-kapitelsprung]')) return null;
  const url = new URL(link.href, location.href);
  const ziel = url.pathname + url.search;
  if (url.origin !== location.origin || ziel === location.pathname + location.search || ohneUebergang(url.pathname)) return null;
  return { link, url, ziel };
}

/** Verweis auf dieselbe Seite in einer anderen Sprache (Sprachwahl, Telefonmenü, Hinweisfenster): Er nennt sie als `lang` und `hrefLang`. */
export const istSprachwahl = (link: HTMLAnchorElement) => link.lang !== '' && link.lang === link.hreflang;

/**
 * Führt der Klick im selben Fenster auf eine andere Seite, die der Browser oder next/link selbst öffnet (Verwaltung, fremde
 * Adresse)? Dann ist ein noch wartender Wechsel überholt.
 */
export function verlaesstSeite(e: Event): boolean {
  const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== '_self') || link.hasAttribute('download')) return false;
  const url = new URL(link.href, location.href);
  return (
    url.protocol.startsWith('http') && url.origin + url.pathname + url.search !== location.origin + location.pathname + location.search
  );
}
