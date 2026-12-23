import type { CSSProperties } from 'react';
import daten from '@/lib/elifbe/glyphen.json';

const GEVIERT = daten.einheitenProGeviert;
/** Schriftlinie im Verhältnis zur Zeilenmitte: (Aufstieg + Abstieg) / 2, Abstieg ist negativ gespeichert. */
const LINIE = (daten.aufstieg + daten.abstieg) / 2 / GEVIERT;

/** Abstand der Schriftlinie von der Zeilenmitte in em – für Hilfslinien unter dem Buchstaben, unabhängig von der Zeilenhöhe. */
export const SCHRIFTLINIE = `${LINIE.toFixed(3)}em`;

/**
 * Optische Mitte: verschiebt ein Zeichen so, dass sein Umriss (nicht seine Zeile) mittig im Feld steht. Elif ragt weit über
 * die Schriftlinie, Cim weit darunter; ohne Ausgleich säßen beide schief im Stern. Maße aus `glyphen.json`.
 */
export function mitteStil(slug: string): CSSProperties | undefined {
  const g = (daten.glyphen as Record<string, { box: number[]; vorschub: number }>)[slug];
  if (!g) return undefined;
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = g.box;
  const x = (g.vorschub - x1 - x2) / 2 / GEVIERT;
  const y = -LINIE - (y1 + y2) / 2 / GEVIERT;
  return { translate: `${x.toFixed(3)}em ${y.toFixed(3)}em` };
}
