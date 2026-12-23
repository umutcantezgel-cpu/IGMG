import { randomUUID } from 'node:crypto';
import { and, asc, eq } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { schema } from '@/lib/db';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { entschluessele, verschluessele } from '@/lib/krypto';
import type { LernendeDaten } from '@/lib/lernen/verwaltung';
import type { RollenZuweisung } from '@/lib/rechte/matrix';
import { alsRouteHandler, angemeldetAls, formular, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Schülertabelle der Verwaltung (ADR 0054): Rechte und Schalter (Rolle Bildung ja; Redaktion und Leitung nein; ohne zweiten
 * Faktor nein; `lernplattform` aus nein), Verschlüsselung, Audit ohne Personendaten, eindeutige Mitgliedsnummer, Abmelden
 * mit Folgen, Notizen, volle IBAN nur mit `lernende.bankdaten.lesen`, Import aus der Google-Tabelle (Vorschau, Übernehmen)
 * und CSV-Export ohne Gesundheitsangaben und IBAN. Testdaten fiktiv (G-04): Namen wie „Muster“, „Beispiel“, „Örnek“,
 * Telefonnummern aus dem Bereich für Film und Fernsehen (030 23125 …), die Beispiel-IBAN der Bundesbank.
 */
vi.mock('next-intl/server', () => ({ getTranslations: async () => (k: string) => `[${k}]` }));

const { client, db } = await verwaltungsUmgebung();
const tabelle = await import('@/server/actions/schuelertabelle');
const { GET: exportGET } = await import('@/app/[locale]/verwaltung/(geschuetzt)/lernende/export/route');
const { ladeSchuelertabelle, ladeSchuelerZeile, ladeLernendeDetail } = await import('@/server/queries/verwaltung/lernende');
const { verlangeRecht } = await import('@/lib/rechte/pruefe');
afterAll(() => client.close());
afterEach(() => {
  delete process.env.FUNKTION_LERNPLATTFORM;
  delete process.env.FUNKTION_ANMELDUNG_BEITRAG;
});

const BILDUNG: RollenZuweisung[] = [{ rolle: 'bildung' }];
const alsBildung = () => angemeldetAls(BILDUNG);
const BEISPIEL_IBAN = 'DE02120300000000202051';
const heute = () => berlinerDatum(new Date());

/** Ziel einer redirect()-Ausnahme. */
async function ziel(aufruf: Promise<unknown>): Promise<string> {
  const e: unknown = await aufruf.then(
    () => null,
    (x: unknown) => x,
  );
  return (e as { ziel?: string } | null)?.ziel ?? `kein redirect: ${String(e)}`;
}

async function lernendeAnlegen(daten: Partial<LernendeDaten> & Pick<LernendeDaten, 'vorname' | 'nachname'>, nr?: string): Promise<string> {
  const v = verschluessele({ geburtsdatum: null, ...daten });
  const [l] = await db
    .insert(schema.lernende)
    .values({
      datenVerschluesselt: v.daten,
      schluesselId: v.schluesselId,
      anzeigename: `${daten.vorname} ${daten.nachname[0]}.`,
      mitgliedsnummer: nr ?? null,
    })
    .returning({ id: schema.lernende.id });
  return l.id;
}

/** Audit-Einträge einer Aktion in der Reihenfolge ihres Entstehens. */
const audit = async (aktion: string) =>
  db.select().from(schema.auditEintrag).where(eq(schema.auditEintrag.aktion, aktion)).orderBy(asc(schema.auditEintrag.id));
const auditZu = async (aktion: string, zielId: string) =>
  db
    .select()
    .from(schema.auditEintrag)
    .where(and(eq(schema.auditEintrag.aktion, aktion), eq(schema.auditEintrag.zielId, zielId)))
    .orderBy(asc(schema.auditEintrag.id));
const zeileInDb = async (id: string) => (await db.select().from(schema.lernende).where(eq(schema.lernende.id, id)))[0];
const exportAbruf = (abfrage: string) =>
  alsRouteHandler(() => exportGET(new Request(`http://localhost/verwaltung/lernende/export?${abfrage}`)));

/** Wie der CSV-Download eines Reiters der Google-Tabelle: Zähler oben, dann die Kopfzeile. */
const KOPF = [
  'Öğrenci üyelik no.',
  'Isim',
  'Soyisim',
  'Dogum tarihi',
  'Yaşı',
  'Egitim siniflari',
  'Anne Adi',
  'Annesinin Tel.Nr.',
  'Baba Adi',
  'Babasinin Tel.Nr.',
  'Form geri geldimi?',
  'Kaydini sildirenler',
  'Not',
  'Hastalik/Alerji',
];
const zeile = (w: Partial<Record<(typeof KOPF)[number], string>>) => KOPF.map((k) => w[k] ?? '').join(',');

describe('Rechte und Schalter', () => {
  const eingaben = (id: string) =>
    [
      () => tabelle.speichereZelle({ id, feld: 'vorname', wert: 'Elif' }),
      () => tabelle.legeSchuelerAn({ vorname: 'Erika', nachname: 'Muster', klasse: '', geschlecht: '', geburtsdatum: '' }),
      () => tabelle.setzeAbmeldung({ id, abmelden: true }),
      () => tabelle.fuegeNotizHinzu({ id, text: 'Beispielnotiz' }),
      () => tabelle.zeigeIban({ id }),
      () => tabelle.zeigeGesundheit({ id }),
      () => tabelle.pruefeSchuelerImport({}, formular({ inhalt: 'Isim,Soyisim\nErika,Muster', dateiname: 'liste.csv' })),
      () => tabelle.uebernehmeSchuelerImport({}, formular({ inhalt: 'Isim,Soyisim\nErika,Muster', dateiname: 'liste.csv' })),
    ] as const;

  it('Rolle Bildung darf lesen, bearbeiten, anlegen und die IBAN sehen', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({
      vorname: 'Erika',
      nachname: 'Rechte',
      sepa: { kontoinhaber: 'Hatice Beispiel', bank: 'Beispielbank', iban: BEISPIEL_IBAN, erteiltAm: null },
    });
    expect(await tabelle.speichereZelle({ id, feld: 'vorname', wert: 'Elif' })).toMatchObject({ ok: true });
    expect(await tabelle.zeigeIban({ id })).toMatchObject({ ok: true });
    expect((await exportAbruf('format=csv')).status).toBe(200);
  });

  it.each([['redaktion'], ['leitung']] as const)('Rolle %s: keine Action, kein Export', async (rolle) => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Fremd' });
    await angemeldetAls([{ rolle }]);
    for (const aufruf of eingaben(id)) await expect(aufruf()).rejects.toThrow('KEIN_RECHT');
    expect((await exportAbruf('format=csv')).status).toBe(403);
    expect((await zeileInDb(id)).anzeigename).toBe('Erika F.');
  });

  it('ohne zweiten Faktor und abgemeldet: nichts', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Ohne' });
    await angemeldetAls(BILDUNG, false);
    for (const aufruf of eingaben(id)) await expect(aufruf()).rejects.toThrow('KEIN_RECHT');
    expect((await exportAbruf('format=csv')).status).toBe(403);
    await angemeldetAls(null);
    for (const aufruf of eingaben(id)) await expect(aufruf()).rejects.toThrow('KEIN_RECHT');
    expect((await exportAbruf('format=csv')).status).toBe(403);
  });

  it('Schalter lernplattform aus: Actions abgewiesen, Export 404', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Schalter' });
    process.env.FUNKTION_LERNPLATTFORM = 'aus';
    for (const aufruf of eingaben(id)) await expect(aufruf()).rejects.toThrow('KEIN_RECHT');
    expect((await exportAbruf('format=csv')).status).toBe(404);
  });
});

