import type { ReactElement, ReactNode } from 'react';
import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import { kachel, type OrnamentArt } from '@/lib/ornament/geometrie';

/**
 * Fliesen als fertige Zeichnung (SVG-Text) für den Foyer-Bildschirm: Neue Folien kommen als JSON, der Browser soll aber keine
 * Muster rechnen. Gezeichnet wird mit demselben Bauteil wie auf der Website – ein Termin trägt hier dieselbe Fliese wie dort.
 * Nur auf dem Server; in die Zeichnung geht kein Text von außen ein (aus der Kennung entstehen nur Zahlen).
 */
const attribut = (name: string) =>
  name === 'className' ? 'class' : /^(stroke|fill)[A-Z]/.test(name) ? name.replace(/[A-Z]/g, (b) => `-${b.toLowerCase()}`) : name;

export function alsSvg(knoten: ReactNode): string {
  if (Array.isArray(knoten)) return knoten.map(alsSvg).join('');
  if (typeof knoten === 'string' || typeof knoten === 'number') return String(knoten);
  if (!knoten || typeof knoten !== 'object' || !('props' in knoten)) return '';
  const { type, props } = knoten as ReactElement<Record<string, unknown> & { children?: ReactNode }>;
  const { children, ...rest } = props;
  if (typeof type !== 'string') return alsSvg(children);
  const attribute = Object.entries(rest)
    .filter(([, w]) => typeof w === 'string' || typeof w === 'number')
    .map(([name, w]) => ` ${attribut(name)}="${w}"`)
    .join('');
  return `<${type}${attribute}>${alsSvg(children)}</${type}>`;
}

export const kachelzeichnung = (kennung: string, ton: FliesenTon = 'bunt'): string => alsSvg(Fliese({ kennung, ton }));

/** Liniennetz in der Schriftfarbe; Zeichenfläche wie die Bühne, damit es auf jedem Bildschirm mitwächst */
export function netzbild(art: OrnamentArt, groesse: number, strich: number, winkel?: number): string {
  const k = kachel(art, groesse, winkel);
  const id = `netz-${art}-${groesse}`;
  return (
    `<svg viewBox="0 0 1300 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>` +
    `<pattern id="${id}" width="${k.breite}" height="${k.hoehe}" patternUnits="userSpaceOnUse">` +
    `<path d="${k.linien}" fill="none" stroke="currentColor" stroke-width="${strich}" stroke-linejoin="round"/></pattern></defs>` +
    `<rect width="1300" height="700" fill="url(#${id})"/></svg>`
  );
}
