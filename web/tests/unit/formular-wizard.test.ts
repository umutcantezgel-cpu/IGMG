import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { FELD_WEITERES_KIND, geschwisterWeg, werteFuerGeschwister } from '@/lib/formulare/geschwister';
import { voranmeldungSchemaFuer, voranmeldungSchritte } from '@/lib/validierung/formulare/voranmeldung';
import { schrittMitFehler, wennGueltig, wizardSchritt } from '@/lib/formulare/wizard';

/** B01: Schrittlogik des FormWizard (C12 INTERAKTIONEN: Weiter prüft nur den aktuellen Schritt, Zurück behält Eingaben). */
const schema = z
  .object({
    vorname: z.string('pflicht').trim().min(1, 'pflicht'),
    email: z.email('email'),
    interessen: z.array(z.string()).min(1, 'pflicht'),
    einwilligung: z.literal('ja', 'einwilligung'),
    wiederholung: z.string().optional(),
  })
  .refine((d) => !d.wiederholung || d.wiederholung === d.email, {
    path: ['wiederholung'],
    message: 'ungleich',
    when: wennGueltig('email', 'wiederholung'),
  });
const SCHRITTE = [['vorname', 'email', 'wiederholung'], ['interessen'], ['einwilligung']] as const;

function fd(werte: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(werte)) for (const x of Array.isArray(v) ? v : [v]) f.append(k, x);
  return f;
}

describe('wizardSchritt', () => {
  it('Schritt 1 mit Fehlern: bleibt auf Schritt 0, nur Felder dieses Schritts als Fehler, Werte zurück', () => {
    const r = wizardSchritt(fd({ schritt: '0', richtung: 'weiter', vorname: ' ', email: 'x' }), schema, SCHRITTE, ['interessen']);
    expect(r).toMatchObject({
      art: 'schritt',
      schritt: 0,
      ergebnis: { fehler: 'pruefen', feldFehler: { vorname: 'pflicht', email: 'email' } },
    });
    if (r.art !== 'schritt') throw new Error('unerwartet');
    expect(Object.keys(r.ergebnis!.feldFehler!)).toEqual(['vorname', 'email']); // interessen/einwilligung gehören zu späteren Schritten
    expect(r.werte).toMatchObject({ vorname: ' ', email: 'x' });
  });

  it('feldübergreifende Regel (mit wennGueltig) zählt im Schritt ihres Feldes, auch wenn spätere Schritte leer sind', () => {
    const r = wizardSchritt(
      fd({ schritt: '0', vorname: 'Testperson', email: 'a@example.test', wiederholung: 'b@example.test' }),
      schema,
      SCHRITTE,
    );
    expect(r).toMatchObject({ art: 'schritt', schritt: 0, ergebnis: { feldFehler: { wiederholung: 'ungleich' } } });
  });

  it('Schritt gültig → nächster Schritt ohne Fehler; Mehrfachwerte als Liste', () => {
    expect(wizardSchritt(fd({ schritt: '0', vorname: 'Testperson', email: 'a@example.test' }), schema, SCHRITTE)).toMatchObject({
      art: 'schritt',
      schritt: 1,
    });
    const r = wizardSchritt(
      fd({ schritt: '1', vorname: 'Testperson', email: 'a@example.test', interessen: ['a', 'b'] }),
      schema,
      SCHRITTE,
      ['interessen'],
    );
    expect(r).toMatchObject({ art: 'schritt', schritt: 2, werte: { interessen: ['a', 'b'] } });
    expect(r).not.toHaveProperty('ergebnis');
  });

  it('Zurück: einen Schritt zurück, keine Prüfung, Eingaben bleiben; nie unter 0', () => {
    expect(wizardSchritt(fd({ schritt: '2', richtung: 'zurueck', vorname: '' }), schema, SCHRITTE)).toEqual({
      art: 'schritt',
      schritt: 1,
      werte: { vorname: '' },
    });
    expect(wizardSchritt(fd({ schritt: '0', richtung: 'zurueck' }), schema, SCHRITTE)).toMatchObject({ schritt: 0 });
  });

  it('letzter Schritt gültig → absenden; Steuer- und Schutzfelder nie in den Werten', () => {
    const werte = {
      schritt: '2',
      richtung: 'weiter',
      website: '',
      altcha: 'x',
      vorname: 'Testperson',
      email: 'a@example.test',
      interessen: 'a',
      einwilligung: 'ja',
    };
    expect(wizardSchritt(fd(werte), schema, SCHRITTE, ['interessen'])).toEqual({ art: 'absenden', schritt: 2 });
    const r = wizardSchritt(fd({ ...werte, schritt: '1' }), schema, SCHRITTE, ['interessen']);
    if (r.art !== 'schritt') throw new Error('unerwartet');
    expect(Object.keys(r.werte)).toEqual(['vorname', 'email', 'interessen', 'einwilligung']);
  });

  it('manipulierter Schritt: außerhalb des Bereichs begrenzt, Unsinn → 0', () => {
    expect(
      wizardSchritt(fd({ schritt: '99', vorname: 'Testperson', email: 'a@example.test', interessen: 'a' }), schema, SCHRITTE, [
        'interessen',
      ]),
    ).toMatchObject({ art: 'schritt', schritt: 2, ergebnis: { feldFehler: { einwilligung: 'einwilligung' } } });
    expect(wizardSchritt(fd({ schritt: 'abc' }), schema, SCHRITTE)).toMatchObject({ schritt: 0 });
    expect(wizardSchritt(fd({ schritt: '-3' }), schema, SCHRITTE)).toMatchObject({ schritt: 0 });
  });
});

