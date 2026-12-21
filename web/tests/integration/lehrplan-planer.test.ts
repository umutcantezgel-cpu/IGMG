import { randomUUID } from 'node:crypto';
import { asc, eq, inArray } from 'drizzle-orm';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { schema } from '@/lib/db';
import type { GruppenKontext } from '@/lib/rechte/gruppen';
import type { RollenZuweisung } from '@/lib/rechte/matrix';
import { angemeldetAls, aufrufe, formular, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Lehrplan-Planer (ADR 0054): `planSpeichern` ersetzt den Plan der übergebenen Termine einer Gruppe – nur mit dem Recht
 * `lehrplan.bearbeiten`, zweitem Faktor und Schalter `lernplattform`; Termine müssen zur Gruppe, Stufen zu ihrer
 * Kursart gehören; Grenzen; Audit nur mit Zahlen; inzwischen anderswo Gespeichertes wird nicht überschrieben
 * („veraltet“). Dazu die Abfragen des Planers und die Anzeige in „Mein Bereich“.
 * Testdaten fiktiv (G-04).
 */
const { client, db } = await verwaltungsUmgebung();
const { planSpeichern } = await import('@/server/actions/lehrplan-planer');
const { ladePlan, ladePlanerGruppen, ladePlanStand } = await import('@/server/queries/verwaltung/lehrplan');
const { gruppeFuerLeitung } = await import('@/server/queries/mein-bereich/unterricht');
afterAll(() => client.close());
afterEach(() => {
  delete process.env.FUNKTION_LERNPLATTFORM;
});

const BILDUNG: RollenZuweisung[] = [{ rolle: 'bildung' }];
const HEUTE = '2027-01-09';

let reihenfolge = 100;
/** Stufe einer Kursart mit Platzhaltertitel (eindeutige Reihenfolge je Datei). */
async function stufe(kursart: 'elifbe' | 'kuran' | 'hifz', titel: string, titelTr?: string): Promise<string> {
  const [s] = await db
    .insert(schema.lehrplanStufe)
    .values({ kursart, reihenfolge: reihenfolge++, titel: titelTr ? { de: titel, tr: titelTr } : { de: titel } })
    .returning({ id: schema.lehrplanStufe.id });
  return s.id;
}

/** Gruppe mit Terminen (Datum → ausgefallen?). */
async function gruppe(
  kursart: 'elifbe' | 'kuran' | 'hifz' | null,
  tage: [string, boolean?][],
  extra: Partial<typeof schema.gruppe.$inferInsert> = {},
): Promise<{ id: string; termine: string[] }> {
  const [g] = await db
    .insert(schema.gruppe)
    .values({ name: { de: `[Testgruppe ${randomUUID().slice(0, 4)}]` }, kursart, schuljahr: '[2026/27]', ...extra })
    .returning({ id: schema.gruppe.id });
  const termine = tage.length
    ? await db
        .insert(schema.unterrichtstermin)
        .values(tage.map(([datum, ausgefallen]) => ({ gruppeId: g.id, datum, beginn: '10:00', ende: '12:00', ausgefallen: !!ausgefallen })))
        .returning({ id: schema.unterrichtstermin.id, datum: schema.unterrichtstermin.datum })
    : [];
  return { id: g.id, termine: termine.sort((a, b) => a.datum.localeCompare(b.datum)).map((t) => t.id) };
}

type Eintrag = { id: string; stufen?: string[]; thema?: string };
/** Speichern wie der Planer; ohne `stand` mit dem aktuellen Stand der Datenbank (niemand hat dazwischen gespeichert). */
const absenden = async (gruppeId: string, termine: Eintrag[], stand?: string) =>
  planSpeichern(
    {},
    formular({
      plan: JSON.stringify({ gruppeId, termine: termine.map((t) => ({ stufen: [], thema: '', ...t })) }),
      stand: stand ?? (await ladePlanStand(termine.map((t) => t.id))),
    }),
  );

async function plan(terminIds: string[]) {
  return db
    .select({
      terminId: schema.unterrichtsplan.terminId,
      stufeId: schema.unterrichtsplan.stufeId,
      position: schema.unterrichtsplan.position,
    })
    .from(schema.unterrichtsplan)
    .where(inArray(schema.unterrichtsplan.terminId, terminIds))
    .orderBy(asc(schema.unterrichtsplan.terminId), asc(schema.unterrichtsplan.position));
}

/** Plan-Einträge im Audit für eine Gruppe. */
const planAudits = async (gruppeId: string) =>
  (await db.select().from(schema.auditEintrag).where(eq(schema.auditEintrag.zielId, gruppeId))).filter(
    (a) => a.aktion === 'lehrplan.geaendert' && a.zielTyp === 'gruppe',
  );

/** Wie die Datenbank sortiert: nach Termin (uuid = Zeichenfolge in Kleinbuchstaben), dann Position. */
const nachTermin = <T extends { terminId: string; position: number }>(liste: T[]) =>
  [...liste].sort((a, b) => (a.terminId < b.terminId ? -1 : a.terminId > b.terminId ? 1 : a.position - b.position));

let s1: string, s2: string, s3: string, fremd: string;
let g: { id: string; termine: string[] };

beforeEach(async () => {
  s1 = await stufe('elifbe', '[Stufe Buchstaben A]', '[Aşama A]');
  s2 = await stufe('elifbe', '[Stufe Buchstaben B]');
  s3 = await stufe('elifbe', '[Stufe Buchstaben C]');
  fremd = await stufe('kuran', '[Stufe Koran]');
  g = await gruppe('elifbe', [['2027-01-09'], ['2027-01-10'], ['2027-01-16'], ['2027-01-17', true], ['2027-01-23']]);
});

describe('planSpeichern', () => {
  it('speichert Stufen mit Reihenfolge und Themen, ersetzt den alten Plan und protokolliert nur Zahlen', async () => {
    const ich = await angemeldetAls(BILDUNG);
    const [t1, t2, t3, t4, t5] = g.termine;
    const r = await absenden(g.id, [
      { id: t1, stufen: [s2, s1], thema: '  Begrüßung\n und Wiederholung ' },
      { id: t2, stufen: [s3] },
      { id: t3 },
      { id: t4 },
      { id: t5 },
    ]);
    expect(r.fehler).toBeUndefined();
    expect(r.anzahl).toBe(3);
    expect(typeof r.gespeichert).toBe('number');
    expect(aufrufe.refresh).toBe(1);
    expect(await plan(g.termine)).toEqual(
      nachTermin([
        { terminId: t1, stufeId: s2, position: 0 },
        { terminId: t1, stufeId: s1, position: 1 },
        { terminId: t2, stufeId: s3, position: 0 },
      ]),
    );
    const [termin1] = await db.select().from(schema.unterrichtstermin).where(eq(schema.unterrichtstermin.id, t1));
    expect(termin1.thema).toBe('Begrüßung und Wiederholung');

    // Zweites Speichern ersetzt: s2 nach t3 verschoben, t1 ohne Thema, t2 leer
    const r2 = await absenden(g.id, [{ id: t1, stufen: [s1] }, { id: t2 }, { id: t3, stufen: [s2] }, { id: t4 }, { id: t5 }]);
    expect(r2).toMatchObject({ anzahl: 2 });
    expect(await plan(g.termine)).toEqual(
      nachTermin([
        { terminId: t1, stufeId: s1, position: 0 },
        { terminId: t3, stufeId: s2, position: 0 },
      ]),
    );
    const [termin1b] = await db.select().from(schema.unterrichtstermin).where(eq(schema.unterrichtstermin.id, t1));
    expect(termin1b.thema).toBeNull();

    const audits = await planAudits(g.id);
    expect(audits).toHaveLength(2);
    for (const a of audits) {
      expect(a.benutzerId).toBe(ich);
      expect(a.zielId).toBe(g.id);
      expect(Object.keys(a.details as object).sort()).toEqual(['aenderung', 'anzahl']);
      expect((a.details as { aenderung: string }).aenderung).toBe('geplant');
      // Keine Titel, Themen oder Kennungen von Stufen und Terminen im Protokoll
      const text = JSON.stringify(a.details);
      expect(text).not.toContain('Begrüßung');
      expect(text).not.toContain(s1);
      expect(text).not.toContain(t1);
    }
  });

  it('lässt Termine außerhalb der Eingabe unberührt und leert mit leeren Einträgen', async () => {
    await angemeldetAls(BILDUNG);
    const [t1, t2, t3] = g.termine;
    await absenden(g.id, [
      { id: t1, stufen: [s1] },
      { id: t2, stufen: [s2] },
    ]);
    // Nur t2 und t3 übergeben: t1 bleibt, t2 wird geleert
    expect(await absenden(g.id, [{ id: t2 }, { id: t3, stufen: [s3], thema: 'Wiederholung' }])).toMatchObject({ anzahl: 1 });
    expect((await plan(g.termine)).map((p) => [p.terminId, p.stufeId]).sort()).toEqual(
      [
        [t1, s1],
        [t3, s3],
      ].sort(),
    );
  });

  it('lehnt fremde Termine, Stufen anderer Kursarten und Stufen auf ausgefallenen Terminen ab (nichts geändert)', async () => {
    await angemeldetAls(BILDUNG);
    const andere = await gruppe('elifbe', [['2027-01-11']]);
    const [t1, , , t4] = g.termine;
    expect(await absenden(g.id, [{ id: andere.termine[0], stufen: [s1] }])).toEqual({ fehler: 'fremderTermin' });
    expect(await absenden(g.id, [{ id: t1 }, { id: randomUUID() }])).toEqual({ fehler: 'fremderTermin' });
    expect(await absenden(g.id, [{ id: t1, stufen: [fremd] }])).toEqual({ fehler: 'fremdeStufe' });
    expect(await absenden(g.id, [{ id: t1, stufen: [randomUUID()] }])).toEqual({ fehler: 'fremdeStufe' });
    expect(await absenden(g.id, [{ id: t4, stufen: [s1] }])).toEqual({ fehler: 'ausgefallen' });
    // Ausgefallener Termin mit Thema ist erlaubt
    expect(await absenden(g.id, [{ id: t4, thema: 'Fällt wegen Ferien aus' }])).toMatchObject({ anzahl: 0 });

    const ohneKursart = await gruppe(null, [['2027-01-12']]);
    expect(await absenden(ohneKursart.id, [{ id: ohneKursart.termine[0], stufen: [s1] }])).toEqual({ fehler: 'fremdeStufe' });
    // Ohne Kursart nur freie Themen
    expect(await absenden(ohneKursart.id, [{ id: ohneKursart.termine[0], thema: 'Freies Thema' }])).toMatchObject({ anzahl: 0 });

    expect(await absenden(randomUUID(), [])).toEqual({ fehler: 'nichtGefunden' });
    const archiv = await gruppe('elifbe', [['2027-01-13']], { status: 'archiviert' });
    expect(await absenden(archiv.id, [{ id: archiv.termine[0], stufen: [s1] }])).toEqual({ fehler: 'archiviert' });

    expect(await plan([...g.termine, ...andere.termine, ...ohneKursart.termine, ...archiv.termine])).toEqual([]);
  });

  it('prüft Grenzen und Form der Eingabe', async () => {
    await angemeldetAls(BILDUNG);
    const [t1, t2] = g.termine;
    const viele = Array.from({ length: 401 }, () => ({ id: randomUUID() }));
    expect(await absenden(g.id, viele)).toEqual({ fehler: 'zuVieleTermine' });
    expect(await absenden(g.id, [{ id: t1, stufen: Array.from({ length: 21 }, () => randomUUID()) }])).toEqual({ fehler: 'zuVieleStufen' });
    expect(await absenden(g.id, [{ id: t1, thema: 'x'.repeat(201) }])).toEqual({ fehler: 'themaZuLang' });
    expect(await absenden(g.id, [{ id: t1, stufen: [s1, s1] }])).toEqual({ fehler: 'doppelt' });
    expect(await absenden(g.id, [{ id: t1 }, { id: t1 }])).toEqual({ fehler: 'doppelt' });
    expect(await planSpeichern({}, formular({ plan: '{kein json' }))).toEqual({ fehler: 'pruefen' });
    expect(await planSpeichern({}, formular({}))).toEqual({ fehler: 'pruefen' });
    expect(await planSpeichern({}, formular({ plan: JSON.stringify({ gruppeId: 'x', termine: [] }) }))).toEqual({ fehler: 'pruefen' });
    // Ohne oder mit unlesbarem Stand: nichts
    expect(
      await planSpeichern({}, formular({ plan: JSON.stringify({ gruppeId: g.id, termine: [{ id: t1, stufen: [s1], thema: '' }] }) })),
    ).toEqual({ fehler: 'pruefen' });
    expect(await absenden(g.id, [{ id: t1, stufen: [s1] }], 'kein-stand')).toEqual({ fehler: 'pruefen' });
    // Genau an der Grenze geht es
    expect(await absenden(g.id, [{ id: t2, thema: 'y'.repeat(200) }])).toMatchObject({ anzahl: 0 });
    expect(await plan(g.termine)).toEqual([]);
    expect(await planAudits(g.id)).toHaveLength(1);
  });

  it('verweigert ohne Recht, ohne zweiten Faktor, abgemeldet und bei ausgeschaltetem Schalter', async () => {
    const [t1] = g.termine;
    const versuch = () => absenden(g.id, [{ id: t1, stufen: [s1], thema: 'Versuch' }]);

    for (const rollen of [[{ rolle: 'redaktion' }], [{ rolle: 'leitung' }], []] as RollenZuweisung[][]) {
      await angemeldetAls(rollen);
      expect(await versuch(), JSON.stringify(rollen)).toEqual({ fehler: 'keinRecht' });
    }
    await angemeldetAls(BILDUNG, false);
    expect(await versuch()).toEqual({ fehler: 'keinRecht' });
    await angemeldetAls(null);
    expect(await versuch()).toEqual({ fehler: 'keinRecht' });

    await angemeldetAls(BILDUNG);
    process.env.FUNKTION_LERNPLATTFORM = 'aus';
    expect(await versuch()).toEqual({ fehler: 'keinRecht' });

    expect(await plan(g.termine)).toEqual([]);
    const [termin1] = await db.select().from(schema.unterrichtstermin).where(eq(schema.unterrichtstermin.id, t1));
    expect(termin1.thema).toBeNull();
    expect(await planAudits(g.id)).toEqual([]);
    expect(aufrufe.refresh).toBe(0);
  });

  it('überschreibt nicht, was inzwischen anderswo gespeichert wurde (veraltet), und gibt den neuen Stand zurück', async () => {
    await angemeldetAls(BILDUNG);
    const [t1, t2, t3, t4, t5] = g.termine;
    // Zwei Personen öffnen den Planer mit demselben Stand
    const stand = (await ladePlan(g.id, HEUTE))!.stand;
    expect(stand).toMatch(/^[0-9a-f]{64}$/);

    const r1 = await absenden(g.id, [{ id: t1, stufen: [s1] }, { id: t2 }, { id: t3 }, { id: t4 }, { id: t5 }], stand);
    expect(r1).toMatchObject({ anzahl: 1 });
    // Neuer Stand = der der Datenbank und der der neu geladenen Seite
    expect(r1.stand).not.toBe(stand);
    expect(r1.stand).toBe(await ladePlanStand(g.termine));
    expect(r1.stand).toBe((await ladePlan(g.id, HEUTE))!.stand);

    // Die zweite Person speichert auf dem alten Stand: abgelehnt, nichts geändert, kein Audit, kein Neurendern
    const r2 = await absenden(
      g.id,
      [{ id: t1 }, { id: t2, stufen: [s2], thema: 'Andere Idee' }, { id: t3 }, { id: t4 }, { id: t5 }],
      stand,
    );
    expect(r2).toEqual({ fehler: 'veraltet' });
    expect(await plan(g.termine)).toEqual([{ terminId: t1, stufeId: s1, position: 0 }]);
    const [termin2] = await db.select().from(schema.unterrichtstermin).where(eq(schema.unterrichtstermin.id, t2));
    expect(termin2.thema).toBeNull();
    expect(await planAudits(g.id)).toHaveLength(1);
    expect(aufrufe.refresh).toBe(1);

    // Die erste Person arbeitet auf dem zurückgegebenen Stand weiter – das geht, auch mehrmals hintereinander
    const r3 = await absenden(
      g.id,
      [{ id: t1, stufen: [s1, s2], thema: 'Wiederholung' }, { id: t2 }, { id: t3 }, { id: t4 }, { id: t5 }],
      r1.stand,
    );
    expect(r3).toMatchObject({ anzahl: 2 });
    expect(r3.stand).toBe(await ladePlanStand(g.termine));
    // Unverändert speichern lässt den Stand gleich
    const r4 = await absenden(
      g.id,
      [{ id: t1, stufen: [s1, s2], thema: 'Wiederholung' }, { id: t2 }, { id: t3 }, { id: t4 }, { id: t5 }],
      r3.stand,
    );
    expect(r4).toMatchObject({ anzahl: 2, stand: r3.stand });

    // Auch Reihenfolge und Thema zählen zum Stand
    await db.update(schema.unterrichtstermin).set({ thema: 'Von anderswo' }).where(eq(schema.unterrichtstermin.id, t5));
    expect(await absenden(g.id, [{ id: t1, stufen: [s1] }, { id: t2 }, { id: t3 }, { id: t4 }, { id: t5 }], r4.stand)).toEqual({
      fehler: 'veraltet',
    });
    const r5 = await absenden(g.id, [
      { id: t1, stufen: [s1, s2], thema: 'Wiederholung' },
      { id: t5, thema: 'Von anderswo' },
    ]);
    expect(r5).toMatchObject({ anzahl: 2 });
    const davor = await ladePlanStand(g.termine);
    await absenden(g.id, [{ id: t1, stufen: [s2, s1], thema: 'Wiederholung' }]);
    expect(await ladePlanStand(g.termine)).not.toBe(davor);
  });

  it('ein nach dem Laden abgesagter Termin macht den Stand veraltet (Hinweis neu laden) statt zur Sackgasse „ausgefallen“', async () => {
    await angemeldetAls(BILDUNG);
    const [t1, t2, t3, , t5] = g.termine;
    const alle = (e: Partial<Record<string, Eintrag>>) => g.termine.map((id) => e[id] ?? { id });
    // Der Planer lädt: t2 ist noch belegbar
    const geladen = (await ladePlan(g.id, HEUTE))!;
    expect(geladen.termine[1]).toMatchObject({ id: t2, ausgefallen: false });

    // Anderswo (Lehrkraft in „Mein Bereich“) fällt t2 inzwischen aus
    await db.update(schema.unterrichtstermin).set({ ausgefallen: true }).where(eq(schema.unterrichtstermin.id, t2));
    expect(await ladePlanStand(g.termine)).not.toBe(geladen.stand);

    // Speichern mit einer Stufe auf t2 auf dem alten Stand: „veraltet“, nichts geändert, kein Audit, kein Neurendern
    const r = await absenden(g.id, alle({ [t1]: { id: t1, stufen: [s1] }, [t2]: { id: t2, stufen: [s2], thema: 'Neu' } }), geladen.stand);
    expect(r).toEqual({ fehler: 'veraltet' });
    expect(await plan(g.termine)).toEqual([]);
    const [termin2] = await db.select().from(schema.unterrichtstermin).where(eq(schema.unterrichtstermin.id, t2));
    expect(termin2.thema).toBeNull();
    expect(await planAudits(g.id)).toEqual([]);
    expect(aufrufe.refresh).toBe(0);
    // Auch ohne Stufe auf t2 (nur der Ausfall ist neu): veraltet – der Planer zeigt t2 sonst weiter als belegbar
    expect(await absenden(g.id, alle({ [t1]: { id: t1, stufen: [s1] } }), geladen.stand)).toEqual({ fehler: 'veraltet' });

    // Nach dem Neuladen zeigt der Planer t2 als ausgefallen; mit Stufe darauf bleibt es „ausgefallen“, ohne geht es
    const neu = (await ladePlan(g.id, HEUTE))!;
    expect(neu.termine[1]).toMatchObject({ id: t2, ausgefallen: true });
    expect(await absenden(g.id, alle({ [t2]: { id: t2, stufen: [s2] } }), neu.stand)).toEqual({ fehler: 'ausgefallen' });
    const ok = await absenden(g.id, alle({ [t1]: { id: t1, stufen: [s1] }, [t3]: { id: t3, stufen: [s2] } }), neu.stand);
    expect(ok).toMatchObject({ anzahl: 2 });
    // Der zurückgegebene Stand enthält den Ausfall: Weiterarbeiten darauf geht
    expect(ok.stand).toBe(await ladePlanStand(g.termine));
    expect(await absenden(g.id, alle({ [t1]: { id: t1, stufen: [s1] }, [t5]: { id: t5, stufen: [s2] } }), ok.stand)).toMatchObject({
      anzahl: 2,
    });

    // Wird der Ausfall zurückgenommen, ändert sich der Stand ebenfalls
    const vorher = await ladePlanStand(g.termine);
    await db.update(schema.unterrichtstermin).set({ ausgefallen: false }).where(eq(schema.unterrichtstermin.id, t2));
    expect(await ladePlanStand(g.termine)).not.toBe(vorher);
  });

  it('Administration darf planen', async () => {
    await angemeldetAls([{ rolle: 'administration' }]);
    expect(await absenden(g.id, [{ id: g.termine[0], stufen: [s1] }])).toMatchObject({ anzahl: 1 });
  });
});

describe('Abfragen des Planers', () => {
  it('ladePlan: Stufen der Kursart in Reihenfolge, Termine mit Ausfall und Plan; fremde Einträge gezählt', async () => {
    await angemeldetAls(BILDUNG);
    const [t1, t2] = g.termine;
    await absenden(g.id, [
      { id: t1, stufen: [s3, s1], thema: 'Wiederholung' },
      { id: t2, stufen: [s2] },
    ]);
    // Eintrag einer anderen Kursart (z. B. nach Wechsel der Kursart der Gruppe) direkt in der Datenbank
    await db.insert(schema.unterrichtsplan).values({ terminId: t2, stufeId: fremd, position: 5 });

    const daten = await ladePlan(g.id, HEUTE);
    expect(daten).not.toBeNull();
    expect(daten!.gruppe).toMatchObject({ id: g.id, kursart: 'elifbe', status: 'aktiv', schuljahr: '[2026/27]' });
    // Alle Elifbe-Stufen in Lehrplan-Reihenfolge (die dieses Tests zuletzt angelegt), keine Koran-Stufe
    const reihe = daten!.stufen.map((s) => s.reihenfolge);
    expect(reihe).toEqual([...reihe].sort((x, y) => x - y));
    expect(daten!.stufen.map((s) => s.id).slice(-3)).toEqual([s1, s2, s3]);
    expect(daten!.stufen.some((s) => s.id === fremd)).toBe(false);
    expect(daten!.termine.map((t) => t.id)).toEqual(g.termine);
    expect(daten!.termine[0]).toMatchObject({
      datum: '2027-01-09',
      beginn: '10:00',
      ende: '12:00',
      thema: 'Wiederholung',
      stufen: [s3, s1],
    });
    expect(daten!.termine[1].stufen).toEqual([s2]);
    expect(daten!.termine[3]).toMatchObject({ ausgefallen: true, stufen: [] });
    expect(daten!.fremd).toBe(1);
    expect(daten!.gekuerzt).toBe(false);
    // Stand über alle Einträge der gezeigten Termine, auch den fremden
    expect(daten!.stand).toBe(await ladePlanStand(g.termine));

    expect(await ladePlan('keine-uuid', HEUTE)).toBeNull();
    expect(await ladePlan(randomUUID(), HEUTE)).toBeNull();
    const ohne = await gruppe(null, []);
    expect(await ladePlan(ohne.id, HEUTE)).toMatchObject({ stufen: [], termine: [], fremd: 0 });
  });

  it('ladePlan: Termine erst ab Beginn der Gruppe', async () => {
    const spaet = await gruppe('elifbe', [['2027-01-02'], ['2027-01-16']], { beginn: '2027-01-10' });
    const daten = await ladePlan(spaet.id, HEUTE);
    expect(daten!.termine.map((t) => t.datum)).toEqual(['2027-01-16']);
  });

  it('ladePlanerGruppen: nur aktive Gruppen mit künftigen Terminen und Stand', async () => {
    await angemeldetAls(BILDUNG);
    const archiv = await gruppe('elifbe', [], { status: 'archiviert' });
    await absenden(g.id, [
      { id: g.termine[0], stufen: [s1, s2] },
      { id: g.termine[1], stufen: [s1] },
    ]);
    const liste = await ladePlanerGruppen(HEUTE);
    expect(liste.some((x) => x.id === archiv.id)).toBe(false);
    const eintrag = liste.find((x) => x.id === g.id)!;
    // 5 Termine ab heute, einer fällt aus
    expect(eintrag).toMatchObject({ kursart: 'elifbe', termineKuenftig: 4, eingeplant: 2 });
    // Stufen der Kursart insgesamt (alle Elifbe-Stufen dieser Datei)
    const elifbe = await db.select().from(schema.lehrplanStufe).where(eq(schema.lehrplanStufe.kursart, 'elifbe'));
    expect(eintrag.stufen).toBe(elifbe.length);
    // Sortiert nach Name
    const namen = liste.map((x) => x.name.de);
    expect(namen).toEqual([...namen].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
  });
});

describe('Mein Bereich: nächste Termine zeigen den Plan', () => {
  it('liefert eingeplante Stufen (Planreihenfolge, nur Kursart der Gruppe) und Thema je Termin', async () => {
    await angemeldetAls(BILDUNG);
    const [t1, t2] = g.termine;
    await absenden(g.id, [
      { id: t1, stufen: [s2, s1], thema: 'Wiederholung' },
      { id: t2, stufen: [s3] },
    ]);
    await db.insert(schema.unterrichtsplan).values({ terminId: t2, stufeId: fremd, position: 9 });
    const lehrkraft = randomUUID();
    await db.insert(schema.user).values({
      id: lehrkraft,
      name: 'Lehrkraft Beispiel',
      email: `${lehrkraft.slice(0, 8)}@example.test`,
      emailVerified: true,
      twoFactorEnabled: true,
    });
    const kontext: GruppenKontext = {
      benutzerId: lehrkraft,
      leitung: new Map([[g.id, 'lehrkraft']]),
      eigeneLernendeId: null,
      eigeneGruppen: new Set(),
      kinder: new Map(),
    };
    const sicht = await gruppeFuerLeitung(g.id, kontext, HEUTE);
    expect(sicht).not.toBeNull();
    const [k1, k2] = sicht!.kommende;
    expect(k1).toMatchObject({ id: t1, thema: 'Wiederholung' });
    expect(k1.stufen).toEqual([
      { id: s2, titel: { de: '[Stufe Buchstaben B]' } },
      { id: s1, titel: { de: '[Stufe Buchstaben A]', tr: '[Aşama A]' } },
    ]);
    expect(k2.stufen.map((s) => s.id)).toEqual([s3]);
    expect(sicht!.kommende[2].stufen).toEqual([]);
    // Fremde Gruppe: nichts
    expect(await gruppeFuerLeitung(g.id, { ...kontext, leitung: new Map() }, HEUTE)).toBeNull();
  });
});
