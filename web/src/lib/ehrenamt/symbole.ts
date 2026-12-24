import type { DingName } from '@/components/website/ornament/Dinge';

/**
 * Geräte an der Dienstwand (Ehrenamt). Rein, ohne Datenbank: Verwaltung, Mein Bereich und die öffentlichen Seiten nehmen dieselbe
 * Liste. Sie muss der CHECK-Regel `dienst_symbol` der Migration 0026 gleichen (`tests/unit/ehrenamt-symbole.test.ts`). Das Wort
 * dazu steht in `messages/bereiche/ehrenamt.json` unter `ehrenamt.symbol`; öffentlich erscheint nur dieses Wort, nie ein
 * eingegebener Titel.
 */
export const SYMBOLE = ['tee', 'kueche', 'putzen', 'aufbau', 'schluessel', 'empfang', 'handwerk'] as const;
export type DienstSymbol = (typeof SYMBOLE)[number];

/**
 * Speisen auf der gemeinsamen Tafel (Welle 30), in der Reihenfolge, in der gegessen wird. Sie liegen in derselben Spalte
 * `dienst.symbol` (CHECK-Regel der Migration 0027), hängen aber nie an der Dienstwand: Jede Zeile gehört zur Tafel einer
 * Veranstaltung (`lib/ehrenamt/tafel.ts`). Wörter unter `tafel.speise` in `messages/bereiche/tafel.json`.
 */
export const SPEISEN = ['datteln', 'suppe', 'salat', 'warmes', 'brot', 'suesses', 'obst', 'getraenke'] as const;
export type Speise = (typeof SPEISEN)[number];
export const istSpeise = (wert: string): wert is Speise => (SPEISEN as readonly string[]).includes(wert);
/** So viele Teller hat eine Speise höchstens */
export const HOECHSTENS_TELLER = 12;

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
