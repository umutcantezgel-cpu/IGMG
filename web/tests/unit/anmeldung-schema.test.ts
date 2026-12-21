import { describe, expect, it } from 'vitest';
import formulare from '../../messages/bereiche/formulare.json';
import { feldFehler } from '@/lib/formulare/rohwerte';
import { BEISPIEL_IBANS, ELTERN_ROLLEN, ibanImSepaRaum, SEPA_LAENDER } from '@/lib/lernen/schueler';
import { ibanAnzeige } from '@/lib/spenden/girocode';
import {
  ROLLEN,
  VORANMELDUNG_SCHRITTE,
  VORANMELDUNG_SCHRITTE_BEITRAG,
  voranmeldungSchema,
  voranmeldungSchemaFuer,
  voranmeldungSchritte,
} from '@/lib/validierung/formulare/voranmeldung';

/**
 * Digitales Anmeldeformular (ADR 0054): Schema-Fabrik ohne/mit Schalter `anmeldung_beitrag`, Rolle je Elternteil,
 * Gesundheit nur mit eigener Einwilligung, IBAN geprüft (Prüfziffer, SEPA-Raum) und normalisiert, in der Vorführung nur die
 * Beispiel-IBAN.
 * Testdaten fiktiv (G-04).
 */
const GRUND = {
  sprache: 'de',
  klasse: 'kindergarten',
  geschlecht: 'maennlich',
  vorname: 'Testkind',
  nachname: 'Schema',
  geburtsdatum: '2021-03-01',
  strasse: 'Teststraße 1',
  plz: '12345',
  ort: 'Testort',
  eltern1Name: 'Testperson Eins',
  eltern1Telefon: '+49 000 000000',
  eltern1Email: 'testperson.eins@example.test',
  eltern2Name: '',
  eltern2Telefon: '',
  eltern2Email: '',
  geschwister: '',
  ausgefuelltVon: 'Testperson Eins',
  einwilligungKontakt: 'ja',
  einwilligungDatenschutz: 'ja',
};
const BEITRAG = {
  kontoinhaber: 'Testperson Eins',
  bank: 'Testbank',
  iban: 'de02 1203 0000 0000 2020 51',
  einwilligungSepa: 'ja',
  einwilligungAnmeldung: 'ja',
};
const fehler = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  r.success ? {} : feldFehler(r.error!.issues);

describe('Rollen der Eltern', () => {
  it('dieselben Werte wie ELTERN_ROLLEN (Fundament), Vorbelegung Mutter/Vater, ungültige Rolle abgelehnt', () => {
    expect([...ROLLEN]).toEqual([...ELTERN_ROLLEN]);
    const r = voranmeldungSchema.parse({ ...GRUND, eltern2Name: 'Testperson Zwei' });
    expect(r).toMatchObject({ eltern1Rolle: 'mutter', eltern2Rolle: 'vater' });
    expect(fehler(voranmeldungSchema.safeParse({ ...GRUND, eltern1Rolle: 'onkel' }))).toEqual({ eltern1Rolle: 'ungueltig' });
    expect(voranmeldungSchema.parse({ ...GRUND, eltern1Rolle: 'sorgeberechtigt' }).eltern1Rolle).toBe('sorgeberechtigt');
  });

  it('ohne zweite Person keine Rolle für sie', () => {
    expect(voranmeldungSchema.parse(GRUND).eltern2Rolle).toBeUndefined();
    expect(JSON.parse(JSON.stringify(voranmeldungSchema.parse(GRUND)))).not.toHaveProperty('eltern2Rolle');
  });
});

describe('Schalter aus: bisherige Voranmeldung', () => {
  it('Beitragsfelder werden nicht verlangt und nicht übernommen', () => {
    const schema = voranmeldungSchemaFuer({ beitrag: false });
    const r = schema.parse({ ...GRUND, ...BEITRAG, gesundheit: 'Testangabe', einwilligungGesundheit: 'ja' });
    for (const k of ['iban', 'kontoinhaber', 'bank', 'gesundheit', 'einwilligungGesundheit', 'einwilligungSepa', 'einwilligungAnmeldung'])
      expect(r).not.toHaveProperty(k);
    expect(voranmeldungSchritte(false)).toBe(VORANMELDUNG_SCHRITTE);
    expect(VORANMELDUNG_SCHRITTE).toHaveLength(4);
  });
});