describe('Lesen', () => {
  it('ladeSchuelertabelle entschlüsselt alle Zeilen und schreibt genau einen Audit-Eintrag mit der Anzahl', async () => {
    await alsBildung();
    await lernendeAnlegen({
      vorname: 'Erika',
      nachname: 'Lesebeispiel',
      geburtsdatum: '2014-03-15',
      klasse: 'grundkurs',
      geschlecht: 'weiblich',
      gesundheit: 'Pollen (Beispiel)',
      sepa: { kontoinhaber: 'Hatice Beispiel', bank: 'Beispielbank', iban: BEISPIEL_IBAN, erteiltAm: '2026-12-01' },
    });
    const leser = await verlangeRecht('lernende.lesen');
    const vorher = (await audit('lernende.tabelle_gelesen')).length;
    const zeilen = await ladeSchuelertabelle(leser, true);
    const eintraege = await audit('lernende.tabelle_gelesen');
    expect(eintraege).toHaveLength(vorher + 1);
    expect(eintraege.at(-1)?.details).toEqual({ anzahl: zeilen.length });
    const z = zeilen.find((x) => x.nachname === 'Lesebeispiel');
    expect(z).toMatchObject({
      vorname: 'Erika',
      geburtsdatum: '2014-03-15',
      klasse: 'grundkurs',
      geschlecht: 'weiblich',
      gesundheit: 'Pollen (Beispiel)',
    });
    // IBAN nur maskiert
    expect(z?.sepa).toMatch(/^DE02 .+ 2051$/);
    expect(z?.sepa).not.toContain('1203');
    // Ohne Schalter anmeldung_beitrag: keine Gesundheitsangaben, kein SEPA
    const ohne = (await ladeSchuelertabelle(leser, false)).find((x) => x.nachname === 'Lesebeispiel');
    expect(ohne).toMatchObject({ gesundheit: null, sepa: null });
  });
});

