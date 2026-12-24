import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DINGNAMEN } from '@/components/website/ornament/Dinge';
import { SYMBOL_DING, symbolAus, SYMBOLE } from '@/lib/ehrenamt/symbole';
import texte from '../../messages/bereiche/ehrenamt.json';

/** Geräte der Dienstwand: Die Liste im Code, die CHECK-Regel der Datenbank, die Zeichnungen und die Wörter gehören zusammen. */
describe('Geräte der Dienstwand', () => {
  it('die Liste gleicht der CHECK-Regel der Migration', () => {
    const migration = readFileSync(join(__dirname, '../../drizzle/migrations/0026_ehrenamt_dienste.sql'), 'utf8');
    const regel = /"dienst_symbol" CHECK \(([^;]*?)\);/.exec(migration)?.[1] ?? '';
    expect([...regel.matchAll(/'([a-z]+)'/g)].map((m) => m[1])).toEqual([...SYMBOLE]);
  });

  it('jedes Gerät hat eine Zeichnung und ein Wort in drei Sprachen', () => {
    for (const s of SYMBOLE) {
      expect(DINGNAMEN, s).toContain(SYMBOL_DING[s]);
      for (const sprache of ['de', 'tr', 'en'] as const) expect(texte[sprache].ehrenamt.symbol[s], `${sprache} ${s}`).toMatch(/\S/);
    }
    expect(new Set(Object.values(SYMBOL_DING)).size).toBe(SYMBOLE.length);
  });

  it('Unbekanntes wird zum Werkzeug statt zum Fehler', () => {
    expect(symbolAus('tee')).toBe('tee');
    expect(symbolAus('rakete')).toBe('handwerk');
  });
});
