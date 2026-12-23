import { describe, expect, it } from 'vitest';
import { aktionsArt, nachTagen, wochenbeginn } from '@/components/verwaltung/audit/anzeige';

const zeile = (id: number, tag: string, aktion: string, haupt = 'Testperson', zweit: string | null = 'person@example.test') => ({
  id,
  tag,
  aktion,
  benutzer: { haupt, zweit },
});

describe('Protokoll am Telefon', () => {
  it('bündelt gleiche Vorgänge derselben Person je Tag, neueste zuerst, ohne einen Eintrag zu verlieren', () => {
    const zeilen = [
      zeile(9, 'Mi.', 'Eingang gelesen'),
      zeile(8, 'Mi.', 'Inhalt geändert'),
      zeile(7, 'Mi.', 'Eingang gelesen'),
      zeile(6, 'Mi.', 'Eingang gelesen', 'Testperson', 'andere@example.test'),
      zeile(5, 'Di.', 'Eingang gelesen'),
    ];
    const tage = nachTagen(zeilen);
    expect(tage.map((t) => [t.tag, t.anzahl])).toEqual([
      ['Mi.', 4],
      ['Di.', 1],
    ]);
    expect(tage[0].buendel.map((b) => b.map((z) => z.id))).toEqual([[9, 7], [8], [6]]);
    expect(tage.flatMap((t) => t.buendel.flat())).toHaveLength(zeilen.length);
  });

  it('ordnet Aktionen ihrem Zeichen zu', () => {
    expect(['benutzer.gelesen', 'lernende.tabelle_gelesen', 'eingang.exportiert'].map(aktionsArt)).toEqual([
      'einsicht',
      'einsicht',
      'einsicht',
    ]);
    expect(['anmeldung.fehlgeschlagen', 'konto.passkey_angelegt', 'einladung.erstellt'].map(aktionsArt)).toEqual([
      'zugang',
      'zugang',
      'zugang',
    ]);
    expect(['inhalt.papierkorb', 'einladung.widerrufen', 'benutzer.gesperrt'].map(aktionsArt)).toEqual([
      'entfernt',
      'entfernt',
      'entfernt',
    ]);
    expect(['benutzer.entsperrt', 'inhalt.geaendert', 'unbekannt'].map(aktionsArt)).toEqual(['aenderung', 'aenderung', 'aenderung']);
  });

  it('Woche beginnt am Montag, auch über den Jahreswechsel', () => {
    expect(wochenbeginn('2026-12-23')).toBe('2026-12-21');
    expect(wochenbeginn('2026-12-21')).toBe('2026-12-21');
    expect(wochenbeginn('2027-01-03')).toBe('2026-12-28');
  });
});