describe('Anlegen und Zellen bearbeiten', () => {
  it('legt verschlüsselt an (Anzeigename, 16. Geburtstag) und protokolliert ohne Personendaten', async () => {
    await alsBildung();
    const r = await tabelle.legeSchuelerAn({
      vorname: 'Erika',
      nachname: 'Verschluesselt',
      klasse: 'grundkurs',
      geschlecht: 'weiblich',
      geburtsdatum: '2014-03-15',
    });
    expect(r).toMatchObject({ ok: true, zeile: { vorname: 'Erika', nachname: 'Verschluesselt', status: 'aktiv', klasse: 'grundkurs' } });
    const id = r.ok ? r.zeile.id : '';
    const z = await zeileInDb(id);
    expect(z).toMatchObject({ anzeigename: 'Erika V.', sechzehnAm: '2030-03-15', eingangId: null });
    const klartext = Buffer.from(z.datenVerschluesselt).toString('latin1');
    expect(klartext).not.toContain('Verschluesselt');
    expect(klartext).not.toContain('2014-03-15');
    expect(entschluessele<LernendeDaten>(z.datenVerschluesselt, z.schluesselId)).toMatchObject({
      vorname: 'Erika',
      nachname: 'Verschluesselt',
    });
    const [e] = await auditZu('lernende.angelegt', id);
    expect(e.details).toEqual({ quelle: 'tabelle' });
  });

  it('prüft Pflichtfelder und Werte', async () => {
    await alsBildung();
    expect(
      await tabelle.legeSchuelerAn({ vorname: ' ', nachname: 'Muster', klasse: 'xyz', geschlecht: '', geburtsdatum: '2999-01-01' }),
    ).toEqual({
      fehler: 'pruefen',
      feldFehler: { vorname: 'pflicht', klasse: 'ungueltig', geburtsdatum: 'datum' },
    });
  });

  it('speichert Zellen; Namen ziehen den Anzeigenamen mit, das Geburtsdatum den 16. Geburtstag; Audit nur mit Feldnamen', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Zelle', geburtsdatum: '2014-03-15' });

    expect(await tabelle.speichereZelle({ id, feld: 'vorname', wert: '  Elif ' })).toMatchObject({ ok: true, zeile: { vorname: 'Elif' } });
    expect((await zeileInDb(id)).anzeigename).toBe('Elif Z.');
    await tabelle.speichereZelle({ id, feld: 'nachname', wert: 'Örnek' });
    expect((await zeileInDb(id)).anzeigename).toBe('Elif Ö.');

    await tabelle.speichereZelle({ id, feld: 'geburtsdatum', wert: '2015-06-01' });
    expect((await zeileInDb(id)).sechzehnAm).toBe('2031-06-01');
    await tabelle.speichereZelle({ id, feld: 'geburtsdatum', wert: '' });
    expect((await zeileInDb(id)).sechzehnAm).toBeNull();

    expect(await tabelle.speichereZelle({ id, feld: 'klasse', wert: 'oo' })).toMatchObject({ ok: true, zeile: { klasse: 'oo' } });
    expect(await tabelle.speichereZelle({ id, feld: 'geschlecht', wert: 'weiblich' })).toMatchObject({
      ok: true,
      zeile: { geschlecht: 'weiblich' },
    });
    expect(
      await tabelle.speichereZelle({ id, feld: 'eltern1', wert: { name: 'Hatice Örnek', telefon: '030 23125 005', rolle: 'mutter' } }),
    ).toMatchObject({ ok: true, zeile: { eltern1: { name: 'Hatice Örnek', telefon: '030 23125 005', rolle: 'mutter' } } });
    expect(
      await tabelle.speichereZelle({ id, feld: 'eltern2', wert: { name: 'Mehmet Örnek', telefon: '', rolle: 'vater' } }),
    ).toMatchObject({
      ok: true,
      zeile: { eltern1: { name: 'Hatice Örnek' }, eltern2: { name: 'Mehmet Örnek', telefon: null, rolle: 'vater' } },
    });
    // E-Mail-Adressen der Eltern bleiben unberührt (Vier-Augen-Regel in der Detailansicht)
    const daten = entschluessele<LernendeDaten>((await zeileInDb(id)).datenVerschluesselt, (await zeileInDb(id)).schluesselId);
    expect(daten.eltern?.every((e) => !e.email)).toBe(true);
    expect(daten.eltern?.every((e) => e.quelle === 'verwaltung')).toBe(true);

    // Formular zurück: Haken setzt heute, Entfernen leert
    expect(await tabelle.speichereZelle({ id, feld: 'formular', wert: true })).toMatchObject({
      ok: true,
      zeile: { formularZurueckAm: heute() },
    });
    expect(await tabelle.speichereZelle({ id, feld: 'formular', wert: false })).toMatchObject({
      ok: true,
      zeile: { formularZurueckAm: null },
    });

    expect(await tabelle.speichereZelle({ id, feld: 'gesundheit', wert: 'Laktose (Beispiel)' })).toMatchObject({
      ok: true,
      zeile: { gesundheit: 'Laktose (Beispiel)' },
    });

    const eintraege = await auditZu('lernende.geaendert', id);
    expect(eintraege.map((e) => (e.details as { feld: string }).feld)).toEqual([
      'vorname',
      'nachname',
      'geburtsdatum',
      'geburtsdatum',
      'klasse',
      'geschlecht',
      'eltern1',
      'eltern2',
      'formular',
      'formular',
      'gesundheit',
    ]);
    const protokoll = JSON.stringify(eintraege);
    for (const personendatum of ['Elif', 'Örnek', 'Hatice', '23125', '2015-06-01', 'Laktose'])
      expect(protokoll).not.toContain(personendatum);
  });

  it('Umbenennen zieht den Anzeigenamen des Kinderkontos mit (Profil und Kontoname); ein eigenes Konto ab 16 nicht', async () => {
    await alsBildung();
    async function konto(name: string, istKind: boolean): Promise<string> {
      const benutzerId = randomUUID();
      await db
        .insert(schema.user)
        .values({ id: benutzerId, name, email: `k-${benutzerId.slice(0, 8)}@konto.invalid`, emailVerified: true });
      await db.insert(schema.kontoProfil).values({ benutzerId, anzeigename: name, istKind });
      return benutzerId;
    }
    const kindKonto = await konto('Erika K.', true);
    const kind = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Kinderkonto' });
    await db.update(schema.lernende).set({ benutzerId: kindKonto }).where(eq(schema.lernende.id, kind));
    const eigenesKonto = await konto('Selbst gewählt', false);
    const gross = await lernendeAnlegen({ vorname: 'Max', nachname: 'Eigenkonto' });
    await db.update(schema.lernende).set({ benutzerId: eigenesKonto }).where(eq(schema.lernende.id, gross));
    const kontoName = async (benutzerId: string) => {
      const [u] = await db.select({ name: schema.user.name }).from(schema.user).where(eq(schema.user.id, benutzerId));
      const [p] = await db
        .select({ anzeigename: schema.kontoProfil.anzeigename })
        .from(schema.kontoProfil)
        .where(eq(schema.kontoProfil.benutzerId, benutzerId));
      return [u.name, p.anzeigename];
    };

    expect(await tabelle.speichereZelle({ id: kind, feld: 'vorname', wert: 'Elif' })).toMatchObject({ ok: true });
    expect(await kontoName(kindKonto)).toEqual(['Elif K.', 'Elif K.']);
    expect(await tabelle.speichereZelle({ id: kind, feld: 'nachname', wert: 'Örnek' })).toMatchObject({ ok: true });
    expect((await zeileInDb(kind)).anzeigename).toBe('Elif Ö.');
    expect(await kontoName(kindKonto)).toEqual(['Elif Ö.', 'Elif Ö.']);
    // Andere Felder lassen das Konto unberührt
    await tabelle.speichereZelle({ id: kind, feld: 'klasse', wert: 'grundkurs' });
    expect(await kontoName(kindKonto)).toEqual(['Elif Ö.', 'Elif Ö.']);

    // Eigenes Konto (nicht Kinderkonto): Datensatz umbenannt, Konto behält seinen Namen
    expect(await tabelle.speichereZelle({ id: gross, feld: 'vorname', wert: 'Mehmet' })).toMatchObject({ ok: true });
    expect((await zeileInDb(gross)).anzeigename).toBe('Mehmet E.');
    expect(await kontoName(eigenesKonto)).toEqual(['Selbst gewählt', 'Selbst gewählt']);
  });

  it('weist Ungültiges ab: falsche Werte, E-Mail-Spalte, unbekannte Zeile, Gesundheit ohne Schalter', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Ungueltig' });
    expect(await tabelle.speichereZelle({ id, feld: 'klasse', wert: 'xyz' })).toMatchObject({ fehler: 'pruefen', grund: 'ungueltig' });
    expect(await tabelle.speichereZelle({ id, feld: 'vorname', wert: '' })).toMatchObject({ fehler: 'pruefen', grund: 'pflicht' });
    expect(await tabelle.speichereZelle({ id, feld: 'geburtsdatum', wert: '31.02.2014' })).toMatchObject({
      fehler: 'pruefen',
      grund: 'datum',
    });
    expect(
      await tabelle.speichereZelle({ id, feld: 'eltern1', wert: { name: 'Hatice Beispiel', telefon: 'kein Telefon', rolle: '' } }),
    ).toMatchObject({ fehler: 'pruefen', grund: 'telefon' });
    expect(await tabelle.speichereZelle({ id, feld: 'email', wert: 'eltern@example.test' })).toMatchObject({ fehler: 'pruefen' });
    expect(await tabelle.speichereZelle({ id: randomUUID(), feld: 'vorname', wert: 'Elif' })).toEqual({ fehler: 'nichtGefunden' });
    process.env.FUNKTION_ANMELDUNG_BEITRAG = 'aus';
    expect(await tabelle.speichereZelle({ id, feld: 'gesundheit', wert: 'Pollen (Beispiel)' })).toEqual({ fehler: 'nichtVerfuegbar' });
    expect(await auditZu('lernende.geaendert', id)).toHaveLength(0);
  });

  it('Mitgliedsnummer ist eindeutig', async () => {
    await alsBildung();
    const a = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Nummer' });
    const b = await lernendeAnlegen({ vorname: 'Max', nachname: 'Nummer' });
    expect(await tabelle.speichereZelle({ id: a, feld: 'nr', wert: 'T-777' })).toMatchObject({ ok: true, zeile: { nr: 'T-777' } });
    expect(await tabelle.speichereZelle({ id: b, feld: 'nr', wert: 'T-777' })).toEqual({ fehler: 'nrVergeben' });
    expect((await zeileInDb(b)).mitgliedsnummer).toBeNull();
    // Dieselbe Nummer erneut an derselben Zeile ist keine Dublette; leer gibt sie frei
    expect(await tabelle.speichereZelle({ id: a, feld: 'nr', wert: 'T-777' })).toMatchObject({ ok: true });
    expect(await tabelle.speichereZelle({ id: a, feld: 'nr', wert: '' })).toMatchObject({ ok: true, zeile: { nr: null } });
    expect(await tabelle.speichereZelle({ id: b, feld: 'nr', wert: 'T-777' })).toMatchObject({ ok: true, zeile: { nr: 'T-777' } });
  });
});

