import { randomUUID } from 'node:crypto';
import { and, asc, eq } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { TAG } from '@/lib/cache/tags';
import { schema } from '@/lib/db';
import { zeitraum } from '@/lib/ehrenamt/reihe';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { angemeldetAls, aufrufe, formular, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Ehrenamt (Dienstwand): Zusagen und Absagen mit allen Ergebnissen, Plätze nie unter den Zusagen, Reihen anlegen, ändern und
 * ausfallen lassen, eine Mail je Person und Vorgang, Löschen nur für Entwürfe ohne Zusagen, Namen nur mit Audit-Eintrag, eigene
 * Zusagen im Datenexport. Den letzten Platz bei gleichzeitigen Zusagen prüft `ehrenamt-sperre-postgres.test.ts`. Testdaten fiktiv.
 */
const { client, db } = await verwaltungsUmgebung();
const { HOECHSTENS_ZUSAGEN, sageAb, sageZu } = await import('@/lib/ehrenamt/dienst');
const aktionen = await import('@/server/actions/ehrenamt');
const { ladeDienste, ladeDienstNamen, zaehleLuecken } = await import('@/server/queries/verwaltung/ehrenamt');
const { exportiereKontodaten } = await import('@/server/queries/konto');
afterAll(() => client.close());

const TAG_MS = 86_400_000;
const tagIn = (n: number) => berlinerDatum(new Date(Date.now() + n * TAG_MS));

async function person(): Promise<string> {
  const id = randomUUID();
  await db
    .insert(schema.user)
    .values({ id, name: `Testperson ${id.slice(0, 4)}`, email: `${id.slice(0, 8)}@example.test`, emailVerified: true });
  return id;
}

async function dienst(werte: Partial<typeof schema.dienst.$inferInsert> = {}): Promise<string> {
  const { beginn, ende } = zeitraum(tagIn(5), '10:00', '12:00');
  const [z] = await db
    .insert(schema.dienst)
    .values({ titel: { de: '[Test] Teedienst' }, symbol: 'tee', status: 'veroeffentlicht', beginn, ende, plaetze: 2, ...werte })
    .returning({ id: schema.dienst.id });
  return z.id;
}

const eintraege = (id: string) => db.select().from(schema.dienstEintrag).where(eq(schema.dienstEintrag.dienstId, id));
const zeile = async (id: string) => (await db.select().from(schema.dienst).where(eq(schema.dienst.id, id)))[0]!;
const mails = async () => (await db.select().from(schema.mailAusgang).where(eq(schema.mailAusgang.vorlage, 'konto-dienst'))).length;
const audit = (aktion: string, zielId: string) =>
  db
    .select()
    .from(schema.auditEintrag)
    .where(and(eq(schema.auditEintrag.aktion, aktion), eq(schema.auditEintrag.zielId, zielId)));

const werte = (zusatz: Record<string, string> = {}) => ({
  titelDe: '[Test] Putzen',
  symbol: 'putzen',
  datum: tagIn(3),
  von: '10:00',
  bis: '12:00',
  plaetze: '3',
  ohneKonto: '0',
  ...zusatz,
});
const ziel = (f: Promise<unknown>) => f.then(() => undefined).catch((x: { ziel?: string }) => x.ziel);

describe('Zusagen', () => {
  it('ok, schon, voll, weg, vorbei, fällt aus', async () => {
    const [a, b, c] = [await person(), await person(), await person()];
    const id = await dienst();
    expect(await sageZu(id, a)).toBe('ok');
    expect(await sageZu(id, a)).toBe('schon');
    expect(await sageZu(id, b)).toBe('ok');
    expect(await sageZu(id, c)).toBe('voll');
    expect(await eintraege(id)).toHaveLength(2);

    expect(await sageZu(randomUUID(), a)).toBe('weg');
    expect(await sageZu(await dienst({ status: 'entwurf' }), a)).toBe('weg');
    expect(await sageZu(await dienst({ abgesagtAm: new Date() }), a)).toBe('abgesagt');
    expect(await sageZu(await dienst({ beginn: new Date(Date.now() - 60_000), ende: new Date(Date.now() + 60_000) }), a)).toBe('vorbei');
  });

  it('mündliche Zusagen zählen mit', async () => {
    const id = await dienst({ plaetze: 2, ohneKonto: 1 });
    expect(await sageZu(id, await person())).toBe('ok');
    expect(await sageZu(id, await person())).toBe('voll');
  });

  it('höchstens zwölf offene Zusagen; abgesagte Dienste zählen nicht', async () => {
    const p = await person();
    const alle: string[] = [];
    for (let i = 0; i < HOECHSTENS_ZUSAGEN; i++) {
      alle.push(await dienst());
      expect(await sageZu(alle[i], p)).toBe('ok');
    }
    const mehr = await dienst();
    expect(await sageZu(mehr, p)).toBe('grenze');
    await db.update(schema.dienst).set({ abgesagtAm: new Date() }).where(eq(schema.dienst.id, alle[0]));
    expect(await sageZu(mehr, p)).toBe('ok');
  });

  it('zurücknehmen: nur die eigene Zusage und nur vor Beginn', async () => {
    const [a, b] = [await person(), await person()];
    const id = await dienst({ plaetze: 1 });
    await sageZu(id, a);
    expect(await sageAb(id, b)).toBe('weg');
    expect(await sageAb(id, a)).toBe('ok');
    expect(await sageAb(id, a)).toBe('weg');
    expect(await sageZu(id, b)).toBe('ok');
    const { beginn } = await zeile(id);
    expect(await sageAb(id, b, new Date(beginn.getTime() + 1))).toBe('vorbei');
    expect(await sageAb(randomUUID(), b)).toBe('weg');
  });
});

describe('Verwaltung', () => {
  it('ohne Recht oder zweiten Faktor passiert nichts', async () => {
    const vorher = (await db.select().from(schema.dienst)).length;
    for (const [rolle, zweiFaktor] of [
      ['bildung', true],
      ['leitung', true],
      ['redaktion', false],
    ] as const) {
      await angemeldetAls([{ rolle }], zweiFaktor);
      expect(await aktionen.legeDienstAn({}, formular(werte()))).toEqual({ fehler: 'keinRecht' });
      await expect(aktionen.setzeAusfall(formular({ id: randomUUID(), stand: 'aus' }))).rejects.toThrow('KEIN_RECHT');
    }
    expect(await db.select().from(schema.dienst)).toHaveLength(vorher);
  });

  it('mit ausgeschaltetem Schalter passiert nichts', async () => {
    const vorher = process.env.FUNKTION_EHRENAMT;
    process.env.FUNKTION_EHRENAMT = 'aus';
    try {
      await angemeldetAls([{ rolle: 'redaktion' }]);
      expect(await aktionen.legeDienstAn({}, formular(werte()))).toEqual({ fehler: 'keinRecht' });
    } finally {
      if (vorher === undefined) delete process.env.FUNKTION_EHRENAMT;
      else process.env.FUNKTION_EHRENAMT = vorher;
    }
  });

  it('prüft die Eingabe und nennt das Feld', async () => {
    await angemeldetAls([{ rolle: 'redaktion' }]);
    const fehler = async (zusatz: Record<string, string>) => (await aktionen.legeDienstAn({}, formular(werte(zusatz)))).feldFehler;
    expect(await fehler({ titelDe: ' ' })).toEqual({ titelDe: 'pflicht' });
    expect(await fehler({ symbol: 'rakete' })).toEqual({ symbol: 'symbol' });
    expect(await fehler({ bis: '10:00' })).toEqual({ bis: 'gleicheZeit' });
    expect(await fehler({ ohneKonto: '4' })).toEqual({ ohneKonto: 'mehrAlsPlaetze' });
    expect(await fehler({ abstand: 'woche' })).toEqual({ letzter: 'letzterFehlt' });
    expect(await fehler({ datum: tagIn(-2) })).toEqual({ datum: 'vorbei' });
    expect(await fehler({ veranstaltungId: randomUUID() })).toEqual({ veranstaltungId: 'ungueltig' });
  });

  it('Reihe: anlegen, ändern, ausfallen lassen; eine Mail je Person', async () => {
    await angemeldetAls([{ rolle: 'redaktion' }]);
    const angelegt = await ziel(
      aktionen.legeDienstAn({}, formular(werte({ titelDe: '[Test] Reihe', abstand: 'woche', letzter: tagIn(24), ohneKonto: '1' }))),
    );
    expect(angelegt).toMatch(/^\/verwaltung\/ehrenamt\?angelegt=4&neu=[0-9a-f-]{36}$/);
    expect(aufrufe.updateTag).toContain(TAG.dienste);
    const reihe = await db
      .select()
      .from(schema.dienst)
      .where(eq(schema.dienst.titel, { de: '[Test] Reihe' }))
      .orderBy(asc(schema.dienst.beginn));
    expect(reihe).toHaveLength(4);
    expect(new Set(reihe.map((z) => z.serie)).size).toBe(1);
    // Mündlich zugesagt hat jemand für einen Tag, nicht für die ganze Reihe
    expect(reihe.map((z) => z.ohneKonto)).toEqual([1, 0, 0, 0]);
    expect(await audit('inhalt.angelegt', reihe[0].id)).toHaveLength(1);

    const [a, b] = [await person(), await person()];
    for (const i of [1, 2, 3]) await sageZu(reihe[i].id, a);
    await sageZu(reihe[2].id, b);
    const speichere = (id: string, zusatz: Record<string, string>) =>
      aktionen.speichereDienst({}, formular({ id, ...werte({ titelDe: '[Test] Reihe', ...zusatz }) }));

    // Weniger Plätze als Zusagen: abgelehnt mit dem Tag, an dem es scheitert; nichts wird halb gespeichert
    const zuEng = await speichere(reihe[1].id, { datum: berlinerDatum(reihe[1].beginn), plaetze: '1', umfang: 'folgende' });
    expect(zuEng.feldFehler).toEqual({ plaetze: 'wenigerAlsZugesagt' });
    expect(zuEng.fehlerTag).toMatch(/^[A-Z][a-z]\., \d+\. /);
    expect((await zeile(reihe[1].id)).plaetze).toBe(3);
    // Den Tag einer ganzen Reihe verschiebt niemand aus Versehen
    expect((await speichere(reihe[1].id, { datum: tagIn(11), umfang: 'folgende' })).feldFehler).toEqual({ datum: 'tagNurEinzeln' });
    // Zugesagtes verschwindet nicht als Entwurf
    expect((await speichere(reihe[1].id, { datum: berlinerDatum(reihe[1].beginn), sichtbar: 'entwurf' })).feldFehler).toEqual({
      sichtbar: 'entwurfMitZusagen',
    });

    // Neue Uhrzeit ab dem zweiten Dienst: Der erste bleibt, a und b bekommen je eine Mail, obwohl a dreimal dabei ist
    let vorher = await mails();
    const neueZeit = await speichere(reihe[1].id, {
      datum: berlinerDatum(reihe[1].beginn),
      von: '11:00',
      bis: '13:00',
      umfang: 'folgende',
    });
    expect(neueZeit.bescheid?.personen).toBe(2);
    expect(await mails()).toBe(vorher + 2);
    const nachher = await Promise.all(reihe.map((z) => zeile(z.id)));
    expect(nachher.map((z) => uhrzeitBerlin(z.beginn))).toEqual(['10:00', '11:00', '11:00', '11:00']);
    expect(nachher.map((z) => berlinerDatum(z.beginn))).toEqual(reihe.map((z) => berlinerDatum(z.beginn)));

    // Nur der Titel ändert sich: niemand bekommt Post
    vorher = await mails();
    const nurTitel = await speichere(reihe[1].id, {
      titelDe: '[Test] Reihe neu',
      datum: berlinerDatum(reihe[1].beginn),
      von: '11:00',
      bis: '13:00',
    });
    expect(nurTitel.bescheid).toBeUndefined();
    expect(await mails()).toBe(vorher);

    // Ausfall ab dem dritten Dienst, dann doch: Die Zusagen bleiben stehen
    expect(await ziel(aktionen.setzeAusfall(formular({ id: reihe[2].id, stand: 'aus', umfang: 'folgende' })))).toBe(
      `/verwaltung/ehrenamt/${reihe[2].id}?bescheid=2`,
    );
    expect((await Promise.all(reihe.map((z) => zeile(z.id)))).map((z) => z.abgesagtAm !== null)).toEqual([false, false, true, true]);
    expect(await eintraege(reihe[2].id)).toHaveLength(2);
    expect(await mails()).toBe(vorher + 2);
    await ziel(aktionen.setzeAusfall(formular({ id: reihe[2].id, stand: 'an' })));
    expect((await zeile(reihe[2].id)).abgesagtAm).toBeNull();
  });

  it('ein kommender Dienst rutscht nicht in die Vergangenheit; ein vergangener lässt sich noch ändern', async () => {
    await angemeldetAls([{ rolle: 'redaktion' }]);
    const id = await dienst();
    const { beginn } = await zeile(id);
    const speichere = (dienstId: string, datum: string) => aktionen.speichereDienst({}, formular({ id: dienstId, ...werte({ datum }) }));
    expect((await speichere(id, tagIn(-3))).feldFehler).toEqual({ datum: 'vorbei' });
    expect((await zeile(id)).beginn).toEqual(beginn);
    const alt = await dienst(zeitraum(tagIn(-3), '10:00', '12:00'));
    expect((await speichere(alt, tagIn(-3))).gespeichert).toBeDefined();
  });

  it('wer den Termin für alle folgenden wegnimmt oder wechselt, lässt keinen alten zurück; ein fremder bleibt', async () => {
    await angemeldetAls([{ rolle: 'redaktion' }]);
    const termin = async (wiederholung: string | null) => {
      const [z] = await db
        .insert(schema.veranstaltung)
        .values({
          slug: `test-${randomUUID().slice(0, 8)}`,
          titel: { de: '[Test] Kurs' },
          kategorie: 'bildung',
          status: 'veroeffentlicht',
          beginn: new Date(Date.now() + 3 * TAG_MS),
          wiederholung,
        })
        .returning({ id: schema.veranstaltung.id });
      return z.id;
    };
    const [kurs, anderer, fest] = [await termin('FREQ=WEEKLY'), await termin('FREQ=WEEKLY'), await termin(null)];
    const serie = randomUUID();
    const reihe: string[] = [];
    for (const [i, veranstaltungId] of [kurs, kurs, anderer].entries())
      reihe.push(await dienst({ ...zeitraum(tagIn(5 + 7 * i), '10:00', '12:00'), serie, veranstaltungId }));
    const termine = async () => (await Promise.all(reihe.map(zeile))).map((z) => z.veranstaltungId);
    const speichere = (veranstaltungId: string, umfang = 'folgende') =>
      aktionen.speichereDienst({}, formular({ id: reihe[0], ...werte({ datum: tagIn(5), veranstaltungId, umfang }) }));

    expect((await speichere(kurs, 'einer')).gespeichert).toBeDefined();
    expect(await termine()).toEqual([kurs, kurs, anderer]);
    expect((await speichere(fest)).gespeichert).toBeDefined();
    expect(await termine()).toEqual([fest, null, anderer]);
    expect((await speichere('')).gespeichert).toBeDefined();
    expect(await termine()).toEqual([null, null, anderer]);
    expect((await speichere(kurs)).gespeichert).toBeDefined();
    expect(await termine()).toEqual([kurs, kurs, kurs]);
  });

  it('löscht nur Entwürfe ohne Zusagen', async () => {
    await angemeldetAls([{ rolle: 'redaktion' }]);
    const gezeigt = await dienst();
    const entwurf = await dienst({ status: 'entwurf' });
    expect(await ziel(aktionen.loescheDienst(formular({ id: gezeigt })))).toBeUndefined();
    expect(await zeile(gezeigt)).toBeDefined();
    expect(await ziel(aktionen.loescheDienst(formular({ id: entwurf })))).toBe('/verwaltung/ehrenamt?geloescht=1');
    expect(await zeile(entwurf)).toBeUndefined();
    expect(await audit('inhalt.geloescht', entwurf)).toHaveLength(1);
  });

  it('Namen lesen und austragen: beides im Protokoll, nie mit Namen', async () => {
    const leser = (await angemeldetAls([{ rolle: 'redaktion' }]))!;
    const p = await person();
    const id = await dienst();
    await sageZu(id, p);
    const [name] = await ladeDienstNamen(id, { benutzerId: leser });
    expect(name).toMatchObject({ benutzerId: p, name: `Testperson ${p.slice(0, 4)}` });
    await aktionen.trageAus(formular({ id, benutzerId: p }));
    expect(await eintraege(id)).toHaveLength(0);
    const protokoll = [...(await audit('ehrenamt.namen_gelesen', id)), ...(await audit('ehrenamt.ausgetragen', id))];
    expect(protokoll).toHaveLength(2);
    expect(JSON.stringify(protokoll)).not.toContain('Testperson');
    expect(JSON.stringify(protokoll)).not.toContain(p);
  });

  it('zählt fehlende Helfende ohne Entwürfe und Ausfälle', async () => {
    const start = zeitraum(tagIn(200), '10:00', '12:00');
    await dienst({ ...start, plaetze: 4, ohneKonto: 1 });
    await dienst({ ...start, plaetze: 4, status: 'entwurf' });
    await dienst({ ...start, plaetze: 4, abgesagtAm: new Date() });
    await dienst({ ...start, plaetze: 1, ohneKonto: 1 });
    const ab = new Date(start.beginn.getTime() - TAG_MS);
    expect(zaehleLuecken(await ladeDienste(ab), ab, new Date(ab.getTime() + 7 * TAG_MS))).toEqual({ fehlen: 3, dienste: 1 });
  });
});

describe('Datenschutz', () => {
  it('der Export nennt die eigenen Zusagen und keine fremden', async () => {
    const [a, b] = [await person(), await person()];
    const id = await dienst({ titel: { de: '[Test] Küche' } });
    await sageZu(id, a);
    await sageZu(id, b);
    const daten = await exportiereKontodaten(a);
    expect(daten.dienste).toEqual([
      { titel: { de: '[Test] Küche' }, beginn: (await zeile(id)).beginn, faelltAus: false, eingetragenAm: expect.any(Date) },
    ]);
    expect(JSON.stringify(daten)).not.toContain(b);
  });

  it('mit dem Konto gehen auch die Zusagen, der Dienst bleibt', async () => {
    const p = await person();
    const id = await dienst();
    await sageZu(id, p);
    await db.delete(schema.user).where(eq(schema.user.id, p));
    expect(await eintraege(id)).toHaveLength(0);
    expect(await zeile(id)).toBeDefined();
  });
});
