import { deriveKey } from 'altcha-lib/algorithms/pbkdf2';
import { solveChallenge } from 'altcha-lib';
import { eq } from 'drizzle-orm';
import type { ReactElement } from 'react';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { schema } from '@/lib/db';
import { entschluessele, sha256 } from '@/lib/krypto';
import { angemeldetAls, formular, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * B05 (Z-05, G-07, E-028) und digitales Anmeldeformular (ADR 0054): Schüler-Voranmeldung im FormWizard – Schritte nur
 * prüfen (nichts gespeichert, keine Ratenbegrenzung), letzter Schritt über `verarbeiteFormular` mit Einwilligungen und zwei
 * Mails. Mit Schalter `anmeldung_beitrag` (in Tests standardmäßig an) sechs Schritte: Gesundheit nur mit eigener
 * Einwilligung, Beitrag per SEPA-Lastschrift (IBAN geprüft, normalisiert; in der Vorführung nur die Beispiel-IBAN),
 * Einverständnis zur Anmeldung. Ohne Schalter die bisherigen vier Schritte. F-44: der gewünschte Kurs (`kurs`) wird nur
 * für erlaubte Kurse als `eingang.bezug_id` gespeichert. Testdaten fiktiv (G-04).
 */
vi.mock('next-intl/server', () => ({ getTranslations: async () => (k: string) => `[${k}]` }));

const { client, db } = await verwaltungsUmgebung();
const { sendeVoranmeldung } = await import('@/server/actions/formulare/voranmeldung');
const { neueChallenge } = await import('@/lib/validierung/altcha');
afterAll(() => client.close());
beforeEach(async () => {
  await db.delete(schema.ratenbegrenzung);
  await angemeldetAls(null);
});
afterEach(() => vi.unstubAllEnvs());

async function altcha(): Promise<string> {
  const challenge = await neueChallenge();
  const solution = await solveChallenge({ challenge, deriveKey });
  return Buffer.from(JSON.stringify({ challenge, solution })).toString('base64');
}

type Ansicht = ReactElement<{
  beitrag: boolean;
  schritt: number;
  werte: Record<string, unknown>;
  ergebnis?: { feldFehler?: Record<string, string> };
  aendern?: boolean;
  geaendert?: number;
  altchaSchluessel?: string;
}>;

const KIND = { klasse: 'vorbereitung', geschlecht: 'weiblich', vorname: 'Testkind', nachname: 'Eins', geburtsdatum: '2018-05-04' };
const ADRESSE = { strasse: 'Teststraße 1', plz: '12345', ort: 'Testort' };
const ELTERN = {
  eltern1Rolle: 'mutter',
  eltern1Name: 'Testperson Fünf',
  eltern1Telefon: '+49 000 000000',
  eltern1Email: 'testperson.fuenf@example.test',
  eltern2Rolle: 'vater',
  eltern2Name: '',
  eltern2Telefon: '',
  eltern2Email: '',
};
/** Beispiel-IBAN der Bundesbank (BEISPIEL_IBANS), mit Leerzeichen wie von Hand getippt */
const BEITRAG = {
  gesundheit: '',
  kontoinhaber: 'Testperson Fünf',
  bank: 'Testbank',
  iban: 'DE02 1203 0000 0000 2020 51',
  einwilligungSepa: 'ja',
};
const ZUSATZ = { geschwister: '', ausgefuelltVon: 'Testperson Fünf', einwilligungKontakt: 'ja', einwilligungDatenschutz: 'ja' };
const alle = (zusatz: Record<string, string> = {}) => ({
  sprache: 'tr',
  ...KIND,
  ...ADRESSE,
  ...ELTERN,
  ...BEITRAG,
  ...ZUSATZ,
  einwilligungAnmeldung: 'ja',
  ...zusatz,
});
/** Letzter Schritt mit Schalter (sechs Schritte) bzw. ohne (vier) */
const LETZTER = '5';
const LETZTER_OHNE = '3';
const schritt = (nr: string, werte: Record<string, string>) => sendeVoranmeldung(null, formular({ sprache: 'de', schritt: nr, ...werte }));
const ohneSchalter = () => vi.stubEnv('FUNKTION_ANMELDUNG_BEITRAG', 'aus');

/** Kurse für F-44: nur „voranmeldung“, veröffentlicht und nicht im Papierkorb sind erlaubt. */
async function kurs(slug: string, zusatz: Partial<typeof schema.kurs.$inferInsert> = {}): Promise<string> {
  const [k] = await db
    .insert(schema.kurs)
    .values({ slug, titel: { de: `Kurs ${slug}` }, status: 'veroeffentlicht', ...zusatz })
    .returning({ id: schema.kurs.id });
  return k.id;
}

const einwilligungenZu = async (eingangId: string) =>
  (await db.select().from(schema.einwilligung).where(eq(schema.einwilligung.eingangId, eingangId))).sort((a, b) =>
    a.textSchluessel.localeCompare(b.textSchluessel),
  );

describe('Schüler-Voranmeldung – Schritte', () => {
  it('Schritt 1 leer → Fehler nur für Felder des Schritts, nichts gespeichert, kein Ratenzähler', async () => {
    const r = await sendeVoranmeldung(null, formular({ sprache: 'de', schritt: '0', richtung: 'weiter' }));
    expect(r.status).toBe('fehler');
    expect(Object.keys(r.feldFehler ?? {}).sort()).toEqual(['geburtsdatum', 'geschlecht', 'klasse', 'nachname', 'vorname']);
    expect((r.ansicht as Ansicht).props).toMatchObject({ schritt: 0, beitrag: true });
    expect(await db.select().from(schema.eingang)).toHaveLength(0);
    expect(await db.select().from(schema.ratenbegrenzung)).toHaveLength(0);
  });

  it('Geburtsdatum in der Zukunft oder unmöglich → „datum“; PLZ vierstellig → „plz“', async () => {
    for (const geburtsdatum of ['2099-01-01', '2019-02-30', '1990-01-01']) {
      const r = await schritt('0', { ...KIND, geburtsdatum });
      expect(r.feldFehler).toEqual({ geburtsdatum: 'datum' });
    }
    const r = await schritt('1', { ...KIND, ...ADRESSE, plz: '1234' });
    expect(r.feldFehler).toEqual({ plz: 'plz' });
  });

  it('Weiter und Zurück: Schritt wechselt, Werte bleiben erhalten, Status „schritt“', async () => {
    const vor = await sendeVoranmeldung(null, formular({ sprache: 'de', schritt: '0', richtung: 'weiter', ...KIND }));
    expect(vor).toMatchObject({ status: 'schritt' });
    expect((vor.ansicht as Ansicht).props).toMatchObject({ schritt: 1, werte: { vorname: 'Testkind' } });
    const zurueck = await sendeVoranmeldung(null, formular({ sprache: 'de', schritt: '2', richtung: 'zurueck', ...KIND, strasse: '' }));
    expect((zurueck.ansicht as Ansicht).props).toMatchObject({ schritt: 1, werte: { vorname: 'Testkind', strasse: '' } });
    expect((zurueck.ansicht as Ansicht).props.ergebnis).toBeUndefined();
  });

  it('Eltern: Elternteil 2 freiwillig, aber geprüft, wenn angegeben; Rolle nur aus der Liste; ohne Rolle gilt die Vorbelegung', async () => {
    const r = await schritt('2', { ...KIND, ...ADRESSE, ...ELTERN, eltern2Email: 'kein-at' });
    expect(r.feldFehler).toEqual({ eltern2Email: 'email' });
    const rolle = await schritt('2', { ...KIND, ...ADRESSE, ...ELTERN, eltern1Rolle: 'onkel' });
    expect(rolle.feldFehler).toEqual({ eltern1Rolle: 'ungueltig' });
    const { eltern1Rolle: _a, eltern2Rolle: _b, ...ohneRolle } = ELTERN;
    const weiter = await schritt('2', { ...KIND, ...ADRESSE, ...ohneRolle });
    expect(weiter.status).toBe('schritt');
    expect((weiter.ansicht as Ansicht).props.schritt).toBe(3);
  });

  it('Gesundheit: leer geht weiter; mit Angabe nur mit eigener Einwilligung („gesundheitEinwilligung“)', async () => {
    const bis = { ...KIND, ...ADRESSE, ...ELTERN };
    const leer = await schritt('3', { ...bis, gesundheit: '' });
    expect((leer.ansicht as Ansicht).props).toMatchObject({ schritt: 4 });
    const ohneHaken = await schritt('3', { ...bis, gesundheit: 'Testangabe' });
    expect(ohneHaken).toMatchObject({ status: 'fehler', feldFehler: { einwilligungGesundheit: 'gesundheitEinwilligung' } });
    expect((ohneHaken.ansicht as Ansicht).props.schritt).toBe(3);
    const mitHaken = await schritt('3', { ...bis, gesundheit: 'Testangabe', einwilligungGesundheit: 'ja' });
    expect((mitHaken.ansicht as Ansicht).props).toMatchObject({ schritt: 4, werte: { gesundheit: 'Testangabe' } });
  });

  it('Beitrag: Kontoinhaber, Bank, IBAN und Mandat Pflicht; IBAN mit falscher Prüfziffer → „iban“', async () => {
    const bis = { ...KIND, ...ADRESSE, ...ELTERN, gesundheit: '' };
    const leer = await schritt('4', bis);
    expect(leer.feldFehler).toEqual({ kontoinhaber: 'pflicht', bank: 'pflicht', iban: 'pflicht', einwilligungSepa: 'einwilligung' });
    const falsch = await schritt('4', { ...bis, ...BEITRAG, iban: 'DE03 1203 0000 0000 2020 51' });
    expect(falsch.feldFehler).toEqual({ iban: 'iban' });
    // Außerhalb der Vorführung ist jede gültige IBAN erlaubt
    const andere = await schritt('4', { ...bis, ...BEITRAG, iban: 'DE89 3704 0044 0532 0130 00' });
    expect((andere.ansicht as Ansicht).props.schritt).toBe(5);
  });

  it('Vorführung (ADR 0052): nur die Beispiel-IBAN – serverseitig, auch bei gültiger Prüfziffer', async () => {
    vi.stubEnv('VORFUEHRUNG', '1');
    const bis = { ...KIND, ...ADRESSE, ...ELTERN, ...BEITRAG };
    const andere = await schritt('4', { ...bis, iban: 'DE89 3704 0044 0532 0130 00' });
    expect(andere).toMatchObject({ status: 'fehler', feldFehler: { iban: 'nurBeispielIban' } });
    const beispiel = await schritt('4', bis);
    expect((beispiel.ansicht as Ansicht).props.schritt).toBe(5);
  });

  it('Angabenblatt: „Ändern“ öffnet den Schritt, „Weiter zum Blatt“ führt zurück; Werte und Haken bleiben (sechs und vier Schritte)', async () => {
    for (const [letzter, schalterAus] of [
      [LETZTER, false],
      [LETZTER_OHNE, true],
    ] as const) {
      if (schalterAus) ohneSchalter();
      const auf = await sendeVoranmeldung(null, formular({ ...alle(), schritt: letzter, richtung: 'zu-1' }));
      expect(auf).toMatchObject({ status: 'schritt' });
      expect((auf.ansicht as Ansicht).props).toMatchObject({ schritt: 1, aendern: true, werte: { einwilligungKontakt: 'ja' } });
      const zu = await sendeVoranmeldung(null, formular({ ...alle({ strasse: 'Teststraße 27' }), schritt: '1', richtung: 'blatt' }));
      expect((zu.ansicht as Ansicht).props).toMatchObject({
        schritt: Number(letzter),
        geaendert: 1,
        werte: { strasse: 'Teststraße 27', einwilligungKontakt: 'ja', vorname: 'Testkind' },
      });
      const erfunden = await sendeVoranmeldung(null, formular({ ...alle(), schritt: letzter, richtung: 'zu-99', altcha: await altcha() }));
      expect((erfunden.ansicht as Ansicht).props).toMatchObject({ schritt: Number(letzter) });
    }
    expect(await db.select().from(schema.eingang)).toHaveLength(0);
  });

  it('letzter Schritt ohne ALTCHA → Fehler „altcha“, Werte und letzter Schritt bleiben, neuer ALTCHA-Schlüssel', async () => {
    const r = await sendeVoranmeldung(null, formular({ ...alle(), schritt: LETZTER }));
    expect(r).toMatchObject({ status: 'fehler', fehler: 'altcha' });
    const a = r.ansicht as Ansicht;
    expect(a.props).toMatchObject({ schritt: 5, werte: { vorname: 'Testkind' } });
    expect(a.props.altchaSchluessel).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('letzter Schritt ohne Einverständnis zur Anmeldung → bleibt im letzten Schritt', async () => {
    const r = await schritt(LETZTER, { ...alle({ einwilligungAnmeldung: '' }) });
    expect(r).toMatchObject({ status: 'fehler', feldFehler: { einwilligungAnmeldung: 'einwilligung' } });
    expect((r.ansicht as Ansicht).props.schritt).toBe(5);
  });

  it('manipuliertes Absenden mit ungültigem Feld aus Schritt 1 → zurück in Schritt 1', async () => {
    const r = await sendeVoranmeldung(null, formular({ ...alle({ klasse: 'unbekannt' }), schritt: LETZTER, altcha: await altcha() }));
    expect(r).toMatchObject({ status: 'fehler', fehler: 'pruefen', feldFehler: { klasse: 'pflicht' } });
    expect((r.ansicht as Ansicht).props.schritt).toBe(0);
    expect(await db.select().from(schema.eingang)).toHaveLength(0);
  });

  it('manipuliertes Absenden mit Gesundheitsangabe ohne Einwilligung → zurück in den Schritt „Gesundheit“, nichts gespeichert', async () => {
    const r = await sendeVoranmeldung(null, formular({ ...alle({ gesundheit: 'Testangabe' }), schritt: LETZTER, altcha: await altcha() }));
    expect(r).toMatchObject({ status: 'fehler', feldFehler: { einwilligungGesundheit: 'gesundheitEinwilligung' } });
    expect((r.ansicht as Ansicht).props.schritt).toBe(3);
    expect(await db.select().from(schema.eingang)).toHaveLength(0);
  });
});

describe('Schüler-Voranmeldung – Kurs (F-44)', () => {
  it('Kurs aus „Für diesen Kurs voranmelden“ bleibt über die Schritte und wird als Bezug gespeichert – nicht in den Formulardaten', async () => {
    const kursId = await kurs('elifbe-kinder');
    const vor = await sendeVoranmeldung(
      null,
      formular({ sprache: 'de', schritt: '0', richtung: 'weiter', ...KIND, kurs: 'elifbe-kinder' }),
    );
    expect((vor.ansicht as Ansicht).props).toMatchObject({ schritt: 1, werte: { kurs: 'elifbe-kinder' } });
    const r = await sendeVoranmeldung(null, formular({ ...alle({ kurs: 'elifbe-kinder' }), schritt: LETZTER, altcha: await altcha() }));
    expect(r.status).toBe('erfolg');
    const [eingang] = await db.select().from(schema.eingang).where(eq(schema.eingang.bezugId, kursId));
    expect(eingang).toMatchObject({ art: 'voranmeldung', status: 'neu' });
    const daten = entschluessele<Record<string, string>>(eingang.datenVerschluesselt, eingang.schluesselId);
    expect(daten).not.toHaveProperty('kurs');
    expect(daten.vorname).toBe('Testkind');
    await db.delete(schema.eingang);
  });

  it('nur erlaubte Kurse – unbekannt, geschlossen, ohne Anmeldung, Entwurf, Papierkorb → ohne Bezug', async () => {
    await kurs('hifz-geschlossen', { verfuegbarkeit: 'geschlossen' });
    await kurs('offener-treff', { verfuegbarkeit: 'ohne_anmeldung' });
    await kurs('entwurf-kurs', { status: 'entwurf' });
    await kurs('alter-kurs', { imPapierkorbSeit: new Date() });
    for (const slug of ['gibt-es-nicht', 'hifz-geschlossen', 'offener-treff', 'entwurf-kurs', 'alter-kurs', '../x', 'ELIFBE-KINDER']) {
      await db.delete(schema.ratenbegrenzung);
      const r = await sendeVoranmeldung(null, formular({ ...alle({ kurs: slug }), schritt: LETZTER, altcha: await altcha() }));
      expect(r.status).toBe('erfolg');
    }
    const eingaenge = await db.select().from(schema.eingang).where(eq(schema.eingang.art, 'voranmeldung'));
    expect(eingaenge).toHaveLength(7);
    expect(eingaenge.every((e) => e.bezugId === null)).toBe(true);
    await db.delete(schema.eingang);
  });
});

describe('Schüler-Voranmeldung – Geschwisterkind (Welle 20)', () => {
  it('nach dem Absenden: nur die Angaben der Eltern, dann eine eigene Voranmeldung mit eigenen Einwilligungen', async () => {
    const erste = await sendeVoranmeldung(null, formular({ ...alle(), schritt: LETZTER, altcha: await altcha() }));
    expect(erste).toMatchObject({ status: 'erfolg', geschwister: true });
    const { werte } = (erste.ansicht as Ansicht).props;
    expect(werte).toMatchObject({ ...ADRESSE, eltern1Name: ELTERN.eltern1Name, iban: BEITRAG.iban });
    for (const feld of [...Object.keys(KIND), 'gesundheit', 'kurs']) expect(werte).not.toHaveProperty(feld);
    expect(Object.keys(werte).filter((k) => k.startsWith('einwilligung'))).toEqual([]);

    // Der Knopf führt an Schritt 1; mitgeschickte Einwilligungen werden auch dann nicht übernommen, wenn jemand sie einträgt
    const neu = await sendeVoranmeldung(
      null,
      formular({
        ...(werte as Record<string, string>),
        sprache: 'tr',
        richtung: 'geschwister',
        einwilligungSepa: 'ja',
        vorname: 'Testkind',
      }),
    );
    expect(neu).toMatchObject({ status: 'schritt' });
    const start = (neu.ansicht as Ansicht).props.werte as Record<string, string>;
    expect(start).toEqual({ ...werte, weiteresKind: 'ja' });

    const zweites = { ...start, ...KIND, vorname: 'Testkind Zwei', sprache: 'tr' };
    const gesundheit = await sendeVoranmeldung(null, formular({ ...zweites, schritt: '0', richtung: 'weiter' }));
    expect((gesundheit.ansicht as Ansicht).props.schritt).toBe(3);
    const haken = { einwilligungKontakt: 'ja', einwilligungDatenschutz: 'ja', einwilligungAnmeldung: 'ja' };
    const ohneMandat = await sendeVoranmeldung(null, formular({ ...zweites, ...haken, schritt: LETZTER, altcha: await altcha() }));
    expect(ohneMandat).toMatchObject({ status: 'fehler', feldFehler: { einwilligungSepa: 'einwilligung' } });
    // Der fehlende Haken setzt das Formular zurück: ALTCHA braucht eine neue Aufgabe
    expect((ohneMandat.ansicht as Ansicht).props.altchaSchluessel).toMatch(/^[0-9a-f-]{36}$/);
    const ohneAltcha = await sendeVoranmeldung(null, formular({ ...zweites, ...haken, einwilligungSepa: 'ja', schritt: LETZTER }));
    expect(ohneAltcha).toMatchObject({ status: 'fehler', fehler: 'altcha' });
    const zweite = await sendeVoranmeldung(
      null,
      formular({ ...zweites, ...haken, einwilligungSepa: 'ja', schritt: LETZTER, altcha: await altcha() }),
    );
    expect(zweite.status).toBe('erfolg');

    const eingaenge = await db.select().from(schema.eingang).where(eq(schema.eingang.art, 'voranmeldung'));
    expect(eingaenge).toHaveLength(2);
    const daten = eingaenge.map((e) => entschluessele<Record<string, string>>(e.datenVerschluesselt, e.schluesselId));
    expect(daten.map((d) => d.vorname).sort()).toEqual(['Testkind', 'Testkind Zwei']);
    expect(daten.every((d) => !('weiteresKind' in d))).toBe(true);
    for (const e of eingaenge)
      expect((await einwilligungenZu(e.id)).map((x) => x.textSchluessel)).toContain('voranmeldung.einwilligung.sepa');
    await db.delete(schema.eingang);
  });
});

describe('Schüler-Voranmeldung – Speichern', () => {
  it('Erfolg mit Beitrag: verschlüsselt, IBAN normalisiert, ohne Gesundheit; vier Einwilligungen mit Textfassung; zwei Mails', async () => {
    const r = await sendeVoranmeldung(null, formular({ ...alle(), schritt: LETZTER, altcha: await altcha() }));
    expect(r.status).toBe('erfolg');
    const [eingang] = await db.select().from(schema.eingang).where(eq(schema.eingang.art, 'voranmeldung'));
    expect(eingang).toMatchObject({ sprache: 'tr', status: 'neu' });
    expect(eingang.datenVerschluesselt.toString('utf8')).not.toContain('Testkind');
    expect(eingang.datenVerschluesselt.toString('utf8')).not.toContain('202051');
    const daten = entschluessele<Record<string, string>>(eingang.datenVerschluesselt, eingang.schluesselId);
    expect(daten).toMatchObject({
      vorname: 'Testkind',
      klasse: 'vorbereitung',
      plz: '12345',
      eltern1Rolle: 'mutter',
      kontoinhaber: 'Testperson Fünf',
      bank: 'Testbank',
      iban: 'DE02120300000000202051',
      einwilligungSepa: 'ja',
      einwilligungAnmeldung: 'ja',
      gesundheit: '',
    });
    // Ohne zweite Person keine Rolle für sie; ohne Gesundheitsangabe keine Einwilligung dazu
    expect(daten).not.toHaveProperty('eltern2Rolle');
    expect(daten).not.toHaveProperty('einwilligungGesundheit');
    const einw = await einwilligungenZu(eingang.id);
    expect(einw.map((e) => e.textSchluessel)).toEqual([
      'voranmeldung.einwilligung.anmeldung',
      'voranmeldung.einwilligung.datenschutz',
      'voranmeldung.einwilligung.kontakt',
      'voranmeldung.einwilligung.sepa',
    ]);
    // Textfassung = SHA-256 des angezeigten Texts (hier der Schlüssel in Klammern, siehe Mock); das Mandat samt Hinweis
    for (const e of einw) {
      const angezeigt = `[${e.textSchluessel.replace('voranmeldung.', '')}]`;
      const erwartet = e.textSchluessel === 'voranmeldung.einwilligung.sepa' ? `${angezeigt}\n[hinweisMandat]` : angezeigt;
      expect(e.textVersion).toBe(sha256(erwartet));
    }
    const mails = await db.select().from(schema.mailAusgang).where(eq(schema.mailAusgang.bezugEingangId, eingang.id));
    const inhalte = mails.map((m) => entschluessele<{ an: string }>(m.datenVerschluesselt, m.schluesselId).an).sort();
    expect(inhalte).toEqual(['rolle:voranmeldung', 'testperson.fuenf@example.test']);
    await db.delete(schema.eingang);
  });

  it('Erfolg mit Gesundheitsangabe und Einwilligung: gespeichert, fünfte Einwilligung (Art. 9 DSGVO)', async () => {
    const r = await sendeVoranmeldung(
      null,
      formular({
        ...alle({ gesundheit: 'Testangabe', einwilligungGesundheit: 'ja', eltern2Name: 'Testperson Sechs' }),
        schritt: LETZTER,
        altcha: await altcha(),
      }),
    );
    expect(r.status).toBe('erfolg');
    const [eingang] = await db.select().from(schema.eingang).where(eq(schema.eingang.art, 'voranmeldung'));
    const daten = entschluessele<Record<string, string>>(eingang.datenVerschluesselt, eingang.schluesselId);
    expect(daten).toMatchObject({ gesundheit: 'Testangabe', einwilligungGesundheit: 'ja', eltern2Rolle: 'vater' });
    const einw = await einwilligungenZu(eingang.id);
    expect(einw.map((e) => e.textSchluessel)).toContain('voranmeldung.einwilligung.gesundheit');
    expect(einw).toHaveLength(5);
    await db.delete(schema.eingang);
  });
});

describe('Schalter `anmeldung_beitrag` aus: bisherige Voranmeldung', () => {
  it('vier Schritte; Beitragsfelder werden weder verlangt noch gespeichert; zwei Einwilligungen', async () => {
    ohneSchalter();
    const vierter = await schritt('3', { ...KIND, ...ADRESSE, ...ELTERN });
    expect((vierter.ansicht as Ansicht).props).toMatchObject({ beitrag: false, schritt: 3 });
    expect(Object.keys(vierter.feldFehler ?? {}).sort()).toEqual(['ausgefuelltVon', 'einwilligungDatenschutz', 'einwilligungKontakt']);
    // Untergeschobene Beitrags- und Gesundheitsfelder fallen weg (Schema ohne diese Felder)
    const r = await sendeVoranmeldung(
      null,
      formular({ ...alle({ gesundheit: 'Testangabe', einwilligungGesundheit: 'ja' }), schritt: LETZTER_OHNE, altcha: await altcha() }),
    );
    expect(r.status).toBe('erfolg');
    const [eingang] = await db.select().from(schema.eingang).where(eq(schema.eingang.art, 'voranmeldung'));
    const daten = entschluessele<Record<string, string>>(eingang.datenVerschluesselt, eingang.schluesselId);
    expect(daten).toMatchObject({ vorname: 'Testkind', eltern1Rolle: 'mutter' });
    for (const k of ['iban', 'kontoinhaber', 'bank', 'gesundheit', 'einwilligungGesundheit', 'einwilligungSepa', 'einwilligungAnmeldung'])
      expect(daten).not.toHaveProperty(k);
    expect((await einwilligungenZu(eingang.id)).map((e) => e.textSchluessel)).toEqual([
      'voranmeldung.einwilligung.datenschutz',
      'voranmeldung.einwilligung.kontakt',
    ]);
    await db.delete(schema.eingang);
  });
});