describe('Abmelden und Wiederaufnehmen', () => {
  it('Abmelden beendet die Gruppen und startet die Löschfrist; Wiederaufnehmen hebt Frist und Abmeldetag auf', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Abmeldung' });
    const [g] = await db
      .insert(schema.gruppe)
      .values({ name: { de: 'Testgruppe Abmeldung' } })
      .returning({ id: schema.gruppe.id });
    await db.insert(schema.gruppenMitglied).values({ gruppeId: g.id, lernendeId: id, seit: '2026-09-01' });

    const r = await tabelle.setzeAbmeldung({ id, abmelden: true });
    expect(r).toMatchObject({ ok: true, zeile: { status: 'beendet', abgemeldetAm: heute() } });
    const z = await zeileInDb(id);
    expect(z.status).toBe('beendet');
    const tage = (z.loeschenAb!.getTime() - Date.now()) / 86_400_000;
    expect(tage).toBeGreaterThan(360);
    expect(tage).toBeLessThan(370);
    const [m] = await db.select().from(schema.gruppenMitglied).where(eq(schema.gruppenMitglied.lernendeId, id));
    expect(m.bis).toBe(heute());

    expect(await tabelle.setzeAbmeldung({ id, abmelden: false })).toMatchObject({
      ok: true,
      zeile: { status: 'aktiv', abgemeldetAm: null },
    });
    expect(await zeileInDb(id)).toMatchObject({ status: 'aktiv', loeschenAb: null, abgemeldetAm: null });

    const eintraege = await auditZu('lernende.geaendert', id);
    expect(eintraege.map((e) => e.details)).toEqual([{ status: 'beendet' }, { status: 'aktiv' }]);
  });

  it('unbekannte Zeile und ungültige Eingabe', async () => {
    await alsBildung();
    expect(await tabelle.setzeAbmeldung({ id: randomUUID(), abmelden: true })).toEqual({ fehler: 'nichtGefunden' });
    expect(await tabelle.setzeAbmeldung({ id: 'keine-id', abmelden: 'ja' })).toEqual({ fehler: 'pruefen' });
  });
});

describe('Notizen', () => {
  it('speichert verschlüsselt mit Autor, zeigt sie in Zeile und Detailansicht, Audit ohne Text', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Notiz' });
    const r = await tabelle.fuegeNotizHinzu({ id, text: '  Bringt Hausaufgaben mit (Beispiel)  ' });
    expect(r).toMatchObject({
      ok: true,
      notiz: { text: 'Bringt Hausaufgaben mit (Beispiel)', autorName: 'Testperson Eins', kuerzel: 'TE' },
      zeile: { notizen: 1, notiz: { text: 'Bringt Hausaufgaben mit (Beispiel)' } },
    });
    const [n] = await db.select().from(schema.lernendeNotiz).where(eq(schema.lernendeNotiz.lernendeId, id));
    expect(Buffer.from(n.textVerschluesselt).toString('latin1')).not.toContain('Hausaufgaben');
    expect(entschluessele<string>(n.textVerschluesselt, n.schluesselId)).toBe('Bringt Hausaufgaben mit (Beispiel)');

    await tabelle.fuegeNotizHinzu({ id, text: 'Zweite Notiz (Beispiel)' });
    expect((await ladeSchuelerZeile(id, true))?.notizen).toBe(2);
    const leser = await verlangeRecht('lernende.lesen');
    expect((await ladeLernendeDetail(id, leser))?.notizen.map((x) => x.text)).toEqual([
      'Bringt Hausaufgaben mit (Beispiel)',
      'Zweite Notiz (Beispiel)',
    ]);

    const eintraege = await auditZu('lernende.notiz', id);
    expect(eintraege).toHaveLength(2);
    expect(JSON.stringify(eintraege)).not.toContain('Hausaufgaben');
  });

  it('höchstens 1000 Zeichen, nicht leer, nur zu vorhandenen Lernenden', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Notizgrenze' });
    expect(await tabelle.fuegeNotizHinzu({ id, text: 'x'.repeat(1001) })).toEqual({ fehler: 'pruefen', grund: 'zuLang' });
    expect(await tabelle.fuegeNotizHinzu({ id, text: '   ' })).toEqual({ fehler: 'pruefen', grund: 'pflicht' });
    expect(await tabelle.fuegeNotizHinzu({ id, text: 'x'.repeat(1000) })).toMatchObject({ ok: true });
    expect(await tabelle.fuegeNotizHinzu({ id: randomUUID(), text: 'Beispiel' })).toEqual({ fehler: 'nichtGefunden' });
    expect(await auditZu('lernende.notiz', id)).toHaveLength(1);
  });
});

describe('IBAN ansehen', () => {
  it('nur mit lernende.bankdaten.lesen, nur mit Schalter anmeldung_beitrag, jeder Abruf im Audit (ohne IBAN)', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({
      vorname: 'Erika',
      nachname: 'Bankdaten',
      sepa: { kontoinhaber: 'Hatice Beispiel', bank: 'Beispielbank', iban: BEISPIEL_IBAN, erteiltAm: '2026-12-01' },
    });
    const ohneMandat = await lernendeAnlegen({ vorname: 'Max', nachname: 'Bankdaten' });

    expect(await tabelle.zeigeIban({ id })).toEqual({ ok: true, iban: 'DE02 1203 0000 0000 2020 51' });
    const eintraege = await auditZu('lernende.bankdaten_gelesen', id);
    expect(eintraege).toHaveLength(1);
    expect(JSON.stringify(eintraege[0].details ?? null)).not.toContain('DE02');

    expect(await tabelle.zeigeIban({ id: ohneMandat })).toEqual({ fehler: 'nichtGefunden' });
    expect(await tabelle.zeigeIban({ id: 'keine-id' })).toEqual({ fehler: 'pruefen' });
    process.env.FUNKTION_ANMELDUNG_BEITRAG = 'aus';
    expect(await tabelle.zeigeIban({ id })).toEqual({ fehler: 'nichtVerfuegbar' });

    // Rollen ohne das Recht (auch die Mitgliederverwaltung, die Konten lesen darf)
    delete process.env.FUNKTION_ANMELDUNG_BEITRAG;
    for (const rolle of ['redaktion', 'leitung', 'mitgliederverwaltung'] as const) {
      await angemeldetAls([{ rolle }]);
      await expect(tabelle.zeigeIban({ id })).rejects.toThrow('KEIN_RECHT');
    }
    expect(await auditZu('lernende.bankdaten_gelesen', id)).toHaveLength(1);
  });
});