describe('Schalter an: Papierformular', () => {
  const schema = voranmeldungSchemaFuer({ beitrag: true });

  it('Pflichtfelder des Beitrags und des Einverständnisses', () => {
    expect(fehler(schema.safeParse(GRUND))).toEqual({
      kontoinhaber: 'pflicht',
      bank: 'pflicht',
      iban: 'pflicht',
      einwilligungSepa: 'einwilligung',
      einwilligungAnmeldung: 'einwilligung',
    });
  });

  it('IBAN: Leerzeichen und Kleinbuchstaben erlaubt, gespeichert normalisiert; falsche Prüfziffer → „iban“', () => {
    expect(schema.parse({ ...GRUND, ...BEITRAG }).iban).toBe('DE02120300000000202051');
    expect(fehler(schema.safeParse({ ...GRUND, ...BEITRAG, iban: 'DE03 1203 0000 0000 2020 51' }))).toEqual({ iban: 'iban' });
    expect(fehler(schema.safeParse({ ...GRUND, ...BEITRAG, iban: 'keine iban' }))).toEqual({ iban: 'iban' });
    expect(fehler(schema.safeParse({ ...GRUND, ...BEITRAG, iban: 'X'.repeat(51) }))).toEqual({ iban: 'zuLang' });
    // Andere gültige IBAN außerhalb der Vorführung erlaubt (Prüfziffer selbst berechnet, Bankleitzahl fiktiv)
    expect(schema.parse({ ...GRUND, ...BEITRAG, iban: 'DE89 3704 0044 0532 0130 00' }).iban).toBe('DE89370400440532013000');
  });

  it('IBAN nur aus dem SEPA-Raum: gültige Prüfziffer aus einem Nicht-SEPA-Land (TR) → „ibanSepa“', () => {
    // Beispiel-IBANs aus Dokumentationen (gültige Prüfziffer), keine echten Konten
    expect(fehler(schema.safeParse({ ...GRUND, ...BEITRAG, iban: 'TR33 0006 1005 1978 6457 8413 26' }))).toEqual({ iban: 'ibanSepa' });
    // SEPA außerhalb der EU (Schweiz, Vereinigtes Königreich) bleibt erlaubt
    expect(schema.parse({ ...GRUND, ...BEITRAG, iban: 'CH93 0076 2011 6238 5295 7' }).iban).toBe('CH9300762011623852957');
    expect(schema.parse({ ...GRUND, ...BEITRAG, iban: 'GB29 NWBK 6016 1331 9268 19' }).iban).toBe('GB29NWBK60161331926819');
    for (const s of ['de', 'tr', 'en'] as const) expect(formulare[s].formulare.fehler.ibanSepa).toMatch(/SEPA/);
  });

  it('SEPA_LAENDER: Länderkennungen der IBAN, ohne Doppel; EU, EWR und weitere Teilnehmer, nicht TR/US', () => {
    expect(SEPA_LAENDER.every((l) => /^[A-Z]{2}$/.test(l))).toBe(true);
    expect(new Set(SEPA_LAENDER).size).toBe(SEPA_LAENDER.length);
    // 27 EU-Staaten, 3 EWR-Staaten, 11 weitere Länder und Gibraltar mit eigener Kennung (EPC409-09, Fassung 8.0)
    expect(SEPA_LAENDER).toHaveLength(42);
    for (const l of ['DE', 'AT', 'NL', 'FR', 'IS', 'LI', 'NO', 'CH', 'GB', 'GI', 'MC', 'SM', 'VA', 'AD', 'AL', 'ME', 'MD', 'MK', 'RS'])
      expect(SEPA_LAENDER).toContain(l);
    for (const l of ['TR', 'US', 'BA', 'UA']) expect(SEPA_LAENDER).not.toContain(l);
    expect(ibanImSepaRaum('de02120300000000202051')).toBe(true);
    expect(ibanImSepaRaum('TR330006100519786457841326')).toBe(false);
  });

  it('Vorführung: nur die Beispiel-IBAN, sonst „nurBeispielIban“; die Fehlermeldung nennt sie lesbar', () => {
    const vorf = voranmeldungSchemaFuer({ beitrag: true, nurIbans: BEISPIEL_IBANS });
    expect(vorf.parse({ ...GRUND, ...BEITRAG }).iban).toBe(BEISPIEL_IBANS[0]);
    expect(fehler(vorf.safeParse({ ...GRUND, ...BEITRAG, iban: 'DE89 3704 0044 0532 0130 00' }))).toEqual({ iban: 'nurBeispielIban' });
    expect(fehler(vorf.safeParse({ ...GRUND, ...BEITRAG, iban: 'DE03 1203 0000 0000 2020 51' }))).toEqual({ iban: 'iban' });
    // Auch eine IBAN von außerhalb des SEPA-Raums: in der Vorführung zuerst der Hinweis auf die Beispiel-IBAN
    expect(fehler(vorf.safeParse({ ...GRUND, ...BEITRAG, iban: 'TR33 0006 1005 1978 6457 8413 26' }))).toEqual({ iban: 'nurBeispielIban' });
    for (const s of ['de', 'tr', 'en'] as const)
      expect(formulare[s].formulare.fehler.nurBeispielIban).toContain(ibanAnzeige(BEISPIEL_IBANS[0]));
  });

  it('Gesundheit: Einwilligung nur Pflicht, wenn etwas eingetragen ist; ohne Angabe wird keine Einwilligung gespeichert', () => {
    expect(fehler(schema.safeParse({ ...GRUND, ...BEITRAG, gesundheit: 'Testangabe' }))).toEqual({
      einwilligungGesundheit: 'gesundheitEinwilligung',
    });
    const mit = schema.parse({ ...GRUND, ...BEITRAG, gesundheit: ' Testangabe ', einwilligungGesundheit: 'ja' });
    expect(mit).toMatchObject({ gesundheit: 'Testangabe', einwilligungGesundheit: 'ja' });
    const ohne = schema.parse({ ...GRUND, ...BEITRAG, einwilligungGesundheit: 'ja' });
    expect(ohne.gesundheit).toBe('');
    expect(ohne.einwilligungGesundheit).toBeUndefined();
    expect(schema.parse({ ...GRUND, ...BEITRAG }).einwilligungGesundheit).toBeUndefined();
    expect(fehler(schema.safeParse({ ...GRUND, ...BEITRAG, gesundheit: 'x'.repeat(501), einwilligungGesundheit: 'ja' }))).toEqual({
      gesundheit: 'zuLang',
    });
  });

  it('die Regel zur Gesundheit greift im Wizard, auch wenn spätere Schritte noch leer sind (wennGueltig)', () => {
    const nurBisGesundheit = { ...GRUND, gesundheit: 'Testangabe' };
    expect(fehler(schema.safeParse(nurBisGesundheit))).toHaveProperty('einwilligungGesundheit', 'gesundheitEinwilligung');
  });

  it('sechs Schritte decken jedes Feld des Schemas genau einmal ab (außer der Sprache)', () => {
    expect(voranmeldungSchritte(true)).toBe(VORANMELDUNG_SCHRITTE_BEITRAG);
    const felder = VORANMELDUNG_SCHRITTE_BEITRAG.flat();
    expect(new Set(felder).size).toBe(felder.length);
    const r = schema.safeParse({});
    const gemeldet = Object.keys(fehler(r)).filter((k) => k !== 'sprache');
    expect(gemeldet.every((k) => (felder as readonly string[]).includes(k))).toBe(true);
    expect(VORANMELDUNG_SCHRITTE.flat().every((k) => (felder as readonly string[]).includes(k))).toBe(true);
  });
});
