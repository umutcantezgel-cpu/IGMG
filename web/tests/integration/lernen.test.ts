import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { schema } from '@/lib/db';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { verschluessele } from '@/lib/krypto';
import { tagPlus } from '@/lib/lernen/termine';
import { verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Lernplattform-Unterricht (AUFTRAG 3.5): Termine aus der Serie, Anwesenheit mit Vorbelegung aus Fehlmeldungen,
 * Fortschritt und Hifz nur durch die Lehrkraft der Gruppe, Eltern nur für ihr Kind, Gruppenisolation.
 */
const { client, db } = await verwaltungsUmgebung();
const lernen = await import('@/lib/lernen/dienst');
const { ladeGruppenKontext } = await import('@/lib/rechte/gemeinde');
const { hifzDesKindes, hifzStandDerGruppe, standDerStunde } = await import('@/server/queries/mein-bereich/unterricht');
afterAll(() => client.close());

const heute = berlinerDatum(new Date());

async function person(name: string): Promise<string> {
  const id = randomUUID();
  await db.insert(schema.user).values({ id, name, email: `${id.slice(0, 8)}@example.test`, emailVerified: true });
  return id;
}
async function kind(name: string): Promise<string> {
  const v = verschluessele({ name });
  const [z] = await db
    .insert(schema.lernende)
    .values({ datenVerschluesselt: v.daten, schluesselId: v.schluesselId, anzeigename: name, sechzehnAm: '2031-01-01' })
    .returning({ id: schema.lernende.id });
  return z.id;
}

const p = {} as Record<'hoca' | 'aufsicht' | 'hocaB' | 'eltern', string>;
const l = {} as Record<'a' | 'b' | 'c', string>;
let gruppeA: string;
let gruppeB: string;

beforeAll(async () => {
  const wochentage = [0, 1, 2, 3, 4, 5, 6];
  [{ id: gruppeA }] = await db
    .insert(schema.gruppe)
    .values({ name: { de: 'Gruppe A' }, wochentage, uhrzeitVon: '10:00', uhrzeitBis: '12:00', beginn: tagPlus(heute, -14) })
    .returning({ id: schema.gruppe.id });
  [{ id: gruppeB }] = await db
    .insert(schema.gruppe)
    .values({ name: { de: 'Gruppe B' }, wochentage: [6] })
    .returning({ id: schema.gruppe.id });
  p.hoca = await person('Hoca A');
  p.aufsicht = await person('Aufsicht A');
  p.hocaB = await person('Hoca B');
  p.eltern = await person('Eltern A');
  await db.insert(schema.gruppenLeitung).values([
    { gruppeId: gruppeA, benutzerId: p.hoca, rolle: 'lehrkraft' },
    { gruppeId: gruppeA, benutzerId: p.aufsicht, rolle: 'aufsicht' },
    { gruppeId: gruppeB, benutzerId: p.hocaB, rolle: 'lehrkraft' },
  ]);
  l.a = await kind('Kind A');
  l.b = await kind('Kind B');
  l.c = await kind('Kind C');
  await db.insert(schema.gruppenMitglied).values([
    { gruppeId: gruppeA, lernendeId: l.a, seit: tagPlus(heute, -30) },
    { gruppeId: gruppeA, lernendeId: l.b, seit: tagPlus(heute, -30) },
    { gruppeId: gruppeB, lernendeId: l.c, seit: tagPlus(heute, -30) },
  ]);
  await db.insert(schema.elternKind).values({ elternId: p.eltern, lernendeId: l.a });
  await db.insert(schema.lehrplanStufe).values([
    { kursart: 'elifbe', reihenfolge: 1, titel: { de: 'Stufe 1' } },
    { kursart: 'elifbe', reihenfolge: 2, titel: { de: 'Stufe 2' } },
  ]);
  await db
    .insert(schema.quranQuelle)
    .values({ id: 'test', bezeichnung: 'Test', url: 'https://example.test', version: '1', sha256: 'x', lizenz: 'x' });
  await db.insert(schema.quranSure).values({ nr: 1, nameAr: 'x', verseAnzahl: 7, quelleId: 'test' });
});

describe('Termine', () => {
  it('erzeugt die Serie idempotent', async () => {
    const neu = await lernen.erzeugeTermine(gruppeA, tagPlus(heute, -7), tagPlus(heute, 7));
    expect(neu).toBe(15);
    expect(await lernen.erzeugeTermine(gruppeA, tagPlus(heute, -7), tagPlus(heute, 7))).toBe(0);
  });

  it('Lehrkraft sieht nur Termine ihrer Gruppen', async () => {
    const a = await lernen.termineDerLeitung(await ladeGruppenKontext(p.hoca), heute, heute);
    expect(a).toHaveLength(1);
    expect(a[0].gruppe).toBe('Gruppe A');
    expect(await lernen.termineDerLeitung(await ladeGruppenKontext(p.eltern), heute, heute)).toEqual([]);
  });
});

describe('Anwesenheit (B-23)', () => {
  it('Fehlmeldung der Eltern belegt „entschuldigt“ vor; Erfassung nur für Mitglieder', async () => {
    const elternKontext = await ladeGruppenKontext(p.eltern);
    expect(await lernen.meldeFehlen(l.a, heute, 'krank', elternKontext)).toBe(true);
    await expect(lernen.meldeFehlen(l.b, heute, 'krank', elternKontext)).rejects.toThrow();
    const [termin] = await lernen.termineDerLeitung(await ladeGruppenKontext(p.hoca), heute, heute);
    const liste = (await lernen.anwesenheitsListe(termin.id, await ladeGruppenKontext(p.aufsicht)))!;
    expect(liste.zeilen.map((z) => [z.name, z.status])).toEqual([
      ['Kind A', 'entschuldigt'],
      ['Kind B', 'anwesend'],
    ]);
    const gespeichert = await lernen.erfasseAnwesenheit(
      termin.id,
      [
        { lernendeId: l.a, status: 'entschuldigt' },
        { lernendeId: l.b, status: 'verspaetet', notiz: 'Bus' },
        { lernendeId: l.c, status: 'anwesend' },
      ],
      await ladeGruppenKontext(p.hoca),
    );
    expect(gespeichert).toBe(2);
    const zeile = await db.select().from(schema.anwesenheit).where(eq(schema.anwesenheit.lernendeId, l.b));
    expect(Buffer.from(zeile[0].notizVerschluesselt!).toString('utf8')).not.toContain('Bus');
  });

  it('fremde Lehrkraft und Eltern dürfen nicht erfassen (Gruppenisolation)', async () => {
    const [termin] = await lernen.termineDerLeitung(await ladeGruppenKontext(p.hoca), heute, heute);
    await expect(lernen.anwesenheitsListe(termin.id, await ladeGruppenKontext(p.hocaB))).rejects.toThrow();
    await expect(lernen.anwesenheitsListe(termin.id, await ladeGruppenKontext(p.eltern))).rejects.toThrow();
  });
});

describe('Fortschritt und Hifz', () => {
  it('nur die Lehrkraft (nicht die Aufsicht) setzt Fortschritt', async () => {
    const [stufe] = await db.select().from(schema.lehrplanStufe).where(eq(schema.lehrplanStufe.reihenfolge, 1));
    expect(await lernen.setzeFortschritt(gruppeA, l.a, stufe.id, 'sicher', await ladeGruppenKontext(p.hoca))).toBe(true);
    await expect(lernen.setzeFortschritt(gruppeA, l.a, stufe.id, 'abgeschlossen', await ladeGruppenKontext(p.aufsicht))).rejects.toThrow();
    expect(await lernen.setzeFortschritt(gruppeA, l.c, stufe.id, 'sicher', await ladeGruppenKontext(p.hoca))).toBe(false);
    const f = await lernen.fortschrittDerGruppe(gruppeA, 'elifbe', await ladeGruppenKontext(p.hoca));
    expect(f.stufen).toHaveLength(2);
    expect(f.lernende.find((x) => x.id === l.a)?.stand[stufe.id]).toBe('sicher');
  });

  it('Hifz prüft Sure und Verse gegen den Koran', async () => {
    const k = await ladeGruppenKontext(p.hoca);
    expect(await lernen.trageHifzEin(gruppeA, { lernendeId: l.a, sure: 1, vonVers: 1, bisVers: 7, bewertung: 5 }, k)).toEqual(
      expect.any(String),
    );
    expect(await lernen.trageHifzEin(gruppeA, { lernendeId: l.a, sure: 1, vonVers: 1, bisVers: 8, bewertung: 5 }, k)).toBeNull();
    expect(await lernen.trageHifzEin(gruppeA, { lernendeId: l.a, sure: 1, vonVers: 1, bisVers: 3, bewertung: 6 }, k)).toBeNull();
  });

  it('Hifz zurücknehmen: nur der eigene Eintrag, nur am selben Tag', async () => {
    const k = await ladeGruppenKontext(p.hoca);
    const zuLang = (await lernen.trageHifzEin(gruppeA, { lernendeId: l.b, sure: 1, vonVers: 1, bisVers: 7, bewertung: null }, k))!;
    await expect(lernen.nimmHifzZurueck(gruppeA, zuLang, await ladeGruppenKontext(p.aufsicht))).rejects.toThrow();
    await expect(lernen.nimmHifzZurueck(gruppeA, zuLang, await ladeGruppenKontext(p.hocaB))).rejects.toThrow();
    const andere = { lernendeId: l.b, sure: 1, vonVers: 1, bisVers: 2 };
    const [fremd, alt] = await db
      .insert(schema.hifzEintrag)
      .values([
        { ...andere, lehrkraftId: p.hocaB },
        { ...andere, lehrkraftId: p.hoca, datum: tagPlus(heute, -1) },
      ])
      .returning({ id: schema.hifzEintrag.id });
    expect(await lernen.nimmHifzZurueck(gruppeA, fremd.id, k)).toBe(false);
    expect(await lernen.nimmHifzZurueck(gruppeA, alt.id, k)).toBe(false);
    expect(await lernen.nimmHifzZurueck(gruppeA, zuLang, k)).toBe(true);
    expect(await lernen.nimmHifzZurueck(gruppeA, zuLang, k)).toBe(false);
    await db.delete(schema.hifzEintrag).where(eq(schema.hifzEintrag.lernendeId, l.b));
  });

  it('Hifz-Band: Stand nur für die Lehrkraft und nur für Kinder, die heute in der Gruppe sind; Eltern ohne Bewertung', async () => {
    const ehemalig = await kind('Kind Ehemalig');
    await db
      .insert(schema.gruppenMitglied)
      .values({ gruppeId: gruppeA, lernendeId: ehemalig, seit: tagPlus(heute, -30), bis: tagPlus(heute, -1) });
    await db.insert(schema.hifzEintrag).values([
      { lernendeId: l.b, sure: 1, vonVers: 1, bisVers: 4, bewertung: 2, datum: tagPlus(heute, -7) },
      { lernendeId: l.b, sure: 1, vonVers: 3, bisVers: 5, datum: tagPlus(heute, -1) },
      { lernendeId: l.c, sure: 1, vonVers: 1, bisVers: 2 },
      { lernendeId: ehemalig, sure: 1, vonVers: 1, bisVers: 2 },
    ]);
    const stand = await hifzStandDerGruppe(gruppeA, await ladeGruppenKontext(p.hoca), heute);
    expect([...stand!.keys()].sort()).toEqual([l.a, l.b].sort());
    expect(stand!.get(l.a)?.heute).toBe(true);
    expect(stand!.get(l.b)).toEqual({
      heute: false,
      letzte: { sure: 1, von: 3, bis: 5 },
      suren: [
        {
          nr: 1,
          stuecke: [
            { von: 1, bis: 2, bewertung: 2, datum: tagPlus(heute, -7) },
            { von: 3, bis: 5, bewertung: null, datum: tagPlus(heute, -1) },
          ],
        },
      ],
    });
    for (const fremd of [p.aufsicht, p.hocaB, p.eltern])
      expect(await hifzStandDerGruppe(gruppeA, await ladeGruppenKontext(fremd), heute)).toBeNull();
    const k = await ladeGruppenKontext(p.eltern);
    expect((await hifzDesKindes(l.a, k))?.suren).toEqual([{ nr: 1, stuecke: [{ von: 1, bis: 7, bewertung: null, datum: heute }] }]);
    expect(await hifzDesKindes(l.b, k)).toBeNull();
  });

  it('Eltern sehen ihr Kind, nicht andere', async () => {
    const k = await ladeGruppenKontext(p.eltern);
    const u = await lernen.lernendenUebersicht(l.a, k);
    expect(u.gruppen.map((g) => g.name.de)).toEqual(['Gruppe A']);
    expect(u.fortschritt).toHaveLength(1);
    expect(u.hifz).toHaveLength(1);
    expect(u.fehlmeldungen).toHaveLength(1);
    await expect(lernen.lernendenUebersicht(l.b, k)).rejects.toThrow();
  });
});

describe('Mehrere Kinder für eine Stunde abmelden (Welle 20, B3)', () => {
  it('prüft jedes Kind einzeln: zwei Meldungen, das fremde Kind bleibt, doppelt gibt es nicht', async () => {
    const [emre, yunus, fremd] = [await kind('Kind D'), await kind('Kind E'), await kind('Kind F')];
    await db
      .insert(schema.gruppenMitglied)
      .values([emre, yunus, fremd].map((lernendeId) => ({ gruppeId: gruppeA, lernendeId, seit: tagPlus(heute, -30) })));
    const mutter = await person('Mutter D');
    await db.insert(schema.elternKind).values([emre, yunus].map((lernendeId) => ({ elternId: mutter, lernendeId })));
    const samstag = tagPlus(heute, 3);
    const [stunde, gestern, abgesagt] = await db
      .insert(schema.unterrichtstermin)
      .values([
        { gruppeId: gruppeA, datum: samstag, beginn: '20:00', ende: '21:00' },
        { gruppeId: gruppeA, datum: tagPlus(heute, -1), beginn: '20:00', ende: '21:00' },
        { gruppeId: gruppeA, datum: samstag, beginn: '21:00', ende: '22:00', ausgefallen: true },
      ])
      .returning({ id: schema.unterrichtstermin.id });
    const eltern = await ladeGruppenKontext(mutter);
    const melde = (id: string, wen: string[], wer = eltern) => lernen.meldeStundeAb(id, wen, 'krank', wer);

    // Vorbei, ausgefallen oder ohne Recht: niemand wird abgemeldet
    expect(await melde(gestern.id, [emre])).toEqual({ gemeldet: [], nicht: [emre] });
    expect(await melde(abgesagt.id, [emre])).toEqual({ gemeldet: [], nicht: [emre] });
    expect(await melde(stunde.id, [emre], await ladeGruppenKontext(p.eltern))).toEqual({ gemeldet: [], nicht: [emre] });
    expect(await melde(randomUUID(), [emre])).toEqual({ gemeldet: [], nicht: [emre] });

    expect(await melde(stunde.id, [emre, yunus, fremd])).toEqual({ gemeldet: [emre, yunus], nicht: [fremd] });
    await melde(stunde.id, [emre]);
    const meldungen = await db.select().from(schema.fehlmeldung).where(eq(schema.fehlmeldung.datum, samstag));
    expect(meldungen.map((m) => [m.lernendeId, m.grund, m.erstelltVon]).sort()).toEqual(
      [emre, yunus].map((id) => [id, 'krank', mutter]).sort(),
    );
    // Die Lehrkraft sieht beide einzeln als entschuldigt
    const liste = (await lernen.anwesenheitsListe(stunde.id, await ladeGruppenKontext(p.hoca)))!;
    expect(liste.zeilen.filter((z) => z.status === 'entschuldigt').map((z) => z.name)).toEqual(['Kind D', 'Kind E']);

    // Ist die Anwesenheit erfasst, meldet niemand mehr ab
    await db.insert(schema.anwesenheit).values({ terminId: stunde.id, lernendeId: yunus, status: 'anwesend' });
    expect(await melde(stunde.id, [yunus])).toEqual({ gemeldet: [], nicht: [yunus] });
  });
});

describe('Abschluss der Stunde (Welle 28)', () => {
  it('zählt, was für den Termin eingetragen ist, und nur die Lehrkraft der Gruppe sieht es', async () => {
    const [{ id: gruppe }] = await db
      .insert(schema.gruppe)
      .values({ name: { de: 'Gruppe S' }, wochentage: [6], kursart: 'elifbe' })
      .returning({ id: schema.gruppe.id });
    await db.insert(schema.gruppenLeitung).values([
      { gruppeId: gruppe, benutzerId: p.hoca, rolle: 'lehrkraft' },
      { gruppeId: gruppe, benutzerId: p.aufsicht, rolle: 'aufsicht' },
    ]);
    const [erstes, zweites, neu] = [await kind('Kind S1'), await kind('Kind S2'), await kind('Kind S3')];
    const [gestern, naechster] = [tagPlus(heute, -1), tagPlus(heute, 6)];
    await db.insert(schema.gruppenMitglied).values([
      ...[erstes, zweites].map((lernendeId) => ({ gruppeId: gruppe, lernendeId, seit: tagPlus(heute, -30) })),
      // Erst heute dazugekommen: gehörte gestern noch nicht dazu
      { gruppeId: gruppe, lernendeId: neu, seit: heute },
    ]);
    const [termin] = await db
      .insert(schema.unterrichtstermin)
      .values({ gruppeId: gruppe, datum: gestern, beginn: '10:00', ende: '12:00' })
      .returning({ id: schema.unterrichtstermin.id });
    const hoca = await ladeGruppenKontext(p.hoca);
    const stand = () => standDerStunde(gruppe, termin.id, hoca, naechster);
    expect(await stand()).toEqual({ erfasst: 0, gesamt: 2, fortschritt: false, aufgabe: false });

    // Ein Kind ohne Eintrag fehlt in der Zahl
    await lernen.erfasseAnwesenheit(termin.id, [{ lernendeId: erstes, status: 'fehlt' }], hoca);
    expect(await stand()).toMatchObject({ erfasst: 1, gesamt: 2 });

    // Vor der Stunde, in einer fremden Kursart oder von jemand anderem eingetragen: zählt nicht
    const [stufe] = await db.select().from(schema.lehrplanStufe).where(eq(schema.lehrplanStufe.reihenfolge, 1));
    const [fremd] = await db
      .insert(schema.lehrplanStufe)
      .values({ kursart: 'tecvid', reihenfolge: 9, titel: { de: 'Stufe 9' } })
      .returning({ id: schema.lehrplanStufe.id });
    await db.insert(schema.lernfortschritt).values([
      { lernendeId: erstes, stufeId: stufe.id, status: 'begonnen', datum: tagPlus(heute, -3), lehrkraftId: p.hoca },
      { lernendeId: erstes, stufeId: fremd.id, status: 'begonnen', datum: heute, lehrkraftId: p.hoca },
      { lernendeId: zweites, stufeId: stufe.id, status: 'begonnen', datum: heute, lehrkraftId: p.hocaB },
    ]);
    expect(await stand()).toMatchObject({ fortschritt: false });
    await lernen.setzeFortschritt(gruppe, erstes, stufe.id, 'sicher', hoca);
    expect(await stand()).toMatchObject({ fortschritt: true });

    // Aufgaben: früher gegeben und schon fällig zählt nicht, schon bis zur nächsten Stunde gegeben zählt
    const frueher = new Date(Date.now() - 5 * 86_400_000);
    await db.insert(schema.aufgabe).values([
      { gruppeId: gruppe, titel: 'Alt', faellig: gestern, erstelltAm: frueher },
      { gruppeId: gruppe, titel: 'Fern', faellig: tagPlus(naechster, 14), erstelltAm: frueher },
      { gruppeId: gruppeA, titel: 'Andere Gruppe' },
    ]);
    expect(await stand()).toMatchObject({ aufgabe: false });
    await db.insert(schema.aufgabe).values({ gruppeId: gruppe, titel: 'Voraus', faellig: naechster, erstelltAm: frueher });
    expect(await stand()).toEqual({ erfasst: 1, gesamt: 2, fortschritt: true, aufgabe: true });

    for (const wer of [p.aufsicht, p.hocaB, p.eltern])
      expect(await standDerStunde(gruppe, termin.id, await ladeGruppenKontext(wer), naechster)).toBeNull();
    // Termin einer anderen Gruppe
    const [anderer] = await db.select().from(schema.unterrichtstermin).where(eq(schema.unterrichtstermin.gruppeId, gruppeA));
    expect(await standDerStunde(gruppe, anderer.id, hoca, naechster)).toBeNull();
  });
});