describe('Gesundheitsangabe ansehen', () => {
  it('nur mit lernende.lesen, nur mit Schalter anmeldung_beitrag, jeder Abruf im Audit (ohne die Angabe)', async () => {
    await alsBildung();
    const id = await lernendeAnlegen({ vorname: 'Erika', nachname: 'Gitter', gesundheit: 'Beispielangabe' });
    const ohne = await lernendeAnlegen({ vorname: 'Max', nachname: 'Gitter' });

    // Auch der zweite Abruf steht im Protokoll: Das Gitter wirft den Wert beim Schließen weg und holt ihn neu
    expect(await tabelle.zeigeGesundheit({ id })).toEqual({ ok: true, gesundheit: 'Beispielangabe' });
    expect(await tabelle.zeigeGesundheit({ id })).toEqual({ ok: true, gesundheit: 'Beispielangabe' });
    const eintraege = await auditZu('lernende.gelesen', id);
    expect(eintraege).toHaveLength(2);
    expect(eintraege[0].details).toEqual({ feld: 'gesundheit' });

    expect(await tabelle.zeigeGesundheit({ id: ohne })).toEqual({ fehler: 'nichtGefunden' });
    expect(await tabelle.zeigeGesundheit({ id: 'keine-id' })).toEqual({ fehler: 'pruefen' });
    process.env.FUNKTION_ANMELDUNG_BEITRAG = 'aus';
    expect(await tabelle.zeigeGesundheit({ id })).toEqual({ fehler: 'nichtVerfuegbar' });
    delete process.env.FUNKTION_ANMELDUNG_BEITRAG;
    expect(await auditZu('lernende.gelesen', id)).toHaveLength(2);
    expect(await auditZu('lernende.gelesen', ohne)).toHaveLength(0);
  });
});

