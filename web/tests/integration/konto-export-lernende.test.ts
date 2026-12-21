import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { schema } from '@/lib/db';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { verschluessele } from '@/lib/krypto';
import { kontoUmgebung } from './hilfen/konto';

/**
 * Datenexport nach Art. 15/20 DSGVO (`exportiereKontodaten`, Action `datenExportieren`) mit den Angaben der Lernenden aus
 * der Anmeldung mit Beitrag (ADR 0054): Die volle IBAN steht in keiner Datei (Elternkonto: maskiert; die volle IBAN zeigt
 * allein die Verwaltung mit `lernende.bankdaten.lesen` und Audit). Unter 16 bekommt die Person zum eigenen Datensatz weder
 * SEPA-Mandat noch Gesundheitsangaben noch Notizen noch die Einwilligungen dazu – maßgeblich ist das Alter, auch im
 * Kinderkonto nach dem 16. Geburtstag; ein eigenes Konto bzw. ab 16 die eigenen Gesundheitsangaben und Notizen, aber nie das
 * Mandat (Bankverbindung der Eltern). Bestätigte Eltern bekommen alles (Notizen ohne Autor), unbestätigte (Vier-Augen-
 * Freigabe steht aus) nichts davon. Mitgliedsnummer, „Formular zurück“ und Abmeldetag immer. Testdaten fiktiv (G-04), die
 * Beispiel-IBAN der Bundesbank.
 */
const { client, db } = await kontoUmgebung();
const { auth } = await import('@/lib/auth/server');
const { exportiereKontodaten } = await import('@/server/queries/konto');
const { nimmVoranmeldungAuf } = await import('@/lib/lernen/aufnahme');
const mein = await import('@/server/actions/mein-bereich');
afterAll(() => client.close());

const api = auth.api as unknown as Record<string, unknown>;
const echteSitzung = api.getSession;
afterEach(() => {
  api.getSession = echteSitzung;
});

const IBAN = 'DE02120300000000202051';
const GESUNDHEIT = 'Pollen (Beispiel)';
const NOTIZ = 'Bringt Hausschuhe mit (Beispiel)';
const erteilt = new Date('2026-12-01T10:15:00Z');

