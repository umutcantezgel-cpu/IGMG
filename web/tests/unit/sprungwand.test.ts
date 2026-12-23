import { describe, expect, it } from 'vitest';
import sprungwand from '../../messages/verwaltung/sprungwand.json';
import { rang } from '../../src/components/verwaltung/shell/Sprungwand';
import { MODULE } from '../../src/components/verwaltung/shell/module';

/** Sprungwand der Verwaltung (Strg+K, ADR 0055): Suche nach Namen und Alltagswörtern. */
describe('Sprungwand', () => {
  const tabelle = sprungwand.sprungwand.griff.schuelertabelle;

  it('findet über Namen, Alltagswort und mehrere Wörter, ohne Akzente und mit türkischem „ı“', () => {
    expect(rang(tabelle, 'schul')).toBe(0);
    expect(rang(tabelle, 'tabelle')).toBe(1);
    expect(rang(tabelle, 'EXCEL')).toBe(2);
    expect(rang(tabelle, 'excel schüler')).toBe(2);
    expect(rang({ label: 'Gruppen', auch: 'Klasse Sınıf' }, 'sinif')).toBe(2);
    expect(rang(tabelle, 'gibtesnicht')).toBe(-1);
  });

  it('kennt zu jedem Modul weitere Suchwörter', () => {
    expect(Object.keys(sprungwand.sprungwand.auch).sort()).toEqual(MODULE.map((m) => m.schluessel).sort());
  });
});
