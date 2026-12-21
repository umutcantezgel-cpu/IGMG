'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Klebende Speicherleisten der Editoren (Reihenfolge, Menüs, Seiten) und WCAG 2.4.11 „Fokus nicht verdeckt“.
 *
 * - `useLeistenAbstand`: Solange die Leiste steht, hält `scroll-padding-bottom` des Dokuments (gemessene Leistenhöhe plus
 *   `--spacing` × 4) jedes Element, das der Browser ins Bild holt, oberhalb der Leiste – beim Tab-Schritt wie beim
 *   `scrollIntoView` unten. Dazu steht die gemessene Höhe als `--leiste-hoehe` am Dokument: Eigene Scrollbereiche, die
 *   neben der Leiste kleben (Stufen-Spalte des Lehrplan-Planers), enden damit über ihr
 *   (`max-h-[calc(100svh-var(--leiste-hoehe,0px))]`) – `scroll-padding` des Dokuments wirkt in ihnen nicht.
 * - `fokussiereSichtbar`: Nach dem Verschieben bleibt der Fokus am Knopf, der Knopf wandert aber mit seinem Eintrag.
 *   `focus()` allein holt ihn nicht ins Bild (ist er schon fokussiert, scrollt der Browser gar nicht), er lag dann unter
 *   der Leiste oder unterhalb des Fensters (Stufe-C-Nachprüfung 2, Z-07). Deshalb danach `scrollIntoView` mit
 *   `block: 'nearest'` (achtet auf `scroll-padding`); bei reduzierter Bewegung ohne weiches Scrollen.
 */
export function useLeistenAbstand(leisteRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const leiste = leisteRef.current;
    if (!leiste) return;
    const html = document.documentElement;
    const vorher = html.style.scrollPaddingBottom;
    const vorherHoehe = html.style.getPropertyValue('--leiste-hoehe');
    const setze = () => {
      const hoehe = Math.ceil(leiste.getBoundingClientRect().height);
      html.style.scrollPaddingBottom = `calc(${hoehe}px + var(--spacing) * 4)`;
      html.style.setProperty('--leiste-hoehe', `${hoehe}px`);
    };
    setze();
    const beobachter = new ResizeObserver(setze);
    beobachter.observe(leiste);
    return () => {
      beobachter.disconnect();
      html.style.scrollPaddingBottom = vorher;
      if (vorherHoehe) html.style.setProperty('--leiste-hoehe', vorherHoehe);
      else html.style.removeProperty('--leiste-hoehe');
    };
  }, [leisteRef]);
}

/** Fokus auf `el` setzen und es vollständig ins Bild holen (über der Speicherleiste). Ohne Element: `false`. */
export function fokussiereSichtbar(el: HTMLElement | null | undefined): boolean {
  if (!el) return false;
  el.focus({ preventScroll: true });
  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: ruhig ? 'auto' : 'smooth' });
  return true;
}
