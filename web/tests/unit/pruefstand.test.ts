import { describe, expect, it } from 'vitest';
import { PRUEF_FELDER, pruefStand, standGesehen, type PruefstandArt } from '@/lib/religioes/pruefstand';

/** Prüfstand (ADR 0030 Nr. 9): Jedes geprüfte Feld zählt, alles andere nicht. Werte sind Platzhalter. */
const ARTEN = Object.keys(PRUEF_FELDER) as PruefstandArt[];
const zeile = (art: PruefstandArt, extra: Record<string, unknown> = {}) =>
  ({ ...Object.fromEntries(PRUEF_FELDER[art].map((f) => [f, { de: `[${f}]`, tr: '[tr]' }])), ...extra }) as never;

describe('Prüfstand', () => {
  it.each(ARTEN)('%s: jedes geprüfte Feld ändert den Stand', (art) => {
    const vorher = pruefStand(art, zeile(art));
    expect(vorher).toMatch(/^[0-9a-f]{64}$/);
    for (const feld of PRUEF_FELDER[art]) {
      expect(pruefStand(art, zeile(art, { [feld]: { de: '[geändert]', tr: '[tr]' } })), feld).not.toBe(vorher);
      expect(pruefStand(art, zeile(art, { [feld]: null })), feld).not.toBe(vorher);
    }
  });

  it.each(ARTEN)('%s: Status, Personen, Zeiten und die Reihenfolge der Schlüssel zählen nicht', (art) => {
    const vorher = pruefStand(art, zeile(art));
    expect(pruefStand(art, zeile(art, { freigabe: 'geprueft', verfasstVon: 'x', aktualisiertAm: new Date(), sortierung: 3 }))).toBe(vorher);
    const erstes = PRUEF_FELDER[art][0];
    expect(pruefStand(art, zeile(art, { [erstes]: { tr: '[tr]', de: `[${erstes}]` } }))).toBe(vorher);
  });

  it('fehlt der gesehene Stand oder gehört er zu einer anderen Art, gilt der Inhalt als nicht gesehen', () => {
    const z = zeile('quran_wortbedeutung_ort');
    expect(standGesehen('quran_wortbedeutung_ort', z, pruefStand('quran_wortbedeutung_ort', z))).toBe(true);
    for (const gesehen of [
      null,
      undefined,
      '',
      'x',
      pruefStand('quran_wortbedeutung', { bedeutung: '[b]', wurzel: null, anmerkung: null }),
    ])
      expect(standGesehen('quran_wortbedeutung_ort', z, gesehen)).toBe(false);
  });
});
