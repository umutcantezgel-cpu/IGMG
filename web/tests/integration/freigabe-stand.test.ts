import { eq, type SQL } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schema } from '@/lib/db';
import { pruefStand } from '@/lib/religioes/pruefstand';
import { angemeldetAls, aufrufe, formular, gezeigterStand, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Freigegeben wird, was man gesehen hat (ADR 0030 Nr. 9): Ändert sich ein Inhalt zwischen Ansehen und Freigeben, trägt keine
 * Freigabe-Action etwas ein – je Inhaltsart und je Weg. Unveränderte Stände gehen durch, Zurückweisen braucht keinen Stand.
 * Alle Texte sind Platzhalter in eckigen Klammern – keine religiösen Inhalte.
 */
const { client, db } = await verwaltungsUmgebung();
const { entscheideFreigabe } = await import('@/server/actions/freigaben');
const { statusSetzen, ausgabeFreigeben } = await import('@/server/actions/koran');
const { folienFreigabe } = await import('@/server/actions/anzeige');
const { bestaetigeBesonderenTag } = await import('@/server/actions/besondere-tage');
afterAll(() => client.close());

const offen = { freigabe: 'zur_pruefung' as const };
const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

type Fall = {
  typ: string;
  id: string;
  tabelle: PgTable;
  wo: SQL;
  /** Änderung einer zweiten Person, während die Prüfseite offen ist – der Status bleibt „zur Prüfung“. */
  aenderung: Record<string, unknown>;
};
const faelle: Record<string, Fall> = {};
const ARTEN = [
  'seite',
  'wissen_thema',
  'quran_wortbedeutung',
  'quran_wortbedeutung_ort',
  'tajwid_regel',
  'hadith_uebersetzung',
  'elifbe_lektion',
  'besonderer_tag',
] as const;
const IM_KORAN_MODUL = ['quran_wortbedeutung', 'quran_wortbedeutung_ort', 'tajwid_regel', 'hadith_uebersetzung'] as const;

const zeile = async (f: Fall) => (await db.select().from(f.tabelle).where(f.wo))[0] as Record<string, unknown>;
const schritte = async (id: string) => ({
  verlauf: (await db.select().from(schema.freigabe).where(eq(schema.freigabe.inhaltId, id))).map((v) => v.status),
  audit: (await db.select().from(schema.auditEintrag).where(eq(schema.auditEintrag.zielId, id))).map((a) => a.aktion),
});
/** Antwort der Action oder Ziel der Weiterleitung */
const antwort = (r: Promise<unknown>) => r.catch((e: { ziel?: string }) => ({ ziel: e.ziel }));

beforeAll(async () => {
  const herkunft = { url: 'https://example.test', version: 'test', sha256: '0'.repeat(64), lizenz: '[Lizenz]' };
  await db.insert(schema.quranQuelle).values({ id: 'tanzil', bezeichnung: '[Quelle]', ...herkunft });
  await db.insert(schema.quranSure).values({ nr: 1, nameAr: '[Sure 1]', verseAnzahl: 1, quelleId: 'tanzil', nameUmschrift: '[Sure Eins]' });
  await db.insert(schema.quranVers).values({ sure: 1, vers: 1, textAr: '[a]' });
  await db.insert(schema.hadithSammlung).values({ id: 'bukhari', name: { de: '[Sammlung]' }, quelle: '[Quelle]', ...herkunft });
  await db.insert(schema.hadithBuch).values({ sammlungId: 'bukhari', nr: 1 });
  await db
    .insert(schema.hadith)
    .values({ sammlungId: 'bukhari', nummer: '1', sortierung: 10, buchNr: 1, textAr: '[h]', textNormalisiert: '[h]' });
});

/** Je Test frische Inhalte „zur Prüfung“, verfasst von einer anderen Person. */
beforeEach(async () => {
  const s = schema;
  for (const t of [s.freigabe, s.auditEintrag, s.seite, s.wissenThema, s.quranWortbedeutung, s.quranWortbedeutungOrt, s.quranWort])
    await db.delete(t);
  for (const t of [s.quranWortform, s.tajwidRegel, s.hadithUebersetzung, s.elifbeLektion, s.besondererTag, s.anzeigeFolie, s.quranAusgabe])
    await db.delete(t);
  const von = (await angemeldetAls([{ rolle: 'religioese_pruefung' }]))!;
  const text = { ...offen, verfasstVon: von };

  const [seite] = await db
    .insert(s.seite)
    .values({ slugDe: 'stand-test', titel: { de: '[Seite]' }, bloecke: [{ typ: 'text', id: 'text000001', inhalt: { de: doc('[alt]') } }] })
    .returning();
  await db.insert(s.freigabe).values({ inhaltTyp: 'seite', inhaltId: seite!.id, art: 'redaktion', status: 'zur_pruefung', von });
  faelle.seite = {
    typ: 'seite',
    id: seite!.id,
    tabelle: s.seite,
    wo: eq(s.seite.id, seite!.id),
    aenderung: { bloecke: [{ typ: 'text', id: 'text000001', inhalt: { de: doc('[neu]') } }] },
  };
  const [thema] = await db
    .insert(s.wissenThema)
    .values({ slug: 'stand-test', kategorie: 'thema', titel: { de: '[Thema]' }, inhalt: { de: doc('[alt]') }, ...text })
    .returning();
  faelle.wissen_thema = {
    typ: 'wissen_thema',
    id: thema!.id,
    tabelle: s.wissenThema,
    wo: eq(s.wissenThema.id, thema!.id),
    aenderung: { inhalt: { de: doc('[alt]'), tr: doc('[neu]') } },
  };
  const [form] = await db.insert(s.quranWortform).values({ textAr: '[a]', vorkommen: 1 }).returning();
  await db.insert(s.quranWort).values({ sure: 1, vers: 1, pos: 1, textAr: '[a]', formId: form!.id });
  const [wort] = await db
    .insert(s.quranWortbedeutung)
    .values({ formId: form!.id, sprache: 'de', bedeutung: '[alt]', ...text })
    .returning();
  faelle.quran_wortbedeutung = {
    typ: 'quran_wortbedeutung',
    id: wort!.id,
    tabelle: s.quranWortbedeutung,
    wo: eq(s.quranWortbedeutung.id, wort!.id),
    aenderung: { anmerkung: '[neu]' },
  };
  await db.insert(s.quranWortbedeutungOrt).values({ sure: 1, vers: 1, pos: 1, sprache: 'de', bedeutung: '[alt]', ...text });
  faelle.quran_wortbedeutung_ort = {
    typ: 'quran_wortbedeutung_ort',
    id: '1|1|1|de',
    tabelle: s.quranWortbedeutungOrt,
    wo: eq(s.quranWortbedeutungOrt.sprache, 'de'),
    aenderung: { bedeutung: '[neu]' },
  };
  await db.insert(s.tajwidRegel).values({ schluessel: 'ghunnah', familie: 'ghunna', name: { de: '[Regel]' }, ...text });
  faelle.tajwid_regel = {
    typ: 'tajwid_regel',
    id: 'ghunnah',
    tabelle: s.tajwidRegel,
    wo: eq(s.tajwidRegel.schluessel, 'ghunnah'),
    aenderung: { erklaerung: { de: doc('[neu]') } },
  };
  await db.insert(s.hadithUebersetzung).values({
    sammlungId: 'bukhari',
    nummer: '1',
    sprache: 'de',
    text: '[alt]',
    uebersetzer: '[Übersetzer]',
    quelle: '[Quelle]',
    lizenz: '[Lizenz]',
    ...text,
  });
  faelle.hadith_uebersetzung = {
    typ: 'hadith_uebersetzung',
    id: 'bukhari|1|de',
    tabelle: s.hadithUebersetzung,
    wo: eq(s.hadithUebersetzung.nummer, '1'),
    aenderung: { text: '[neu]' },
  };
  const [lektion] = await db
    .insert(s.elifbeLektion)
    .values({ nr: 1, slug: 'stand-test', titel: { de: '[Lektion]' }, ...text })
    .returning();
  faelle.elifbe_lektion = {
    typ: 'elifbe_lektion',
    id: lektion!.id,
    tabelle: s.elifbeLektion,
    wo: eq(s.elifbeLektion.id, lektion!.id),
    aenderung: { inhalt: { de: doc('[neu]') } },
  };
  const [tag] = await db
    .insert(s.besondererTag)
    .values({ datum: '2027-05-01', art: 'sonstiges', titel: { de: '[Tag]' }, quelle: 'berechnet', ...text })
    .returning();
  faelle.besonderer_tag = {
    typ: 'besonderer_tag',
    id: tag!.id,
    tabelle: s.besondererTag,
    wo: eq(s.besondererTag.id, tag!.id),
    aenderung: { datum: '2027-05-02' },
  };
  await angemeldetAls([{ rolle: 'administration' }]);
});

describe('Warteschlange „Freigaben“ (Prüfpult und Seitenvorschau)', () => {
  const entscheide = (f: Fall, stand: string | null, entscheidung = 'freigeben') =>
    antwort(
      entscheideFreigabe(
        {},
        formular({ inhaltTyp: f.typ, inhaltId: f.id, entscheidung, kommentar: '[Grund]', ...(stand === null ? {} : { stand }) }),
      ),
    );

  it.each(ARTEN)('%s: geändert seit dem Ansehen oder ohne Stand → nichts eingetragen; neuer Stand geht durch', async (art) => {
    const f = faelle[art]!;
    const vorher = await schritte(f.id);
    const gesehen = await gezeigterStand(f.typ, f.id);
    expect(gesehen).toMatch(/^[0-9a-f]{64}$/);
    await db.update(f.tabelle).set(f.aenderung).where(f.wo);
    const geaendert = await zeile(f);

    for (const stand of [gesehen, null]) expect(await entscheide(f, stand)).toEqual({ fehler: 'veraltet' });
    expect(await zeile(f)).toEqual(geaendert);
    expect(await schritte(f.id)).toEqual(vorher);
    // Die Seite zeigt danach den neuen Stand; Öffentliches ändert sich nicht
    expect(aufrufe.refresh).toBe(2);
    expect(aufrufe.updateTag).toEqual([]);

    expect(await entscheide(f, await gezeigterStand(f.typ, f.id))).toEqual({ ziel: '/verwaltung/freigaben?erledigt=freigeben' });
    expect(await zeile(f)).toMatchObject(art === 'seite' ? { status: 'veroeffentlicht' } : { freigabe: 'geprueft' });
    const danach = await schritte(f.id);
    expect(danach.verlauf.at(-1)).toBe('geprueft');
    expect(danach.audit).toContain('freigabe.erteilt');
  });

  it.each(ARTEN)('%s: unverändert geht durch; Zurückweisen braucht keinen Stand', async (art) => {
    const f = faelle[art]!;
    expect(await entscheide(f, null, 'zurueckweisen')).toEqual({ ziel: '/verwaltung/freigaben?erledigt=zurueckweisen' });
    if (art === 'seite')
      await db.insert(schema.freigabe).values({ inhaltTyp: 'seite', inhaltId: f.id, art: 'redaktion', status: 'zur_pruefung' });
    else await db.update(f.tabelle).set(offen).where(f.wo);
    expect(await entscheide(f, await gezeigterStand(f.typ, f.id))).toEqual({ ziel: '/verwaltung/freigaben?erledigt=freigeben' });
  });
});

describe('Koran & Hadith (statusSetzen)', () => {
  const setze = (f: Fall, stand: string, ziel = 'geprueft') =>
    statusSetzen({}, formular({ art: f.typ, kennung: f.id, ziel, grund: '[Grund]', stand }));

  it.each(IM_KORAN_MODUL)('%s: geändert seit dem Ansehen → „veraltet“, neuer Stand geht durch, Aufheben ohne Stand', async (art) => {
    const f = faelle[art]!;
    const gesehen = await gezeigterStand(f.typ, f.id);
    await db.update(f.tabelle).set(f.aenderung).where(f.wo);
    for (const stand of [gesehen, '']) expect(await setze(f, stand)).toEqual({ fehler: 'veraltet' });
    expect(await zeile(f)).toMatchObject({ freigabe: 'zur_pruefung', geprueftVon: null });
    expect(await schritte(f.id)).toEqual({ verlauf: [], audit: [] });
    expect(aufrufe.refresh).toBe(2);
    expect(await setze(f, await gezeigterStand(f.typ, f.id))).toMatchObject({ status: 'geprueft' });
    expect(await setze(f, '', 'entwurf')).toMatchObject({ status: 'entwurf' });
  });

  it('Übersetzungsausgabe: ein neuer Import zwischen Ansehen und Freigeben wird nicht mit freigegeben', async () => {
    const a = schema.quranAusgabe;
    const [alt] = await db
      .insert(a)
      .values({
        id: 'test-de',
        sprache: 'de',
        titel: '[Ausgabe]',
        uebersetzer: '[Übersetzer]',
        quelle: '[Quelle]',
        version: '1',
        lizenz: '[Lizenz]',
        url: 'https://example.test',
        sha256: 'a'.repeat(64),
        abgerufenAm: new Date('2026-01-01T00:00:00Z'),
      })
      .returning();
    const [neu] = await db
      .update(a)
      .set({ sha256: 'b'.repeat(64) })
      .returning();
    const frei = (stand: string) => ausgabeFreigeben({}, formular({ id: 'test-de', bestaetigt: 'on', stand }));
    for (const stand of [pruefStand('quran_ausgabe', alt!), '']) expect(await frei(stand)).toEqual({ fehler: 'veraltet' });
    expect((await db.select().from(a))[0]).toMatchObject({ aktiv: false, freigegebenVon: null });
    expect(await schritte('test-de')).toEqual({ verlauf: [], audit: [] });
    expect(await frei(pruefStand('quran_ausgabe', neu!))).toMatchObject({ gespeichert: expect.any(Number) });
  });
});

describe('Anzeige-Folie und besonderer Tag', () => {
  it('Folie: anderer Vers seit dem Ansehen → „veraltet“; neuer Stand geht durch', async () => {
    const f = schema.anzeigeFolie;
    const [alt] = await db
      .insert(f)
      .values({ art: 'vers', inhalt: { art: 'vers', sure: 1, von: 1, bis: 1 }, ...offen })
      .returning();
    const [neu] = await db
      .update(f)
      .set({ inhalt: { art: 'vers', sure: 1, von: 1, bis: 2 } })
      .returning();
    const frei = (stand: string) => folienFreigabe({}, formular({ id: alt!.id, ziel: 'geprueft', stand }));
    for (const stand of [pruefStand('anzeige_folie', alt!), '']) expect(await frei(stand)).toEqual({ fehler: 'veraltet' });
    expect((await db.select().from(f))[0]).toMatchObject({ freigabe: 'zur_pruefung' });
    expect(await schritte(alt!.id)).toEqual({ verlauf: [], audit: [] });
    expect(aufrufe.refresh).toBe(2);
    expect(await frei(pruefStand('anzeige_folie', neu!))).toMatchObject({ freigabe: 'geprueft' });
  });

  it('besonderer Tag: anderes Datum seit dem Ansehen → nicht bestätigt, die Liste nennt den Eintrag', async () => {
    const tag = faelle.besonderer_tag!;
    const gesehen = await gezeigterStand(tag.typ, tag.id);
    await db.update(tag.tabelle).set(tag.aenderung).where(tag.wo);
    for (const stand of [gesehen, ''])
      expect(await antwort(bestaetigeBesonderenTag(formular({ id: tag.id, stand })))).toEqual({
        ziel: `/verwaltung/besondere-tage?jahr=2027&veraltet=${tag.id}`,
      });
    expect(await zeile(tag)).toMatchObject({ freigabe: 'zur_pruefung', quelle: 'berechnet' });
    expect(await schritte(tag.id)).toEqual({ verlauf: [], audit: [] });
    await bestaetigeBesonderenTag(formular({ id: tag.id, stand: await gezeigterStand(tag.typ, tag.id) }));
    expect(await zeile(tag)).toMatchObject({ freigabe: 'geprueft', quelle: 'bestaetigt' });
  });
});