describe('Import aus der Google-Tabelle', () => {
  const DATEI = () =>
    [
      'Hazırlık,TE,OÖ,Toplam',
      '1,2,0,3',
      '',
      KOPF.join(','),
      // Dublette (gleicher Name und Geburtstag wie im Bestand)
      zeile({ Isim: 'Erika', Soyisim: 'Importbestand', 'Dogum tarihi': '24/9/2011', 'Egitim siniflari': 'TE' }),
      // Mitgliedsnummer schon vergeben
      zeile({ 'Öğrenci üyelik no.': 'I-900', Isim: 'Ali', Soyisim: 'Importbeispiel', 'Dogum tarihi': '2015-01-01' }),
      // Abgemeldet
      zeile({
        'Öğrenci üyelik no.': 'I-201',
        Isim: 'Max',
        Soyisim: 'Importbeispiel',
        'Dogum tarihi': '2016-05-10',
        'Egitim siniflari': 'Hazırlık',
        'Kaydini sildirenler': 'X',
      }),
      // Formular zurück, Mutter mit Telefon, Notiz, Gesundheit (die Spalte wird nicht automatisch zugeordnet)
      zeile({
        'Öğrenci üyelik no.': 'I-202',
        Isim: 'Lena',
        Soyisim: 'Importbeispiel',
        'Dogum tarihi': '01.03.2021',
        'Egitim siniflari': 'Anasınıfı',
        'Anne Adi': 'Hatice Örnek',
        'Annesinin Tel.Nr.': '030 23125 003',
        'Form geri geldimi?': 'ja',
        Not: 'Bringt Hausschuhe mit (Beispiel)',
        'Hastalik/Alerji': 'Pollen (Beispiel)',
      }),
      // Ungültiges Datum
      zeile({ Isim: 'Işık', Soyisim: 'Importbeispiel', 'Dogum tarihi': '31.02.2012' }),
      zeile({}),
    ].join('\n');

  it('Vorschau speichert nichts; Übernehmen legt nur fehlerfreie Zeilen ohne Dublette an – Gesundheit nie automatisch', async () => {
    await alsBildung();
    await lernendeAnlegen({ vorname: 'Erika', nachname: 'Importbestand', geburtsdatum: '2011-09-24' }, 'I-900');
    const anzahl = async () => (await db.select({ id: schema.lernende.id }).from(schema.lernende)).length;
    const vorher = await anzahl();

    const v = await tabelle.pruefeSchuelerImport({}, formular({ inhalt: DATEI(), dateiname: 'schueler.csv' }));
    expect(v.fehler).toBeUndefined();
    expect(v.vorschau).toMatchObject({
      dateiname: 'schueler.csv',
      kopfZeile: 4,
      anzahl: { zeilen: 5, uebernehmbar: 2, fehler: 2, dubletten: 1, leer: 1, gesundheit: 0 },
      // 24/9/2011 ist nur als Tag/Monat gültig: die Datei gilt als Tag/Monat
      datumsErkennung: 'tm',
      datumsReihenfolge: 'tm',
      gesundheitIgnoriert: false,
      // Spalte „Hastalik/Alerji“ erkannt, aber nicht zugeordnet: Hinweis auf die Zuordnung von Hand
      gesundheitNichtZugeordnet: true,
    });
    expect(v.vorschau?.zuordnung[KOPF.indexOf('Hastalik/Alerji')]).toBeNull();
    expect(v.vorschau?.beispiele.map((z) => z.gesundheit)).toEqual([false, false]);
    expect(v.vorschau?.beispiele.map((z) => z.vorname)).toEqual(['Max', 'Lena']);
    expect(v.vorschau?.pruefen.map((z) => [z.vorname, z.dublette, z.fehler.map((f) => f.art)])).toEqual([
      ['Erika', true, []],
      ['Ali', false, ['nrVergeben']],
      ['Işık', false, ['datum']],
    ]);
    expect(await anzahl()).toBe(vorher);
    expect(await audit('lernende.importiert')).toHaveLength(0);

    const z = await ziel(tabelle.uebernehmeSchuelerImport({}, formular({ inhalt: DATEI(), dateiname: 'schueler.csv' })));
    expect(z).toBe('/verwaltung/lernende/tabelle?importiert=2');
    expect(await anzahl()).toBe(vorher + 2);

    const [max] = await db.select().from(schema.lernende).where(eq(schema.lernende.mitgliedsnummer, 'I-201'));
    expect(max).toMatchObject({
      status: 'beendet',
      abgemeldetAm: heute(),
      formularZurueckAm: null,
      anzeigename: 'Max I.',
      sechzehnAm: '2032-05-10',
    });
    expect(max.loeschenAb).not.toBeNull();
    expect(entschluessele<LernendeDaten>(max.datenVerschluesselt, max.schluesselId)).toMatchObject({ klasse: 'vorbereitung' });

    const [lena] = await db.select().from(schema.lernende).where(eq(schema.lernende.mitgliedsnummer, 'I-202'));
    expect(lena).toMatchObject({ status: 'aktiv', abgemeldetAm: null, loeschenAb: null, formularZurueckAm: heute() });
    const daten = entschluessele<LernendeDaten>(lena.datenVerschluesselt, lena.schluesselId);
    expect(daten).toMatchObject({
      vorname: 'Lena',
      nachname: 'Importbeispiel',
      geburtsdatum: '2021-03-01',
      klasse: 'kindergarten',
      eltern: [{ name: 'Hatice Örnek', telefon: '030 23125 003', email: null, rolle: 'mutter', quelle: 'verwaltung' }],
    });
    // Ohne Zuordnung von Hand keine Gesundheitsangabe und kein Einwilligungsnachweis
    expect(daten.gesundheit ?? null).toBeNull();
    expect(daten.einwilligungen).toBeUndefined();
    const notizen = await db.select().from(schema.lernendeNotiz).where(eq(schema.lernendeNotiz.lernendeId, lena.id));
    expect(notizen.map((n) => entschluessele<string>(n.textVerschluesselt, n.schluesselId))).toEqual(['Bringt Hausschuhe mit (Beispiel)']);

    const [e] = await audit('lernende.importiert');
    expect(e.details).toEqual({ anzahl: 2, abgemeldet: 1, notizen: 1, gesundheit: 0 });
    expect(JSON.stringify(e)).not.toMatch(/Importbeispiel|Hatice|23125|Pollen/);

    // Dieselbe Datei noch einmal: alles Dubletten, nichts übernommen
    expect(await tabelle.uebernehmeSchuelerImport({}, formular({ inhalt: DATEI(), dateiname: 'schueler.csv' }))).toEqual({
      fehler: 'leer',
    });
    expect(await anzahl()).toBe(vorher + 2);
  });

  it('Zuordnung von Hand, Gesundheit nur mit Schalter, Fehler der Datei', async () => {
    await alsBildung();
    // „Zuname“ und „Hinweis“ erkennt die automatische Zuordnung nicht – von Hand zugeordnet
    const inhalt = ['Vorname;Geschlecht;Zuname;Hinweis', 'Elif;;Zuordnungsbeispiel;Pollen (Beispiel)'].join('\n');
    const auto = await tabelle.pruefeSchuelerImport({}, formular({ inhalt, dateiname: 'liste.csv' }));
    expect(auto.vorschau?.zuordnung).toEqual(['vorname', 'geschlecht', null, null]);
    expect(auto.vorschau?.anzahl).toMatchObject({ uebernehmbar: 0, fehler: 1 });
    const vonHand = await tabelle.pruefeSchuelerImport(
      {},
      formular({
        inhalt,
        dateiname: 'liste.csv',
        zuordnung: JSON.stringify(['vorname', null, 'nachname', 'gesundheit']),
        geschlecht: 'weiblich',
        klasseWennLeer: 'grundkurs',
      }),
    );
    expect(vonHand.vorschau).toMatchObject({
      zuordnung: ['vorname', null, 'nachname', 'gesundheit'],
      anzahl: { uebernehmbar: 1, gesundheit: 1 },
      gesundheitNichtZugeordnet: false,
    });
    expect(vonHand.vorschau?.beispiele[0].gesundheit).toBe(true);
    // Die Vorschau zeigt nur, OB eine Gesundheitsangabe da ist – nie den Inhalt
    expect(JSON.stringify(vonHand.vorschau?.beispiele)).not.toContain('Pollen');
    // Ungültige Zuordnung (Feld doppelt) = automatische Erkennung
    const doppelt = await tabelle.pruefeSchuelerImport(
      {},
      formular({ inhalt, dateiname: 'liste.csv', zuordnung: JSON.stringify(['vorname', 'vorname', 'nachname', null]) }),
    );
    expect(doppelt.vorschau?.zuordnung).toEqual(['vorname', 'geschlecht', null, null]);
    expect(vonHand.vorschau?.beispiele[0]).toMatchObject({
      vorname: 'Elif',
      nachname: 'Zuordnungsbeispiel',
      geschlecht: 'weiblich',
      klasse: 'grundkurs',
    });

    process.env.FUNKTION_ANMELDUNG_BEITRAG = 'aus';
    const ohne = await tabelle.pruefeSchuelerImport({}, formular({ inhalt: DATEI(), dateiname: 'schueler.csv' }));
    expect(ohne.vorschau).toMatchObject({ gesundheitIgnoriert: true, gesundheitNichtZugeordnet: false, anzahl: { gesundheit: 0 } });

    expect(await tabelle.pruefeSchuelerImport({}, formular({ inhalt: '', dateiname: 'leer.csv' }))).toEqual({ fehler: 'datei' });
    const ohneKopf = await tabelle.pruefeSchuelerImport({}, formular({ inhalt: 'a,b\n1,2', dateiname: 'x.csv' }));
    expect(ohneKopf.fehler).toBe('kopf');
    const falscheEndung = new FormData();
    falscheEndung.append('datei', new File(['Isim,Soyisim\nErika,Muster'], 'liste.xlsx'));
    expect(await tabelle.pruefeSchuelerImport({}, falscheEndung)).toEqual({ fehler: 'datei' });
    const datei = new FormData();
    datei.append('datei', new File([['Isim,Soyisim', 'Erika,Dateibeispiel'].join('\n')], 'liste.csv'));
    expect((await tabelle.pruefeSchuelerImport({}, datei)).vorschau?.anzahl.uebernehmbar).toBe(1);
  });

  it('Gesundheit von Hand zugeordnet: ohne Häkchen nichts übernommen; mit Häkchen je Zeile ein Nachweis „papier“', async () => {
    await alsBildung();
    const inhalt = ['Nr,Isim,Soyisim,Hastalık/Alerji', 'G-1,Erika,Gesundheitsimport,Pollen (Beispiel)', 'G-2,Max,Gesundheitsimport,'].join(
      '\n',
    );
    const zuordnung = JSON.stringify(['nr', 'vorname', 'nachname', 'gesundheit']);
    const nachNr = async (nr: string) => db.select().from(schema.lernende).where(eq(schema.lernende.mitgliedsnummer, nr));

    // Automatisch: nicht zugeordnet
    const auto = await tabelle.pruefeSchuelerImport({}, formular({ inhalt, dateiname: 'gesundheit.csv' }));
    expect(auto.vorschau).toMatchObject({
      zuordnung: ['nr', 'vorname', 'nachname', null],
      gesundheitNichtZugeordnet: true,
      anzahl: { gesundheit: 0 },
    });
    // Von Hand: die Vorschau zählt die Zeilen mit Angabe
    const v = await tabelle.pruefeSchuelerImport({}, formular({ inhalt, dateiname: 'gesundheit.csv', zuordnung }));
    expect(v.vorschau?.anzahl).toMatchObject({ uebernehmbar: 2, gesundheit: 1 });

    // Ohne Häkchen (auch mit falschem Wert): abgewiesen, nichts gespeichert, kein Audit
    const vorher = (await audit('lernende.importiert')).length;
    for (const extra of [{}, { gesundheitBestaetigt: 'nein' }, { gesundheitBestaetigt: '' }] as Record<string, string>[])
      expect(await tabelle.uebernehmeSchuelerImport({}, formular({ inhalt, dateiname: 'gesundheit.csv', zuordnung, ...extra }))).toEqual({
        fehler: 'gesundheitBestaetigen',
      });
    expect(await nachNr('G-1')).toHaveLength(0);
    expect(await audit('lernende.importiert')).toHaveLength(vorher);

    // Mit Häkchen: übernommen, Nachweis vom Papierformular mit dem Zeitpunkt der Übernahme
    const vor = Date.now();
    const z = await ziel(
      tabelle.uebernehmeSchuelerImport({}, formular({ inhalt, dateiname: 'gesundheit.csv', zuordnung, gesundheitBestaetigt: 'ja' })),
    );
    expect(z).toBe('/verwaltung/lernende/tabelle?importiert=2');
    const [erika] = await nachNr('G-1');
    const d = entschluessele<LernendeDaten>(erika.datenVerschluesselt, erika.schluesselId);
    expect(d.gesundheit).toBe('Pollen (Beispiel)');
    const nachweis = d.einwilligungen?.['voranmeldung.einwilligung.gesundheit'];
    expect(nachweis).toMatchObject({ textVersion: null, sprache: null, quelle: 'papier' });
    const zeitpunkt = Date.parse(nachweis?.erteiltAm ?? '');
    expect(zeitpunkt).toBeGreaterThanOrEqual(vor - 1000);
    expect(zeitpunkt).toBeLessThanOrEqual(Date.now() + 1000);
    // Zeile ohne Angabe: kein Nachweis
    const [max] = await nachNr('G-2');
    const dm = entschluessele<LernendeDaten>(max.datenVerschluesselt, max.schluesselId);
    expect(dm.gesundheit ?? null).toBeNull();
    expect(dm.einwilligungen).toBeUndefined();
    const e = (await audit('lernende.importiert')).at(-1)!;
    expect(e.details).toEqual({ anzahl: 2, abgemeldet: 0, notizen: 0, gesundheit: 1 });
    expect(JSON.stringify(e)).not.toMatch(/Pollen|Gesundheitsimport/);
  });

  it('Gesundheit von Hand zugeordnet, aber Schalter aus: keine Angabe, kein Häkchen nötig', async () => {
    await alsBildung();
    process.env.FUNKTION_ANMELDUNG_BEITRAG = 'aus';
    const inhalt = ['Nr,Isim,Soyisim,Hastalık/Alerji', 'S-1,Erika,Schalteraus,Pollen (Beispiel)'].join('\n');
    const zuordnung = JSON.stringify(['nr', 'vorname', 'nachname', 'gesundheit']);
    expect(await ziel(tabelle.uebernehmeSchuelerImport({}, formular({ inhalt, dateiname: 'aus.csv', zuordnung })))).toBe(
      '/verwaltung/lernende/tabelle?importiert=1',
    );
    const [erika] = await db.select().from(schema.lernende).where(eq(schema.lernende.mitgliedsnummer, 'S-1'));
    const d = entschluessele<LernendeDaten>(erika.datenVerschluesselt, erika.schluesselId);
    expect(d.gesundheit ?? null).toBeNull();
    expect(d.einwilligungen).toBeUndefined();
  });

  it('Schreibweise der Geburtsdaten: unklare Datei, Wahl in der Vorschau, beim Übernehmen erneut angewandt', async () => {
    await alsBildung();
    const inhalt = ['Nr,Isim,Soyisim,Dogum tarihi', 'D-1,Erika,Datumswahl,3/4/2012', 'D-2,Max,Datumswahl,01.02.2015'].join('\n');
    const geburt = (v: Awaited<ReturnType<typeof tabelle.pruefeSchuelerImport>>) => v.vorschau?.beispiele.map((z) => z.geburtsdatum);

    const erkannt = await tabelle.pruefeSchuelerImport({}, formular({ inhalt, dateiname: 'datum.csv' }));
    expect(erkannt.vorschau).toMatchObject({ datumsErkennung: 'unklar', datumsReihenfolge: 'tm' });
    expect(geburt(erkannt)).toEqual(['2012-04-03', '2015-02-01']);
    const mt = await tabelle.pruefeSchuelerImport({}, formular({ inhalt, dateiname: 'datum.csv', datumsReihenfolge: 'mt' }));
    expect(mt.vorschau).toMatchObject({ datumsErkennung: 'unklar', datumsReihenfolge: 'mt' });
    // Punkt-Daten bleiben Tag/Monat
    expect(geburt(mt)).toEqual(['2012-03-04', '2015-02-01']);
    // Unbekannter Wert = Erkennung
    const unsinn = await tabelle.pruefeSchuelerImport({}, formular({ inhalt, dateiname: 'datum.csv', datumsReihenfolge: 'ym' }));
    expect(unsinn.vorschau?.datumsReihenfolge).toBe('tm');

    expect(await ziel(tabelle.uebernehmeSchuelerImport({}, formular({ inhalt, dateiname: 'datum.csv', datumsReihenfolge: 'mt' })))).toBe(
      '/verwaltung/lernende/tabelle?importiert=2',
    );
    const [erika] = await db.select().from(schema.lernende).where(eq(schema.lernende.mitgliedsnummer, 'D-1'));
    expect(entschluessele<LernendeDaten>(erika.datenVerschluesselt, erika.schluesselId).geburtsdatum).toBe('2012-03-04');
    expect(erika.sechzehnAm).toBe('2028-03-04');
  });
});