/** Kalendertag „JJJJ-MM-TT“ heute (Berlin) plus `tage` (negativ = zurück). */
function tagVonHeute(tage: number): string {
  const d = new Date(`${berlinerDatum(new Date())}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + tage);
  return d.toISOString().slice(0, 10);
}

/** Notiz der Verwaltung zu einer/einem Lernenden (verschlüsselt, mit Autor wie in der Schülertabelle). */
async function notiz(lernendeId: string, text = NOTIZ): Promise<string> {
  const autorId = randomUUID();
  await db.insert(schema.user).values({ id: autorId, name: 'Testperson Notizautor', email: `autor.${autorId.slice(0, 8)}@example.test` });
  const p = verschluessele(text);
  await db.insert(schema.lernendeNotiz).values({ lernendeId, textVerschluesselt: p.daten, schluesselId: p.schluesselId, autorId });
  return autorId;
}

type Rolle = 'gemeinde' | 'schueler' | 'eltern';
async function konto(name: string, o: { kind?: boolean; rolle: Rolle }): Promise<{ id: string; email: string }> {
  const id = randomUUID();
  const email = o.kind ? `k-${id.slice(0, 12)}@konto.invalid` : `testperson.${id.slice(0, 8)}@example.test`;
  await db.insert(schema.user).values({ id, name, email, emailVerified: true });
  await db.insert(schema.kontoProfil).values({ benutzerId: id, anzeigename: name, istKind: o.kind ?? false });
  await db.insert(schema.gemeindeRolle).values({ benutzerId: id, rolle: o.rolle });
  return { id, email };
}

function als(u: { id: string; email: string }) {
  api.getSession = async () => ({
    user: { id: u.id, name: '[Name]', email: u.email, twoFactorEnabled: false, gesperrtAm: null },
    session: { id: `s-${u.id}`, createdAt: new Date(), userId: u.id },
  });
}

/** Anmeldung mit Beitrag (SEPA, Gesundheit) samt Einwilligungen des Eingangs, aufgenommen über die echte Aufnahme. */
async function aufgenommen(): Promise<string> {
  const [akteur] = await db
    .insert(schema.user)
    .values({ id: randomUUID(), name: 'Testperson Verwaltung', email: `verwaltung.${randomUUID().slice(0, 8)}@example.test` })
    .returning({ id: schema.user.id });
  const daten = {
    sprache: 'de',
    klasse: 'grundkurs',
    vorname: 'Testkind',
    nachname: 'Export',
    geburtsdatum: '2015-04-02',
    eltern1Name: 'Testperson Mutter',
    eltern1Rolle: 'mutter',
    eltern1Email: `testperson.mutter.${randomUUID().slice(0, 6)}@example.test`,
    kontoinhaber: 'Testperson Mutter',
    bank: 'Testbank',
    iban: 'DE02 1203 0000 0000 2020 51',
    einwilligungSepa: 'ja',
    gesundheit: GESUNDHEIT,
    einwilligungGesundheit: 'ja',
    einwilligungAnmeldung: 'ja',
  };
  const p = verschluessele(daten);
  const [e] = await db
    .insert(schema.eingang)
    .values({ art: 'voranmeldung', sprache: 'de', datenVerschluesselt: p.daten, schluesselId: p.schluesselId })
    .returning({ id: schema.eingang.id });
  await db.insert(schema.einwilligung).values(
    ['kontakt', 'datenschutz', 'anmeldung', 'sepa', 'gesundheit'].map((s) => ({
      eingangId: e.id,
      textSchluessel: `voranmeldung.einwilligung.${s}`,
      textVersion: s.slice(0, 1).repeat(64),
      sprache: 'de',
      erteiltAm: erteilt,
    })),
  );
  const r = await nimmVoranmeldungAuf({ eingangId: e.id, akteurId: akteur.id, gruppeId: null, eltern: [] });
  if (!r.ok) throw new Error(r.fehler);
  return r.lernendeId;
}

type Angaben = Record<string, unknown> & { sepa?: { iban: string; kontoinhaber: string }; einwilligungen?: Record<string, unknown> };
type Eintrag = Record<string, unknown> & { angaben: Angaben; notizen?: { text: unknown; erstelltAm: unknown }[] };
const angabenIn = (liste: unknown): Angaben => (liste as { angaben: Angaben }[])[0].angaben;
const eintragIn = (liste: unknown): Eintrag => (liste as Eintrag[])[0];

describe('Datenexport: Angaben der Lernenden (ADR 0054)', () => {
  it('Elternkonto: Gesundheit und Mandat, IBAN nur maskiert; Kinderkonto: weder Mandat noch Gesundheit', async () => {
    const lernendeId = await aufgenommen();
    const eltern = await konto('Testperson Mutter', { rolle: 'eltern' });
    const kind = await konto('Testkind E.', { kind: true, rolle: 'schueler' });
    await db.insert(schema.elternKind).values({ elternId: eltern.id, lernendeId, bestaetigtAm: new Date() });
    await db
      .update(schema.lernende)
      .set({ benutzerId: kind.id, mitgliedsnummer: 'E-100', formularZurueckAm: '2026-12-02' })
      .where(eq(schema.lernende.id, lernendeId));
    const autorId = await notiz(lernendeId);

    // Elternkonto
    const fuerEltern = await exportiereKontodaten(eltern.id);
    const text = JSON.stringify(fuerEltern);
    expect(text).not.toContain(IBAN);
    expect(text).not.toContain('1203');
    const k = angabenIn(fuerEltern.kinder);
    expect(k).toMatchObject({ vorname: 'Testkind', nachname: 'Export', gesundheit: GESUNDHEIT });
    expect(k.sepa).toMatchObject({ kontoinhaber: 'Testperson Mutter', bank: 'Testbank', erteiltAm: erteilt.toISOString() });
    expect(k.sepa?.iban).toBe('DE02 •••• 2051');
    expect(Object.keys(k.einwilligungen ?? {})).toContain('voranmeldung.einwilligung.sepa');
    expect(k.einwilligungen?.['voranmeldung.einwilligung.gesundheit']).toEqual({
      erteiltAm: erteilt.toISOString(),
      textVersion: 'g'.repeat(64),
      sprache: 'de',
    });
    // Neue Angaben der Schülertabelle immer; Notizen nur Text und Datum, ohne Autor
    const ke = eintragIn(fuerEltern.kinder);
    expect(ke).toMatchObject({ mitgliedsnummer: 'E-100', formularZurueckAm: '2026-12-02', abgemeldetAm: null });
    expect(ke.notizen).toHaveLength(1);
    expect(ke.notizen?.[0].text).toBe(NOTIZ);
    expect(Object.keys(ke.notizen?.[0] ?? {}).sort()).toEqual(['erstelltAm', 'text']);
    expect(text).not.toContain(autorId);
    expect(text).not.toContain('Notizautor');

    // Kinderkonto (eigener Datensatz)
    const fuerKind = await exportiereKontodaten(kind.id);
    const kindText = JSON.stringify(fuerKind);
    expect(kindText).not.toContain(IBAN);
    expect(kindText).not.toContain('2051');
    expect(kindText).not.toContain(GESUNDHEIT);
    expect(kindText).not.toContain('sepa');
    expect(kindText).not.toContain('gesundheit');
    expect(kindText).not.toContain('Testbank');
    expect(kindText).not.toContain(NOTIZ);
    const eigen = angabenIn(fuerKind.lernende);
    expect(eigen).toMatchObject({ vorname: 'Testkind', nachname: 'Export' });
    expect(eigen).not.toHaveProperty('sepa');
    expect(eigen).not.toHaveProperty('gesundheit');
    // Unter 16: keine Notizen (auch kein leeres Feld), aber Mitgliedsnummer und „Formular zurück“
    const ee = eintragIn(fuerKind.lernende);
    expect(ee).not.toHaveProperty('notizen');
    expect(ee).toMatchObject({ mitgliedsnummer: 'E-100', formularZurueckAm: '2026-12-02', abgemeldetAm: null });
    expect(Object.keys(eigen.einwilligungen ?? {}).sort()).toEqual([
      'voranmeldung.einwilligung.anmeldung',
      'voranmeldung.einwilligung.datenschutz',
      'voranmeldung.einwilligung.kontakt',
    ]);
    expect(fuerKind.kinder).toEqual([]);

    // Über die Action (Datei, wie sie heruntergeladen wird): ebenso, mit Audit
    als(kind);
    const datei = (await mein.datenExportieren()).datei!;
    expect(datei).not.toContain(IBAN);
    expect(datei).not.toContain(GESUNDHEIT);
    expect(datei).not.toContain(NOTIZ);
    als(eltern);
    const elternDatei = (await mein.datenExportieren()).datei!;
    expect(elternDatei).not.toContain(IBAN);
    expect(elternDatei).toContain('DE02 •••• 2051');
    expect(elternDatei).toContain(GESUNDHEIT);
    expect(elternDatei).toContain(NOTIZ);
  });

  it('eigenes Konto ab 16 (kein Kinderkonto): Gesundheit ja, Mandat der Eltern nein; Altbestand der Einwilligungen tolerant', async () => {
    const jugendlich = await konto('Testperson J.', { rolle: 'schueler' });
    const v = verschluessele({
      vorname: 'Testperson',
      nachname: 'Jugendlich',
      geburtsdatum: '2009-01-01',
      gesundheit: GESUNDHEIT,
      sepa: { kontoinhaber: 'Testperson Mutter', bank: 'Testbank', iban: IBAN, erteiltAm: null },
      // Altbestand: nur der Zeitpunkt
      einwilligungen: {
        'voranmeldung.einwilligung.sepa': erteilt.toISOString(),
        'voranmeldung.einwilligung.gesundheit': erteilt.toISOString(),
      },
    });
    const [l] = await db
      .insert(schema.lernende)
      .values({
        benutzerId: jugendlich.id,
        datenVerschluesselt: v.daten,
        schluesselId: v.schluesselId,
        anzeigename: 'Testperson J.',
        abgemeldetAm: '2026-11-30',
      })
      .returning({ id: schema.lernende.id });
    await notiz(l.id);

    const daten = await exportiereKontodaten(jugendlich.id);
    const text = JSON.stringify(daten);
    expect(text).not.toContain(IBAN);
    expect(text).not.toContain('2051');
    expect(text).not.toContain('Testbank');
    const eigen = angabenIn(daten.lernende);
    expect(eigen).toMatchObject({ gesundheit: GESUNDHEIT });
    const ee = eintragIn(daten.lernende);
    expect(ee).toMatchObject({ mitgliedsnummer: null, formularZurueckAm: null, abgemeldetAm: '2026-11-30' });
    expect(ee.notizen?.map((n) => n.text)).toEqual([NOTIZ]);
    expect(eigen).not.toHaveProperty('sepa');
    expect(eigen.einwilligungen).toEqual({
      'voranmeldung.einwilligung.gesundheit': { erteiltAm: erteilt.toISOString(), textVersion: null, sprache: null },
    });

    // Die Verwaltung berichtigt das Geburtsdatum auf unter 16: Auch ein eigenes Konto bekommt dann nichts davon mehr
    await db
      .update(schema.lernende)
      .set({ sechzehnAm: tagVonHeute(200) })
      .where(eq(schema.lernende.id, l.id));
    const spaeter = JSON.stringify(await exportiereKontodaten(jugendlich.id));
    expect(spaeter).not.toContain(GESUNDHEIT);
    expect(spaeter).not.toContain(NOTIZ);
    expect(spaeter).toContain('2026-11-30');
  });

  it('unbestätigter Eltern-Bezug (Freigabe steht aus): weder Gesundheit noch Mandat', async () => {
    const lernendeId = await aufgenommen();
    const wartend = await konto('Testperson Wartend', { rolle: 'eltern' });
    await db.insert(schema.elternKind).values({ elternId: wartend.id, lernendeId, bestaetigtAm: null });
    await notiz(lernendeId);
    const daten = await exportiereKontodaten(wartend.id);
    const text = JSON.stringify(daten);
    expect(text).not.toContain(GESUNDHEIT);
    expect(text).not.toContain(NOTIZ);
    expect(eintragIn(daten.kinder)).not.toHaveProperty('notizen');
    expect(text).not.toContain('2051');
    expect(text).not.toContain('Testbank');
    const k = angabenIn(daten.kinder);
    expect(k).toMatchObject({ vorname: 'Testkind', nachname: 'Export' });
    expect(k).not.toHaveProperty('sepa');
    expect(k).not.toHaveProperty('gesundheit');
    expect(Object.keys(k.einwilligungen ?? {}).sort()).toEqual([
      'voranmeldung.einwilligung.anmeldung',
      'voranmeldung.einwilligung.datenschutz',
      'voranmeldung.einwilligung.kontakt',
    ]);
    expect((daten.kinder as { bestaetigtAm: unknown }[])[0].bestaetigtAm).toBeNull();
  });

  it('Kinderkonto nach dem 16. Geburtstag (+30 Tage): eigene Gesundheit, Notizen und Einwilligung dazu – das Mandat nie', async () => {
    const lernendeId = await aufgenommen();
    const kind = await konto('Testkind S.', { kind: true, rolle: 'schueler' });
    // Das Konto bleibt ein Kinderkonto (ist_kind), die Person ist aber seit 31 Tagen 16 (Lage „eigene“)
    await db
      .update(schema.lernende)
      .set({ benutzerId: kind.id, sechzehnAm: tagVonHeute(-31) })
      .where(eq(schema.lernende.id, lernendeId));
    await notiz(lernendeId);

    const daten = await exportiereKontodaten(kind.id);
    const text = JSON.stringify(daten);
    expect(text).not.toContain(IBAN);
    expect(text).not.toContain('2051');
    expect(text).not.toContain('Testbank');
    const eigen = angabenIn(daten.lernende);
    expect(eigen).toMatchObject({ vorname: 'Testkind', gesundheit: GESUNDHEIT });
    expect(eigen).not.toHaveProperty('sepa');
    expect(Object.keys(eigen.einwilligungen ?? {})).toContain('voranmeldung.einwilligung.gesundheit');
    expect(Object.keys(eigen.einwilligungen ?? {})).not.toContain('voranmeldung.einwilligung.sepa');
    expect(eintragIn(daten.lernende).notizen?.map((n) => n.text)).toEqual([NOTIZ]);

    // Im Übergang (am 16. Geburtstag) ebenso; am Tag davor noch nicht
    await db
      .update(schema.lernende)
      .set({ sechzehnAm: tagVonHeute(0) })
      .where(eq(schema.lernende.id, lernendeId));
    expect(angabenIn((await exportiereKontodaten(kind.id)).lernende)).toHaveProperty('gesundheit', GESUNDHEIT);
    await db
      .update(schema.lernende)
      .set({ sechzehnAm: tagVonHeute(1) })
      .where(eq(schema.lernende.id, lernendeId));
    const davor = await exportiereKontodaten(kind.id);
    expect(angabenIn(davor.lernende)).not.toHaveProperty('gesundheit');
    expect(eintragIn(davor.lernende)).not.toHaveProperty('notizen');
    expect(JSON.stringify(davor)).not.toContain(NOTIZ);
  });

  it('Datensatz ohne Beitrag: Export unverändert (ohne leere Felder für Mandat und Einwilligungen)', async () => {
    const eltern = await konto('Testperson Ohne', { rolle: 'eltern' });
    const v = verschluessele({ vorname: 'Testkind', nachname: 'Ohne', geburtsdatum: null, eltern: [] });
    const [l] = await db
      .insert(schema.lernende)
      .values({ datenVerschluesselt: v.daten, schluesselId: v.schluesselId, anzeigename: 'Testkind O.' })
      .returning({ id: schema.lernende.id });
    await db.insert(schema.elternKind).values({ elternId: eltern.id, lernendeId: l.id, bestaetigtAm: new Date() });
    const daten = await exportiereKontodaten(eltern.id);
    expect(angabenIn(daten.kinder)).toEqual({
      vorname: 'Testkind',
      nachname: 'Ohne',
      geburtsdatum: null,
      eltern: [],
    });
    // Bestätigte Eltern: Notizen als (leere) Liste, neue Angaben der Schülertabelle leer
    expect(eintragIn(daten.kinder)).toMatchObject({ notizen: [], mitgliedsnummer: null, formularZurueckAm: null, abgemeldetAm: null });
  });
});
