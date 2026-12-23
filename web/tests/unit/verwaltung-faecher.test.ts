import { describe, expect, it } from 'vitest';
import sprungwand from '../../messages/verwaltung/sprungwand.json';
import { FAECHER, fachVon, MODULE, modulZu } from '../../src/components/verwaltung/shell/module';

/** Fächer der Seitenleiste (Auftrag Welle 14): jedes Modul liegt in genau einem Fach, die Rechte hängen allein am Modul. */
describe('Fächer der Verwaltung', () => {
  it('ordnet jedes Modul einem Fach zu; nur Übersicht und Gemeinde im Blick stehen darüber', () => {
    expect(MODULE.filter((m) => !m.fach).map((m) => m.schluessel)).toEqual(['uebersicht', 'gemeindeImBlick']);
    expect(new Set(MODULE.flatMap((m) => m.fach ?? []))).toEqual(new Set(FAECHER));
  });

  it('hält die Module eines Fachs in der Liste beisammen und die Fächer in ihrer Reihenfolge', () => {
    const folge = MODULE.flatMap((m) => m.fach ?? []).filter((f, i, alle) => f !== alle[i - 1]);
    expect(folge).toEqual([...FAECHER]);
  });

  it('nennt jedes Fach mit Namen und Kurznamen', () => {
    expect(Object.keys(sprungwand.sprungwand.fach)).toEqual([...FAECHER]);
    expect(Object.keys(sprungwand.sprungwand.fachKurz)).toEqual([...FAECHER]);
  });

  it('findet zum Pfad einer Unterseite Modul und Fach', () => {
    expect(modulZu('/verwaltung/lernende/tabelle')?.schluessel).toBe('lernende');
    expect(fachVon('tickets')).toBe('kommunikation');
  });
});
