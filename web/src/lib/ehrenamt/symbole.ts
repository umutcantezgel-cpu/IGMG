import type { DingName } from '@/components/website/ornament/Dinge';

/**
 * Geräte an der Dienstwand (Ehrenamt). Rein, ohne Datenbank: Verwaltung, Mein Bereich und die öffentlichen Seiten nehmen dieselbe
 * Liste. Sie muss der CHECK-Regel `dienst_symbol` der Migration 0026 gleichen (`tests/unit/ehrenamt-symbole.test.ts`). Das Wort
 * dazu steht in `messages/bereiche/ehrenamt.json` unter `ehrenamt.symbol`; öffentlich erscheint nur dieses Wort, nie ein
 * eingegebener Titel.
 */
export const SYMBOLE = ['tee', 'kueche', 'putzen', 'aufbau', 'schluessel', 'empfang', 'handwerk'] as const;
export type DienstSymbol = (typeof SYMBOLE)[number];

/** Zeichnung aus dem Bilderschatz je Gerät */
export const SYMBOL_DING: Record<DienstSymbol, DingName> = {
  tee: 'tee',
  kueche: 'kessel',
  putzen: 'besen',
  aufbau: 'stuhl',
  schluessel: 'schluessel',
  empfang: 'tuer',
  handwerk: 'werkzeug',
};

const istSymbol = (wert: string): wert is DienstSymbol => (SYMBOLE as readonly string[]).includes(wert);

/** Wert aus der Datenbank (Text mit CHECK) als Symbol; Unbekanntes wird zum Werkzeug, damit eine Seite nie daran scheitert */
export const symbolAus = (wert: string): DienstSymbol => (istSymbol(wert) ? wert : 'handwerk');
