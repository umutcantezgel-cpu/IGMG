import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DINGNAMEN } from '@/components/website/ornament/Dinge';
import { istSpeise, SPEISEN, SYMBOL_DING, symbolAus, SYMBOLE } from '@/lib/ehrenamt/symbole';
import texte from '../../messages/bereiche/ehrenamt.json';
import tafelTexte from '../../messages/bereiche/tafel.json';

/** Geräte der Dienstwand und Speisen der Tafel: Listen im Code, CHECK-Regel der Datenbank, Zeichnungen und Wörter gehören zusammen. */
describe('Geräte der Dienstwand und Speisen der Tafel', () => {
  it('die Listen gleichen der CHECK-Regel der jüngsten Migration dazu', () => {
    const migration = readFileSync(join(__dirname, '../../drizzle/migrations/0027_gemeinsame_tafel.sql'), 'utf8');
    const regel = /"dienst_symbol" CHECK \(([^;]*?)\);/.exec(migration)?.[1] ?? '';
    expect([...regel.matchAll(/'([a-z]+)'/g)].map((m) => m[1])).toEqual([...SYMBOLE, ...SPEISEN]);
  });

  it('jedes Gerät hat eine Zeichnung und ein Wort in drei Sprachen', () => {
    for (const s of SYMBOLE) {
      expect(DINGNAMEN, s).toContain(SYMBOL_DING[s]);
      for (const sprache of ['de', 'tr', 'en'] as const) expect(texte[sprache].ehrenamt.symbol[s], `${sprache} ${s}`).toMatch(/\S/);
    }
    expect(new Set(Object.values(SYMBOL_DING)).size).toBe(SYMBOLE.length);
  });

  it('jede Speise hat ein Wort in drei Sprachen und ist kein Gerät', () => {
    for (const s of SPEISEN) {
      for (const sprache of ['de', 'tr', 'en'] as const) expect(tafelTexte[sprache].tafel.speise[s], `${sprache} ${s}`).toMatch(/\S/);
      expect(istSpeise(s)).toBe(true);
      expect(SYMBOLE).not.toContain(s);
    }
    expect(istSpeise('tee')).toBe(false);
  });

  it('Unbekanntes wird zum Werkzeug statt zum Fehler', () => {
    expect(symbolAus('tee')).toBe('tee');
    expect(symbolAus('rakete')).toBe('handwerk');
  });
});
