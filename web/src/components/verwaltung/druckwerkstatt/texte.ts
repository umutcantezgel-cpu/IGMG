import type json from '../../../../messages/verwaltung/druckwerkstatt.json';

/** Texte der Druckwerkstatt, wie sie in der Sprachdatei stehen (Verwaltung nur deutsch, ADR 0016) */
export type Texte = (typeof json)['druckwerkstatt'];

/** Setzt `{name}`-Werte ein */
export const setzeEin = (text: string, werte: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (ganz, k: string) => String(werte[k] ?? ganz));
