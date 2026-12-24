import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { TAG } from '@/lib/cache/tags';
import { schema } from '@/lib/db';
import { angemeldetAls, aufrufe, formular, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Die Dienstwand von außen (Welle 25): was „Mein Bereich“ zeigt, das Zusagen und Absagen über die Action und was die öffentlichen
 * Seiten erfahren. Nirgends stehen Namen oder Kennungen anderer. Testdaten fiktiv.
 */
const { client, db } = await verwaltungsUmgebung();
const { ladeDienstwand } = await import('@/server/queries/mein-bereich/ehrenamt');
const { ladeFreiePlaetze } = await import('@/server/queries/ehrenamt');
const { schalteDienst } = await import('@/server/actions/dienst');
afterAll(() => client.close());
afterEach(async () => {
  delete process.env.FUNKTION_EHRENAMT;
  await db.delete(schema.dienst);
});

const STUNDE = 3_600_000;
const in_ = (stunden: number) => new Date(Date.now() + stunden * STUNDE);

async function person(istKind = false): Promise<string> {
  const id = (await angemeldetAls([], true))!;
  await db.insert(schema.kontoProfil).values({ benutzerId: id, anzeigename: `Testperson ${id.slice(0, 4)}`, istKind });
  await db.insert(schema.gemeindeRolle).values({ benutzerId: id, rolle: istKind ? 'schueler' : 'gemeinde' });
  return id;
}
async function dienst(titel: string, werte: Partial<typeof schema.dienst.$inferInsert> = {}, zusagen: string[] = []): Promise<string> {
  const [z] = await db
    .insert(schema.dienst)
    .values({ titel: { de: titel }, symbol: 'tee', status: 'veroeffentlicht', beginn: in_(48), ende: in_(50), plaetze: 3, ...werte })
    .returning({ id: schema.dienst.id });
  if (zusagen.length) await db.insert(schema.dienstEintrag).values(zusagen.map((benutzerId) => ({ dienstId: z.id, benutzerId })));
  return z.id;
}
async function termin(werte: Partial<typeof schema.veranstaltung.$inferInsert> = {}): Promise<string> {
  const [z] = await db
    .insert(schema.veranstaltung)
    .values({
      slug: `test-${randomUUID().slice(0, 8)}`,
      titel: { de: '[Test] Fest' },
      kategorie: 'bildung',
      status: 'veroeffentlicht',
      beginn: in_(72),
      ...werte,
    })
    .returning({ id: schema.veranstaltung.id });
  return z.id;
}

describe('Wand in „Mein Bereich“', () => {
  it('zeigt fünf Wochen, zählt andere nur und verrät niemanden', async () => {
    const [andere, ich] = [await person(), await person()];
    const mit = await dienst('Mit mir', { ohneKonto: 1 }, [andere, ich]);
    const frei = await dienst('Frei', { beginn: in_(49) }, [andere]);
    await dienst('Entwurf', { status: 'entwurf' });
    await dienst('Zu spät', { beginn: in_(36 * 24), ende: in_(36 * 24 + 1) });
    await dienst('Vorbei', { beginn: in_(-3), ende: in_(-1) }, [ich]);
    const wand = await ladeDienstwand(ich, new Date());
    expect(wand.map((d) => [d.id, d.andere, d.dabei])).toEqual([
      [mit, 2, true],
      [frei, 1, false],
    ]);
    expect(JSON.stringify(wand)).not.toContain(andere);
    expect(JSON.stringify(wand)).not.toContain('Testperson');
  });

  it('was ausfällt oder schon läuft, sehen nur die, die zugesagt haben', async () => {
    const [ich, andere] = [await person(), await person()];
    await dienst('Fällt aus', { abgesagtAm: new Date() }, [ich]);
    await dienst('Läuft', { beginn: in_(-1), ende: in_(1) }, [ich]);
    expect((await ladeDienstwand(ich, new Date())).map((d) => [d.titel.de, d.faelltAus])).toEqual([
      ['Läuft', false],
      ['Fällt aus', true],
    ]);
    expect(await ladeDienstwand(andere, new Date())).toEqual([]);
  });

  it('ein Termin der Gemeinde steht nur dabei, wenn er öffentlich ist', async () => {
    const ich = await person();
    await dienst('Fest', { veranstaltungId: await termin() });
    await dienst('Geheim', { beginn: in_(49), veranstaltungId: await termin({ status: 'entwurf' }) });
    expect((await ladeDienstwand(ich, new Date())).map((d) => [d.titel.de, d.termin?.titel.de ?? null])).toEqual([
      ['Fest', '[Test] Fest'],
      ['Geheim', null],
    ]);
  });
});

describe('Zusagen und Absagen über das Formular', () => {
  const schalte = (dienstId: string, will: string) => schalteDienst({ nr: 4 }, formular({ dienstId, will }));

  it('trägt immer die angemeldete Person ein und erneuert die öffentlichen Seiten', async () => {
    const fremd = await person();
    const ich = await person();
    const id = await dienst('Tee');
    const vorher = aufrufe.updateTag.length;
    const fd = formular({ dienstId: id, will: 'zu', benutzerId: fremd });
    expect(await schalteDienst({ nr: 4 }, fd)).toEqual({ nr: 5, will: 'zu', ergebnis: 'ok' });
    expect((await db.select().from(schema.dienstEintrag)).map((e) => e.benutzerId)).toEqual([ich]);
    expect(aufrufe.updateTag.slice(vorher)).toContain(TAG.dienste);
    expect(await schalte(id, 'ab')).toMatchObject({ will: 'ab', ergebnis: 'ok' });
    expect(await db.select().from(schema.dienstEintrag)).toEqual([]);
  });

  it('voll erneuert die Wand; was es nicht mehr gibt, bleibt mit seinem Satz stehen, statt wortlos zu verschwinden', async () => {
    const andere = await person();
    const voll = await dienst('Voll', { plaetze: 1 }, [andere]);
    const aus = await dienst('Fällt aus', { abgesagtAm: new Date() });
    const laeuft = await dienst('Läuft', { beginn: in_(-1), ende: in_(1) });
    await person();
    const stand = () => aufrufe.refresh;
    let vorher = stand();
    expect(await schalte(voll, 'zu')).toMatchObject({ ergebnis: 'voll' });
    expect(stand()).toBe(vorher + 1);
    vorher = stand();
    expect(await schalte(aus, 'zu')).toMatchObject({ ergebnis: 'abgesagt' });
    expect(await schalte(laeuft, 'zu')).toMatchObject({ ergebnis: 'vorbei' });
    expect(await schalte(randomUUID(), 'zu')).toMatchObject({ ergebnis: 'weg' });
    expect(stand()).toBe(vorher);
  });

  it('Kinderkonten, ausgeschalteter Bereich und krumme Eingaben: Fehler, nichts gespeichert', async () => {
    const id = await dienst('Tee');
    await person(true);
    expect(await schalte(id, 'zu')).toMatchObject({ ergebnis: 'fehler', fehler: 'keinRecht' });
    await person();
    expect(await schalte('kein-dienst', 'zu')).toMatchObject({ ergebnis: 'fehler' });
    expect(await schalte(id, 'alles')).toMatchObject({ ergebnis: 'fehler' });
    process.env.FUNKTION_EHRENAMT = 'aus';
    expect(await schalte(id, 'zu')).toMatchObject({ ergebnis: 'fehler', fehler: 'keinRecht' });
    expect(await db.select().from(schema.dienstEintrag)).toEqual([]);
  });
});

describe('Öffentlich: freie Plätze', () => {
  it('nur Zeichen, Termin, Zeit und Zahl; ohne volle, ausgefallene, vergangene und nicht öffentliche', async () => {
    const [a, b] = [await person(), await person()];
    const fest = await termin();
    const kurs = await termin({ wiederholung: 'FREQ=WEEKLY' });
    await dienst('[Test] Frau Beispiel kocht', { symbol: 'kueche', ohneKonto: 1 }, [a]);
    await dienst('Voll', { plaetze: 2 }, [a, b]);
    await dienst('Fällt aus', { abgesagtAm: new Date() });
    await dienst('Entwurf', { status: 'entwurf' });
    await dienst('Läuft', { beginn: in_(-1), ende: in_(1) });
    await dienst('Zum Fest', { beginn: in_(70), ende: in_(72), veranstaltungId: fest });
    await dienst('Zum Kurs', { beginn: in_(71), ende: in_(72), veranstaltungId: kurs });
    await dienst('Zum Entwurf', { veranstaltungId: await termin({ status: 'entwurf' }) });
    await dienst('Im Papierkorb', { veranstaltungId: await termin({ imPapierkorbSeit: new Date() }) });
    const plaetze = await ladeFreiePlaetze();
    expect(plaetze.map((p) => [p.symbol, p.veranstaltungId, p.einmalig, p.frei])).toEqual([
      ['kueche', null, true, 1],
      ['tee', fest, true, 3],
      ['tee', kurs, false, 3],
    ]);
    for (const p of plaetze) expect(Object.keys(p).sort()).toEqual(['beginn', 'einmalig', 'frei', 'symbol', 'veranstaltungId']);
    expect(JSON.stringify(plaetze)).not.toContain('Beispiel');
  });
});