describe('Export', () => {
  it('CSV der sichtbaren Ansicht ohne Gesundheit, IBAN und Notizen; Audit mit Anzahl', async () => {
    await alsBildung();
    const erika = await lernendeAnlegen({
      vorname: 'Erika',
      nachname: 'Exportbeispiel',
      geburtsdatum: '2014-03-15',
      klasse: 'grundkurs',
      geschlecht: 'weiblich',
      gesundheit: 'Pollen (Beispiel)',
      eltern: [{ name: 'Hatice Örnek', telefon: '+49 30 23125 004', rolle: 'mutter' }],
      sepa: { kontoinhaber: 'Hatice Örnek', bank: 'Beispielbank', iban: BEISPIEL_IBAN, erteiltAm: '2026-12-01' },
    });
    await lernendeAnlegen({ vorname: 'Max', nachname: 'Exportbeispiel', klasse: 'kindergarten', geschlecht: 'maennlich' });
    await tabelle.fuegeNotizHinzu({ id: erika, text: 'Vertrauliche Notiz (Beispiel)' });

    const antwort = await exportAbruf('format=csv&q=Exportbeispiel');
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(antwort.headers.get('content-disposition')).toBe(`attachment; filename="[csv.dateiname]-${heute()}.csv"`);
    expect(antwort.headers.get('cache-control')).toBe('no-store');
    expect(antwort.headers.get('x-content-type-options')).toBe('nosniff');
    const csv = await antwort.text();
    const zeilen = csv
      .replace(/^\uFEFF/, '')
      .trimEnd()
      .split('\r\n');
    expect(zeilen).toHaveLength(3);
    expect(zeilen[0]).toContain('[csv.vorname]');
    expect(zeilen[0]).toContain('[csv.sepa]');
    expect(csv).toContain('Erika;Exportbeispiel;15.03.2014');
    expect(csv).toContain('Max;Exportbeispiel');
    // Telefonnummer mit „+“: Formelschutz
    expect(csv).toContain("'+49 30 23125 004");
    for (const geheim of ['Pollen', 'DE02', '0202051', '2051', 'Vertrauliche']) expect(csv).not.toContain(geheim);

    const e = (await audit('lernende.exportiert')).at(-1)!;
    expect(e.details).toEqual({ anzahl: 2, format: 'csv', reiter: 'alle', filter: '', suche: true });
    expect(JSON.stringify(e)).not.toContain('Exportbeispiel');

    // Ansicht: Reiter und Filter wirken wie in der Tabelle
    const kiga = await (await exportAbruf('format=csv&q=Exportbeispiel&reiter=kindergarten')).text();
    expect(kiga).toContain('Max;Exportbeispiel');
    expect(kiga).not.toContain('Erika');
    expect((await audit('lernende.exportiert')).at(-1)?.details).toEqual({
      anzahl: 1,
      format: 'csv',
      reiter: 'kindergarten',
      filter: '',
      suche: true,
    });
    const gefiltert = await (await exportAbruf('format=csv&q=Exportbeispiel&f-klasse=grundkurs')).text();
    expect(gefiltert).toContain('Erika;Exportbeispiel');
    expect(gefiltert).not.toContain('Max;');
    expect((await audit('lernende.exportiert')).at(-1)?.details).toMatchObject({ anzahl: 1, filter: 'klasse', suche: true });

    // Ohne Schalter anmeldung_beitrag: keine SEPA-Spalte
    process.env.FUNKTION_ANMELDUNG_BEITRAG = 'aus';
    const ohne = await (await exportAbruf('format=csv&q=Exportbeispiel')).text();
    expect(ohne).not.toContain('[csv.sepa]');
  });

  it('Suche und Filter über Gesundheit oder Notiz wählen im Export keine Zeilen aus (Art. 9); Audit nur mit Spaltennamen', async () => {
    await alsBildung();
    const erika = await lernendeAnlegen({
      vorname: 'Erika',
      nachname: 'Auswahlschutz',
      klasse: 'grundkurs',
      gesundheit: 'Asthma (Beispiel)',
    });
    await lernendeAnlegen({ vorname: 'Max', nachname: 'Auswahlschutz', klasse: 'grundkurs', gesundheit: 'Zöliakie (Beispiel)' });
    await tabelle.fuegeNotizHinzu({ id: erika, text: 'Sonderbegriff Quarzsand (Beispiel)' });
    const datenzeilen = (csv: string) =>
      csv
        .replace(/^\uFEFF/, '')
        .trimEnd()
        .split('\r\n')
        .slice(1);
    const letztesAudit = async () => (await audit('lernende.exportiert')).at(-1)!;

    // Filter auf Gesundheit wirkt nicht: nicht nur die betroffene Zeile, sondern beide
    const filterG = await (await exportAbruf('format=csv&q=Auswahlschutz&f-gesundheit=asthma')).text();
    expect(datenzeilen(filterG)).toHaveLength(2);
    expect(filterG).toContain('Max;Auswahlschutz');
    expect(filterG).not.toMatch(/Asthma|Zöliakie/);
    expect((await letztesAudit()).details).toEqual({ anzahl: 2, format: 'csv', reiter: 'alle', filter: '', suche: true });
    // Ebenso der Filter auf Notizen; wirksame Filter stehen mit Namen im Audit
    const filterN = await (await exportAbruf('format=csv&q=Auswahlschutz&f-notiz=quarzsand&f-klasse=grundkurs')).text();
    expect(datenzeilen(filterN)).toHaveLength(2);
    expect((await letztesAudit()).details).toEqual({ anzahl: 2, format: 'csv', reiter: 'alle', filter: 'klasse', suche: true });

    // Suche nach einem Begriff, der nur in Gesundheit bzw. Notiz steht: trifft im Export nichts (keine Liste „mit Asthma“)
    for (const begriff of ['Asthma', 'Quarzsand']) {
      const csv = await (await exportAbruf(`format=csv&q=${begriff}`)).text();
      expect(csv).not.toContain('Auswahlschutz');
      expect(datenzeilen(csv)).toHaveLength(0);
      const e = await letztesAudit();
      expect(e.details).toEqual({ anzahl: 0, format: 'csv', reiter: 'alle', filter: '', suche: true });
      expect(JSON.stringify(e)).not.toMatch(/Asthma|Quarzsand|asthma|quarzsand|Auswahlschutz/);
    }
    // Sortierung nach Gesundheit fällt weg (Grundordnung nach Nachname, Vorname; absteigend nach Gesundheit käme Max zuerst)
    const sortiert = await (await exportAbruf('format=csv&q=Auswahlschutz&sort=-gesundheit')).text();
    expect(datenzeilen(sortiert).map((z) => z.split(';')[1])).toEqual(['Erika', 'Max']);
  });

  it('nur CSV, nicht der Reiter Lehrkräfte', async () => {
    await alsBildung();
    const vorher = (await audit('lernende.exportiert')).length;
    expect((await exportAbruf('format=json')).status).toBe(400);
    expect((await exportAbruf('format=csv&reiter=lehrkraefte')).status).toBe(400);
    expect(await audit('lernende.exportiert')).toHaveLength(vorher);
  });
});
