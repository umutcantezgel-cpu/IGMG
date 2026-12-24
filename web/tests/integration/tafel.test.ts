import { randomUUID } from 'node:crypto';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { TAG } from '@/lib/cache/tags';
import { schema, type Transaktion } from '@/lib/db';
import { type Speise, SPEISEN } from '@/lib/ehrenamt/symbole';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { angemeldetAls, aufrufe, formular, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Die gemeinsame Tafel (Welle 30): decken und umdecken, nie unter die Zusagen, mitziehen und ausfallen mit genau einem Bescheid je
 * Person, und was „Mein Bereich“ und die öffentlichen Seiten davon erfahren. Testdaten fiktiv.
 */
const { client, db } = await verwaltungsUmgebung();
const { speichereTafel, schalteTafel } = await import('@/server/actions/tafel');
const { schalteDienst } = await import('@/server/actions/dienst');
const { speichereVeranstaltung } = await import('@/server/actions/veranstaltungen');
const { deckeTafel, setzeTafelAusfall, zieheTafelNach } = await import('@/lib/ehrenamt/tafel');
const { ladeDienstwand, ladeEigeneDienste, ladeTafelnFuer } = await import('@/server/queries/mein-bereich/ehrenamt');
const { ladeFreiePlaetze, ladeTafeln } = await import('@/server/queries/ehrenamt');
const { ladeDienste, ladeDienstFuerVerwaltung, ladeTafelFuerVerwaltung, ladeTafelNamen, ladeTafelZeilen } =
  await import('@/server/queries/verwaltung/ehrenamt');
afterAll(() => client.close());
afterEach(async () => {
  await db.delete(schema.dienst);
  await db.delete(schema.mailAusgang);
});

const STUNDE = 3_600_000;
const in_ = (stunden: number) => new Date(Math.floor(Date.now() / 60_000) * 60_000 + stunden * STUNDE);

async function person(): Promise<string> {
  const id = (await angemeldetAls([], true))!;
  await db.insert(schema.kontoProfil).values({ benutzerId: id, anzeigename: `Testperson ${id.slice(0, 4)}`, istKind: false });
  await db.insert(schema.gemeindeRolle).values({ benutzerId: id, rolle: 'gemeinde' });
  return id;
}
async function termin(werte: Partial<typeof schema.veranstaltung.$inferInsert> = {}): Promise<string> {
  const [z] = await db
    .insert(schema.veranstaltung)
    .values({
      slug: `test-${randomUUID().slice(0, 8)}`,
      titel: { de: '[Test] Frühstück' },
      kategorie: 'gemeinde',
      status: 'veroeffentlicht',
      beginn: in_(100),
      ende: in_(103),
      ...werte,
    })
    .returning({ id: schema.veranstaltung.id });
  return z.id;
}
const teller = (gedeck: Partial<Record<Speise, number>>, ohne: Partial<Record<Speise, number>> = {}) =>
  Object.fromEntries([
    ...Object.entries(gedeck).map(([s, n]) => [`teller-${s}`, String(n)]),
    ...Object.entries(ohne).map(([s, n]) => [`ohne-${s}`, String(n)]),
  ]) as Record<string, string>;
async function decke(veranstaltungId: string, gedeck: Partial<Record<Speise, number>>, ohne = {}, zusatz: Record<string, string> = {}) {
  await angemeldetAls([{ rolle: 'redaktion' }]);
  return speichereTafel({}, formular({ veranstaltungId, ...teller(gedeck, ohne), ...zusatz }));
}
/** Die Wege der Tafel laufen immer in einer Transaktion */
const inTransaktion = <T>(f: (tx: Transaktion) => Promise<T>): Promise<T> => db.transaction((tx) => f(tx as unknown as Transaktion));
const zeilen = (veranstaltungId: string) => db.select().from(schema.dienst).where(eq(schema.dienst.veranstaltungId, veranstaltungId));
const zeileVon = async (veranstaltungId: string, s: Speise) => (await zeilen(veranstaltungId)).find((z) => z.symbol === s)!;
const mails = async () => (await db.select().from(schema.mailAusgang).where(eq(schema.mailAusgang.vorlage, 'konto-dienst'))).length;
const eintragen = async (veranstaltungId: string, s: Speise, benutzerId: string) =>
  db.insert(schema.dienstEintrag).values({ dienstId: (await zeileVon(veranstaltungId, s)).id, benutzerId });

describe('Decken', () => {
  it('je Speise eine Zeile mit gemeinsamer Kennung, zur Zeit des Termins', async () => {
    const id = await termin();
    expect(await decke(id, { suppe: 3, brot: 2 }, { brot: 1 }, { hinweisDe: '[Test] Bitte Schälchen mitbringen.' })).toEqual({
      gespeichert: expect.any(Number),
    });
    const da = await zeilen(id);
    expect(da.map((z) => [z.symbol, z.plaetze, z.ohneKonto]).sort()).toEqual([
      ['brot', 2, 1],
      ['suppe', 3, 0],
    ]);
    expect(new Set(da.map((z) => z.serie)).size).toBe(1);
    expect(da[0]).toMatchObject({ beginn: in_(100), ende: in_(103), status: 'veroeffentlicht' });
    expect(da.find((z) => z.symbol === 'suppe')!.titel).toEqual({ de: 'Suppe', tr: 'Çorba', en: 'Soup' });
    expect(aufrufe.updateTag).toContain(TAG.dienste);
    const [audit] = await db
      .select()
      .from(schema.auditEintrag)
      .where(and(eq(schema.auditEintrag.zielId, id), eq(schema.auditEintrag.zielTyp, 'tafel')));
    expect(audit).toMatchObject({ aktion: 'inhalt.angelegt', details: { teller: 5 } });
  });

  it('umdecken ändert dieselbe Tafel; ein Teller mit Zusage bleibt stehen', async () => {
    const id = await termin();
    await decke(id, { suppe: 3, brot: 2 });
    const [a, b] = [await person(), await person()];
    await eintragen(id, 'suppe', a);
    await eintragen(id, 'suppe', b);
    expect(await decke(id, { suppe: 1, brot: 2 })).toEqual({ fehler: 'wenigerAlsZugesagt', speise: 'suppe' });
    expect(await decke(id, { suppe: 2, brot: 2 }, { suppe: 1 })).toEqual({ fehler: 'wenigerAlsZugesagt', speise: 'suppe' });
    expect(await decke(id, { brot: 2 })).toEqual({ fehler: 'wenigerAlsZugesagt', speise: 'suppe' });
    expect((await zeilen(id)).length).toBe(2);
    expect(await decke(id, { suppe: 2, obst: 4 })).toMatchObject({ gespeichert: expect.any(Number) });
    const da = await zeilen(id);
    expect(da.map((z) => z.symbol).sort()).toEqual(['obst', 'suppe']);
    expect(new Set(da.map((z) => z.serie)).size).toBe(1);
    expect(await mails()).toBe(0);
  });

  it('weist ab, was nicht geht', async () => {
    const id = await termin();
    expect(await decke(id, {})).toEqual({ fehler: 'leer' });
    expect(await decke(id, { suppe: 13 })).toEqual({ fehler: 'pruefen' });
    expect(await decke(id, { suppe: 1 }, {}, { hinweisDe: 'x'.repeat(201) })).toEqual({ fehler: 'zuLang' });
    expect(await decke(randomUUID(), { suppe: 1 })).toEqual({ fehler: 'nichtGefunden' });
    expect(await decke(await termin({ status: 'entwurf' }), { suppe: 1 })).toEqual({ fehler: 'nichtGefunden' });
    expect(await decke(await termin({ beginn: in_(-5), ende: in_(-3) }), { suppe: 1 })).toEqual({ fehler: 'vorbei' });
    await angemeldetAls([{ rolle: 'bildung' }]);
    expect(await speichereTafel({}, formular({ veranstaltungId: id, ...teller({ suppe: 1 }) }))).toEqual({ fehler: 'keinRecht' });
  });

  it('eine Serie bekommt je Tag eine eigene Tafel', async () => {
    const id = await termin({ wiederholung: 'FREQ=WEEKLY' });
    await decke(id, { suppe: 2 });
    const spaeter = in_(100 + 24);
    const gedeck = Object.fromEntries(SPEISEN.map((s) => [s, { teller: s === 'brot' ? 1 : 0, ohneKonto: 0 }])) as never;
    await inTransaktion((tx) =>
      deckeTafel(tx, { veranstaltungId: id, gedeck, hinweis: null, neueSerie: randomUUID(), benutzerId: 'x' }, spaeter),
    );
    const da = await zeilen(id);
    expect(da.map((z) => z.symbol).sort()).toEqual(['brot', 'suppe']);
    expect(new Set(da.map((z) => berlinerDatum(z.beginn))).size).toBe(2);
    expect(new Set(da.map((z) => z.serie)).size).toBe(2);
  });
});

describe('Zusagen', () => {
  it('geht über denselben Weg wie an der Dienstwand und steht danach auf der eigenen Tafel', async () => {
    const id = await termin();
    await decke(id, { suppe: 2, salat: 1 }, { suppe: 1 });
    const ich = await person();
    const suppe = await zeileVon(id, 'suppe');
    expect(await schalteDienst({ nr: 0 }, formular({ dienstId: suppe.id, will: 'zu' }))).toMatchObject({ ergebnis: 'ok' });
    const [tafel] = await ladeTafelnFuer(ich, new Date());
    expect(tafel.gedecke.map((g) => [g.speise, g.teller, g.andere, g.dabei])).toEqual([
      ['suppe', 2, 1, true],
      ['salat', 1, 0, false],
    ]);
    expect(tafel.schluessel).toBe(`${id}-${berlinerDatum(in_(100))}`);
    // An der Dienstwand hängt keine Suppe; unter „Was ansteht“ steht sie
    expect(await ladeDienstwand(ich, new Date())).toEqual([]);
    expect(await ladeEigeneDienste(ich, new Date())).toMatchObject([{ symbol: 'suppe', terminId: id }]);
  });

  it('niemand erfährt, wer was bringt; die Verwaltung nur mit Eintrag im Protokoll', async () => {
    const id = await termin();
    await decke(id, { suppe: 2 });
    const [andere, ich] = [await person(), await person()];
    await eintragen(id, 'suppe', andere);
    expect(JSON.stringify([await ladeTafelnFuer(ich, new Date()), await ladeTafeln()])).not.toContain(andere);
    const tafel = (await ladeTafelFuerVerwaltung(id, new Date()))!;
    expect(JSON.stringify(tafel)).not.toContain(andere);
    expect((await ladeTafelNamen(tafel, { benutzerId: ich })).map((n) => n.benutzerId)).toEqual([andere]);
    const gelesen = await db
      .select()
      .from(schema.auditEintrag)
      .where(and(eq(schema.auditEintrag.aktion, 'ehrenamt.namen_gelesen'), eq(schema.auditEintrag.zielId, id)));
    expect(gelesen).toHaveLength(1);
  });
});

describe('Der Termin ändert sich', () => {
  it('die Tafel zieht mit, je Person geht ein Bescheid hinaus', async () => {
    const id = await termin();
    await decke(id, { suppe: 2, brot: 2 });
    const [a, b] = [await person(), await person()];
    await eintragen(id, 'suppe', a);
    await eintragen(id, 'brot', a);
    await eintragen(id, 'brot', b);
    expect(await inTransaktion((tx) => zieheTafelNach(tx, id))).toBe(0);
    await db
      .update(schema.veranstaltung)
      .set({ beginn: in_(200), ende: in_(202) })
      .where(eq(schema.veranstaltung.id, id));
    expect(await inTransaktion((tx) => zieheTafelNach(tx, id))).toBe(2);
    expect((await zeilen(id)).every((z) => z.beginn.getTime() === in_(200).getTime() && z.ende.getTime() === in_(202).getTime())).toBe(
      true,
    );
    // Nur das Ende verschiebt sich: kein Bescheid
    await db
      .update(schema.veranstaltung)
      .set({ ende: in_(204) })
      .where(eq(schema.veranstaltung.id, id));
    expect(await inTransaktion((tx) => zieheTafelNach(tx, id))).toBe(0);
    expect((await zeilen(id))[0].ende).toEqual(in_(204));
  });

  it('fällt aus und findet doch statt; dazwischen sieht sie nur, wer etwas mitbringt', async () => {
    const id = await termin();
    await decke(id, { suppe: 2 });
    const [dabei, gast] = [await person(), await person()];
    await eintragen(id, 'suppe', dabei);
    await angemeldetAls([{ rolle: 'redaktion' }]);
    expect(await schalteTafel({}, formular({ veranstaltungId: id, stand: 'aus' }))).toMatchObject({ bescheid: { personen: 1 } });
    expect(await schalteTafel({}, formular({ veranstaltungId: id, stand: 'aus' }))).not.toHaveProperty('bescheid');
    expect(await ladeTafelnFuer(dabei, new Date())).toMatchObject([{ faelltAus: true }]);
    expect(await ladeTafelnFuer(gast, new Date())).toEqual([]);
    expect(await ladeTafeln()).toEqual([]);
    expect((await inTransaktion((tx) => setzeTafelAusfall(tx, id, false))).betroffen).toBe(1);
    expect(await ladeTafeln()).toHaveLength(1);
  });

  it('geht der Termin zurück auf Entwurf, fällt sie aus und je Person geht ein Bescheid hinaus', async () => {
    const id = await termin();
    await decke(id, { suppe: 2, brot: 1 });
    const dabei = await person();
    await eintragen(id, 'suppe', dabei);
    await eintragen(id, 'brot', dabei);
    await angemeldetAls([{ rolle: 'redaktion' }]);
    const werte = { id, titelDe: '[Test] Frühstück', kategorie: 'gemeinde', datum: berlinerDatum(in_(100)), beginnZeit: '10:00' };
    expect(await speichereVeranstaltung({}, formular({ ...werte, status: 'entwurf' }))).toHaveProperty('gespeichert');
    expect((await zeilen(id)).every((z) => z.abgesagtAm)).toBe(true);
    expect(await mails()).toBe(1);
    // Wieder öffentlich: Ob die Tafel stattfindet, entscheidet die Redaktion
    expect(await speichereVeranstaltung({}, formular({ ...werte, status: 'veroeffentlicht' }))).toHaveProperty('gespeichert');
    expect((await zeilen(id)).every((z) => z.abgesagtAm)).toBe(true);
    expect(await mails()).toBe(1);
  });
});

describe('Wo sie steht und wo nicht', () => {
  it('öffentlich mit Zahlen; an der Wand, unter „Mithelfen“ und in der Dienstliste nicht', async () => {
    const id = await termin();
    await decke(id, { suppe: 2, datteln: 1 }, { suppe: 1 });
    expect(await ladeTafeln()).toEqual([
      {
        veranstaltungId: id,
        datum: berlinerDatum(in_(100)),
        gedecke: [
          { speise: 'datteln', teller: 1, vergeben: 0 },
          { speise: 'suppe', teller: 2, vergeben: 1 },
        ],
      },
    ]);
    expect(await ladeFreiePlaetze()).toEqual([]);
    expect(await ladeDienste(new Date())).toEqual([]);
    expect(await ladeDienstFuerVerwaltung((await zeileVon(id, 'suppe')).id)).toBeNull();
    expect(await ladeTafelZeilen(new Date())).toMatchObject([{ veranstaltungId: id, bis: in_(103), teller: 3, vergeben: 1 }]);
    await db
      .update(schema.veranstaltung)
      .set({ imPapierkorbSeit: new Date() })
      .where(inArray(schema.veranstaltung.id, [id]));
    expect(await ladeTafeln()).toEqual([]);
    // Ihre Seite gibt es dann nicht mehr, also auch keine Zeile dorthin
    expect(await ladeTafelZeilen(new Date())).toEqual([]);
  });

  it('ohne Ende im Termin zeigt niemand das technische der Zeile', async () => {
    const id = await termin({ ende: null });
    await decke(id, { suppe: 1 });
    expect((await zeileVon(id, 'suppe')).ende).toEqual(in_(103));
    expect(await ladeTafelZeilen(new Date())).toMatchObject([{ beginn: in_(100), bis: null }]);
    expect(await ladeTafelFuerVerwaltung(id, new Date())).toMatchObject({ beginn: in_(100), bis: null });
    const ich = await person();
    await eintragen(id, 'suppe', ich);
    expect(await ladeEigeneDienste(ich, new Date())).toMatchObject([{ symbol: 'suppe', mitEnde: false }]);
  });
});