/** Welle 19: „Ändern“ vom Angabenblatt im letzten Schritt aus (`zu-<n>`) und „Weiter zum Blatt“ (`blatt`) zurück. */
describe('wizardSchritt: Angabenblatt', () => {
  const voll = { vorname: 'Testperson', email: 'a@example.test', interessen: 'a', einwilligung: 'ja' };

  it('„Ändern“ springt auf den genannten Schritt, ohne Prüfung, alle Werte und Haken bleiben', () => {
    const r = wizardSchritt(fd({ ...voll, schritt: '2', richtung: 'zu-0', website: '', altcha: 'x' }), schema, SCHRITTE, ['interessen']);
    expect(r).toEqual({ art: 'schritt', schritt: 0, werte: { ...voll, interessen: ['a'] }, aendern: true });
  });

  it('„Weiter zum Blatt“ prüft den Schritt und führt geradewegs in den letzten', () => {
    expect(wizardSchritt(fd({ ...voll, schritt: '0', richtung: 'blatt' }), schema, SCHRITTE, ['interessen'])).toMatchObject({
      art: 'schritt',
      schritt: 2,
      geaendert: 0,
      werte: { einwilligung: 'ja' },
    });
    const fehler = wizardSchritt(fd({ ...voll, schritt: '0', richtung: 'blatt', vorname: '' }), schema, SCHRITTE, ['interessen']);
    expect(fehler).toMatchObject({ art: 'schritt', schritt: 0, aendern: true, ergebnis: { feldFehler: { vorname: 'pflicht' } } });
  });

  it('ohne ausgefüllte Schritte führt „blatt“ nicht aufs Blatt, sondern zum ersten offenen Schritt', () => {
    const { interessen: _, ...ohne } = voll;
    expect(wizardSchritt(fd({ ...ohne, schritt: '0', richtung: 'blatt' }), schema, SCHRITTE, ['interessen'])).toMatchObject({
      art: 'schritt',
      schritt: 1,
      aendern: true,
      ergebnis: { feldFehler: { interessen: expect.any(String) } },
    });
  });

  it('erfundene Schrittnummer: Das Formular bleibt stehen und sendet nie ab', () => {
    for (const richtung of ['zu-99', 'zu-2', 'zu--1', 'zu-', 'zu-1.5', 'zu-abc', 'zu-0; drop'])
      expect(wizardSchritt(fd({ ...voll, schritt: '2', richtung }), schema, SCHRITTE, ['interessen']), richtung).toEqual({
        art: 'schritt',
        schritt: 2,
        werte: { ...voll, interessen: ['a'] },
      });
    // Nur vom letzten Schritt aus: kein Überspringen von vorn
    expect(wizardSchritt(fd({ schritt: '0', richtung: 'zu-1' }), schema, SCHRITTE)).toEqual({ art: 'schritt', schritt: 0, werte: {} });
  });
});

