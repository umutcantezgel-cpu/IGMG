import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Speisenvorrat } from '@/components/ehrenamt/Speisen';
import { Gedeck } from '@/components/ehrenamt/Tafelteile';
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

  it('jede Speise hat eine Zeichnung, einen leeren Teller und einen Umriss, und der Vorrat bringt nur die gebrauchten', () => {
    const alle = renderToStaticMarkup(createElement(Speisenvorrat, { speisen: SPEISEN }));
    for (const s of SPEISEN) for (const teil of ['', '-leer', '-form']) expect(alle).toContain(`<symbol id="tafel-${s}${teil}"`);
    const wenige = renderToStaticMarkup(createElement(Speisenvorrat, { speisen: ['suppe', 'suppe'] as const }));
    expect(wenige.match(/id="tafel-suppe"/g)).toHaveLength(1);
    expect(wenige).not.toContain('tafel-brot');
  });

  it('das Gedeck zählt richtig: zuerst die anderen, dann der eigene, dann die leeren', () => {
    const staende = (vergeben: number, eigener?: boolean) =>
      [
        ...renderToStaticMarkup(createElement(Gedeck, { speise: 'suppe', teller: 4, vergeben, eigener })).matchAll(/data-teller="(\w+)"/g),
      ].map((m) => m[1]);
    expect(staende(2, true)).toEqual(['voll', 'voll', 'eigen', 'leer']);
    expect(staende(0)).toEqual(['leer', 'leer', 'leer', 'leer']);
    // Mehr Zusagen als Teller gibt es nicht; der eigene bleibt sichtbar
    expect(staende(9, true)).toEqual(['voll', 'voll', 'voll', 'eigen']);
  });

  it('Unbekanntes wird zum Werkzeug statt zum Fehler', () => {
    expect(symbolAus('tee')).toBe('tee');
    expect(symbolAus('rakete')).toBe('handwerk');
  });
});
