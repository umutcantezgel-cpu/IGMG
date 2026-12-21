import { describe, expect, it } from 'vitest';
import { alsCsv, alsJson, exportDaten, NIE_EXPORTIEREN, type ExportZeile } from '@/lib/eingaenge/export';

/**
 * Export der Eingänge (C08, G-07, ADR 0054): Bankverbindung und Gesundheitsangaben einer Anmeldung mit Beitrag stehen
 * nie in einer Exportdatei – weder als CSV noch als JSON; statt ihrer höchstens die Spalte `sepa` (ja/nein).
 * Testdaten fiktiv (G-04).
 */
const zeile = (daten: Record<string, unknown>, id = 'e1'): ExportZeile => ({
  id,
  art: 'voranmeldung',
  status: 'neu',
  sprache: 'de',
  erstelltAm: '2026-12-01T10:00:00.000Z',
  bezug: '',
  daten,
});
const MIT_BEITRAG = {
  vorname: 'Testkind',
  klasse: 'kindergarten',
  gesundheit: 'Testangabe Gesundheit',
  einwilligungGesundheit: 'ja',
  kontoinhaber: 'Testperson Kontoinhaber',
  bank: 'Testbank Beispiel',
  iban: 'DE02120300000000202051',
  einwilligungSepa: 'ja',
};

describe('Export ohne Bank- und Gesundheitsdaten', () => {
  it('exportDaten: verbotene Felder weg, `sepa` = ja; ohne Bankverbindung unverändert', () => {
    const aus = exportDaten(MIT_BEITRAG);
    for (const k of NIE_EXPORTIEREN) expect(aus).not.toHaveProperty(k);
    expect(aus).toMatchObject({ vorname: 'Testkind', einwilligungSepa: 'ja', sepa: 'ja' });
    const alt = { vorname: 'Testkind', klasse: 'grundkurs' };
    expect(exportDaten(alt)).toBe(alt);
    expect(exportDaten({ vorname: 'Testkind', iban: '' })).toEqual({ vorname: 'Testkind', sepa: 'nein' });
    // Zweimal angewendet ändert nichts mehr
    expect(exportDaten(aus)).toEqual(aus);
  });

  it('CSV: keine Spalte und kein Wert aus Bank- oder Gesundheitsdaten, Spalte `sepa`', () => {
    const csv = alsCsv([zeile(MIT_BEITRAG), zeile({ vorname: 'Testkind Zwei', klasse: 'grundkurs' }, 'e2')]);
    const [kopf] = csv.replace(/^\uFEFF/, '').split('\r\n');
    const spalten = kopf.split(';');
    for (const k of NIE_EXPORTIEREN) expect(spalten).not.toContain(k);
    expect(spalten).toContain('sepa');
    for (const wert of ['DE02', '202051', 'Testangabe Gesundheit', 'Testperson Kontoinhaber', 'Testbank Beispiel'])
      expect(csv).not.toContain(wert);
  });

  it('JSON (auch der Einzelexport aus dem Detail): ebenso ohne diese Felder', () => {
    const json = alsJson([zeile(MIT_BEITRAG)]);
    const [z] = JSON.parse(json) as ExportZeile[];
    for (const k of NIE_EXPORTIEREN) expect(z.daten).not.toHaveProperty(k);
    expect(z.daten.sepa).toBe('ja');
    expect(json).not.toContain('202051');
    expect(json).not.toContain('Testangabe Gesundheit');
  });
});