/** Welle 20: „Geschwisterkind anmelden“ übernimmt Adresse, Eltern und Bankverbindung – nie das Kind oder eine Erklärung. */
describe('Geschwisterkind', () => {
  const eltern = {
    strasse: 'Teststraße 1',
    plz: '12345',
    ort: 'Testort',
    eltern1Rolle: 'mutter',
    eltern1Name: 'Testperson Eins',
    eltern1Telefon: '+49 000 000000',
    eltern1Email: 'testperson@example.test',
    eltern2Rolle: 'vater',
    kontoinhaber: 'Testperson Eins',
    bank: 'Testbank',
    iban: 'DE02 1203 0000 0000 2020 51',
    ausgefuelltVon: 'Testperson Eins',
  };
  const kind = { klasse: 'vorbereitung', geschlecht: 'weiblich', vorname: 'Testkind', nachname: 'Zwei', geburtsdatum: '2018-05-04' };
  const erklaerungen = {
    einwilligungGesundheit: 'ja',
    einwilligungSepa: 'ja',
    einwilligungKontakt: 'ja',
    einwilligungDatenschutz: 'ja',
    einwilligungAnmeldung: 'ja',
  };

  it('übernimmt nur die Angaben der Eltern; Kind, Wunschkurs, Gesundheit, Einwilligungen und Mandat fallen weg', () => {
    const alles = {
      ...eltern,
      ...kind,
      ...erklaerungen,
      eltern2Name: '',
      gesundheit: 'Testangabe',
      geschwister: 'x',
      kurs: 'elifbe',
      altcha: 'x',
    };
    expect(werteFuerGeschwister(fd({ ...alles, sprache: 'de', schritt: '5', richtung: 'geschwister', erfunden: 'x' }))).toEqual(eltern);
  });

  it.each([
    [true, [1, 2, 4], [0, 3, 5]],
    [false, [1, 2], [0, 3]],
  ])('mit Beitrag %s: Weiter und Zurück gehen an den bekannten Schritten vorbei', (beitrag, bekannt, weg) => {
    const schemaKind = voranmeldungSchemaFuer({ beitrag });
    const g = geschwisterWeg(voranmeldungSchritte(beitrag));
    expect(g.bekannt).toEqual(bekannt);
    const werte = { sprache: 'de', [FELD_WEITERES_KIND]: 'ja', ...eltern, ...kind };
    const gehe = (schritt: number, richtung: string, zusatz = {}) =>
      wizardSchritt(fd({ ...werte, ...zusatz, schritt: String(schritt), richtung }), schemaKind, g.schritte, [], g.bekannt);
    for (let i = 0; i < weg.length - 1; i++) {
      expect(gehe(weg[i], 'weiter')).toMatchObject({ art: 'schritt', schritt: weg[i + 1] });
      expect(gehe(weg[i + 1], 'zurueck')).toMatchObject({ art: 'schritt', schritt: weg[i] });
    }
    // Stimmt in einem bekannten Schritt etwas nicht, bleibt „Weiter“ dort stehen
    expect(gehe(0, 'weiter', { plz: '1' })).toMatchObject({ art: 'schritt', schritt: 1 });
  });

  it('das SEPA-Mandat steht im letzten Schritt und ist dort Pflicht: ohne neuen Haken wird nichts abgesendet', () => {
    const g = geschwisterWeg(voranmeldungSchritte(true));
    expect(g.schritte[4]).toEqual(['kontoinhaber', 'bank', 'iban']);
    const { einwilligungSepa: _, ...ohneMandat } = erklaerungen;
    const absenden = (haken: Record<string, string>) =>
      wizardSchritt(
        fd({ sprache: 'de', ...eltern, ...kind, ...haken, schritt: '5', richtung: 'weiter' }),
        voranmeldungSchemaFuer({ beitrag: true }),
        g.schritte,
        [],
        g.bekannt,
      );
    expect(absenden(ohneMandat)).toMatchObject({
      art: 'schritt',
      schritt: 5,
      ergebnis: { feldFehler: { einwilligungSepa: 'einwilligung' } },
    });
    expect(absenden(erklaerungen)).toEqual({ art: 'absenden', schritt: 5 });
    expect(schrittMitFehler({ einwilligungSepa: 'einwilligung' }, g.schritte)).toBe(5);
  });
});

describe('schrittMitFehler', () => {
  it('erster Schritt mit fehlerhaftem Feld (auch verschachtelt), sonst der letzte', () => {
    expect(schrittMitFehler({ einwilligung: 'x', email: 'email' }, SCHRITTE)).toBe(0);
    expect(schrittMitFehler({ 'interessen.0': 'x' }, SCHRITTE)).toBe(1);
    expect(schrittMitFehler({}, SCHRITTE)).toBe(2);
    expect(schrittMitFehler(undefined, SCHRITTE)).toBe(2);
  });
});
