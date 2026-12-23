import { describe, expect, it } from 'vitest';
import texte from '../../messages/bereiche/ramadankalender.json';
import { buchstabeFuer } from '@/lib/elifbe/alphabet';
import { fensterTage } from '@/lib/ramadankalender/tage';

describe('Ramadankalender für Kinder (ADR 0055)', () => {
  it.each([
    [29, 26],
    [30, 26],
    [29, 27],
  ])('hat bei %i Tagen je Tag ein eigenes Fenster, die Kadir-Nacht am %i. und den Schluss am letzten Tag', (anzahl, kadir) => {
    const tage = fensterTage(anzahl, kadir);
    expect(new Set(tage.map((t) => t.schluessel)).size).toBe(anzahl);
    expect(tage[kadir - 1]?.schluessel).toBe('nacht');
    expect(tage.at(-1)?.schluessel).toBe('schluss');
    expect(tage[13]?.schluessel).toBe('vollmond');
  });
  it('kennt zu jedem Fenster Titel und Satz in drei Sprachen und jeden Buchstaben', () => {
    for (const tag of fensterTage(30, 26)) {
      for (const sprache of ['de', 'tr', 'en'] as const) {
        const eintrag = (texte[sprache].ramadankalender.tag as Record<string, { titel: string; text: string }>)[tag.schluessel];
        expect(eintrag?.titel, `${sprache}/${tag.schluessel}`).toBeTruthy();
        expect(eintrag?.text, `${sprache}/${tag.schluessel}`).toBeTruthy();
      }
      if (tag.art === 'buchstabe') expect(buchstabeFuer(tag.buchstabe)).toBeDefined();
    }
  });
});
