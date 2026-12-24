import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { schema } from '@/lib/db';
import { berlinerDatum, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { verschluessele } from '@/lib/krypto';
import { tagPlus } from '@/lib/lernen/termine';
import type { Konto } from '@/lib/rechte/gemeinde';
import { kontoUmgebung } from './hilfen/konto';

/**
 * „Was ansteht“ in „Mein Bereich“ (Welle 19, E8) gegen PGlite: Jede Rolle bekommt nur ihre Stunden und nur die Handlungen, die sie
 * darf; eingetragene Anwesenheit sehen Eltern nur vom eigenen Kind. Testdaten fiktiv (G-04).
 */
vi.mock('next-intl/server', () => ({
  getTranslations: async () => (k: string, werte?: Record<string, unknown>) => [k, ...Object.values(werte ?? {})].join(' '),
}));
vi.mock('@/server/queries/veranstaltungen', () => ({ ladeVeranstaltungen: async () => [] }));

const { client, db } = await kontoUmgebung();
const { auth } = await import('@/lib/auth/server');
const { ladeAnstehendes } = await import('@/components/mein-bereich/anstehend');
afterAll(() => client.close());

const heute = berlinerDatum(new Date());
type Rolle = (typeof schema.gemeindeRolleEnum.enumValues)[number];
async function person(name: string, rolle: Rolle): Promise<string> {
  const r = await auth.api.signUpEmail({
    body: { email: `${randomUUID().slice(0, 8)}@example.test`, password: 'Ein-langes-Testpasswort-2026', name },
  });
  await db.insert(schema.kontoProfil).values({ benutzerId: r.user.id, anzeigename: name, istKind: rolle === 'schueler' });
  await db.insert(schema.gemeindeRolle).values({ benutzerId: r.user.id, rolle });
  return r.user.id;
}
async function lernende(name: string, benutzerId: string | null = null): Promise<string> {
  const v = verschluessele({ name });
  const [z] = await db
    .insert(schema.lernende)
    .values({ benutzerId, datenVerschluesselt: v.daten, schluesselId: v.schluesselId, anzeigename: name, sechzehnAm: tagPlus(heute, 2000) })
    .returning({ id: schema.lernende.id });
  return z.id;
}
const laden = (benutzerId: string, rolle: Rolle) =>
  ladeAnstehendes({ benutzerId, gemeindeRollen: [rolle], istKind: rolle === 'schueler' } as unknown as Konto, 'de', heute, true);

let k: Record<'lehrkraft' | 'fremd' | 'mutter' | 'schueler', string>;
let emre: string;
let stunde: string;

beforeAll(async () => {
  k = {
    lehrkraft: await person('Hoca A', 'lehrkraft'),
    fremd: await person('Hoca B', 'lehrkraft'),
    mutter: await person('Mutter E', 'eltern'),
    schueler: await person('Kind Eigen', 'schueler'),
  };
  const [g, andere] = await db
    .insert(schema.gruppe)
    .values([{ name: { de: 'Gruppe A' }, ort: 'Raum 1' }, { name: { de: 'Gruppe B' } }])
    .returning({ id: schema.gruppe.id });
  await db.insert(schema.gruppenLeitung).values([
    { gruppeId: g.id, benutzerId: k.lehrkraft },
    { gruppeId: andere.id, benutzerId: k.fremd },
  ]);
  emre = await lernende('Kind Eins', k.schueler);
  const zwei = await lernende('Kind Zwei');
  const gast = await lernende('Kind Fremd');
  await db
    .insert(schema.gruppenMitglied)
    .values([emre, zwei, gast].map((lernendeId) => ({ gruppeId: g.id, lernendeId, seit: tagPlus(heute, -30) })));
  await db
    .insert(schema.elternKind)
    .values([emre, zwei].map((lernendeId) => ({ elternId: k.mutter, lernendeId, bestaetigtAm: new Date() })));
  [{ id: stunde }] = await db
    .insert(schema.unterrichtstermin)
    .values([
      { gruppeId: g.id, datum: heute, beginn: '16:00', ende: '17:30' },
      { gruppeId: g.id, datum: tagPlus(heute, 2), beginn: '10:00' },
      { gruppeId: g.id, datum: tagPlus(heute, 4), beginn: '10:00', ende: '12:00' },
    ])
    .returning({ id: schema.unterrichtstermin.id });
  // „Kind Zwei“ ist für heute schon abgemeldet; für „Kind Fremd“ ist etwas eingetragen, das niemanden sonst angeht
  await db.insert(schema.fehlmeldung).values({ lernendeId: zwei, datum: heute });
  await db.insert(schema.anwesenheit).values({ terminId: stunde, lernendeId: gast, status: 'fehlt' });
});

describe('Was ansteht: Zeiten und Rechte vom Server', () => {
  it('Eltern: die Stunde von heute und die nächste, abmelden nur für das eigene, noch nicht abgemeldete Kind', async () => {
    const { zeilen, jetzt } = await laden(k.mutter, 'eltern');
    expect(Math.abs(Date.now() - jetzt)).toBeLessThan(60_000);
    expect(zeilen.map((z) => [z.datum, z.kinder?.map((x) => x.name)])).toEqual([
      [heute, ['Kind Eins']],
      [tagPlus(heute, 2), ['Kind Eins', 'Kind Zwei']],
    ]);
    expect(zeilen[0]).toMatchObject({
      ort: 'Raum 1',
      beginn: '16:00',
      ende: '17:30',
      zeitraum: { von: zeitpunkt(heute, '16:00').getTime(), bis: zeitpunkt(heute, '17:30').getTime() },
    });
    // ohne Ende bleibt es offen: nie „läuft“
    expect(zeilen[1]?.zeitraum?.bis).toBeNull();
    expect(zeilen[0]?.handlungen).toHaveLength(1);
    expect(zeilen[0]?.handlungen?.[0]).toMatchObject({ art: 'abmelden', kind: 'Kind Eins' });
    expect(zeilen[0]?.handlungen?.[0]?.href).toMatch(new RegExp(`/${emre}#kind-fehlt-heute$`));
    expect(zeilen[0]?.kinder?.[0]?.eingetragen).toBeUndefined();
    expect(JSON.stringify(zeilen)).not.toContain('Kind Fremd');
    // Wer abgemeldet ist, steht als Umriss da; in der nächsten Stunde ist jedes eigene Kind ein Schalter
    expect(zeilen[0]?.abgemeldet?.map((x) => x.name)).toEqual(['Kind Zwei']);
    expect(zeilen[0]?.termin).toBe(stunde);
    expect(zeilen[1]?.handlungen?.map((h) => [h.art, h.kind])).toEqual([
      ['abmelden', 'Kind Eins'],
      ['abmelden', 'Kind Zwei'],
    ]);
  });

  it('Lehrkraft: Anwesenheit nur in der eigenen Gruppe; Kinder bekommen keine Handlung', async () => {
    const eigene = (await laden(k.lehrkraft, 'lehrkraft')).zeilen;
    expect(eigene).toHaveLength(3);
    expect(eigene[0]?.handlungen?.[0]?.href).toMatch(new RegExp(`/${stunde}$`));
    expect(eigene[0]?.eingetragen).toBe('eingetragen 1');
    expect((await laden(k.fremd, 'lehrkraft')).zeilen).toEqual([]);
    const kind = (await laden(k.schueler, 'schueler')).zeilen;
    expect(kind.map((z) => [z.datum, z.titel, z.handlungen])).toEqual([
      [heute, 'stunde', undefined],
      [tagPlus(heute, 2), 'stunde', undefined],
    ]);
  });

  it('ist die Anwesenheit eingetragen, sehen Eltern sie bei ihrem Kind und melden nicht mehr ab', async () => {
    await db.insert(schema.anwesenheit).values({ terminId: stunde, lernendeId: emre, status: 'anwesend' });
    const [z] = (await laden(k.mutter, 'eltern')).zeilen;
    expect(z?.kinder?.[0]?.eingetragen).toBe('status.anwesend');
    expect(z?.handlungen).toEqual([]);
    await db.delete(schema.anwesenheit).where(eq(schema.anwesenheit.lernendeId, emre));
  });

  it('Eigene Zusagen an der Dienstwand: ohne ausgefallene, ohne fremde, nicht für Kinder, nicht bei ausgeschaltetem Bereich', async () => {
    const wer = await person('Helferin A', 'gemeinde');
    const dienst = async (titel: string, weitere: Partial<typeof schema.dienst.$inferInsert> = {}, eigen = true) => {
      const [d] = await db
        .insert(schema.dienst)
        .values({
          titel: { de: titel },
          symbol: 'tee',
          status: 'veroeffentlicht',
          beginn: zeitpunkt(tagPlus(heute, 3), '12:30'),
          ende: zeitpunkt(tagPlus(heute, 3), '14:30'),
          plaetze: 4,
          ...weitere,
        })
        .returning({ id: schema.dienst.id });
      if (eigen) await db.insert(schema.dienstEintrag).values([wer, k.schueler].map((benutzerId) => ({ dienstId: d.id, benutzerId })));
      return d.id;
    };
    const id = await dienst('[Test] Teedienst');
    await dienst('[Test] Fällt aus', { abgesagtAm: new Date() });
    await dienst('[Test] Ohne Zusage', {}, false);

    const { zeilen } = await laden(wer, 'gemeinde');
    expect(zeilen).toHaveLength(1);
    expect(zeilen[0]).toMatchObject({
      schluessel: `dienst-${id}`,
      titel: '[Test] Teedienst',
      datum: tagPlus(heute, 3),
      beginn: '12:30',
      ende: '14:30',
      href: `/mein-bereich/ehrenamt#dienst-${id}`,
    });
    expect(JSON.stringify((await laden(k.schueler, 'schueler')).zeilen)).not.toContain('dienst-');

    // Was man zur gemeinsamen Tafel mitbringt, steht eine Woche vorher auch dann da, wenn vorher schon drei Dienste kommen
    await dienst('[Test] Tee zwei');
    await dienst('[Test] Tee drei');
    const [v] = await db
      .insert(schema.veranstaltung)
      .values({
        slug: 'test-essen',
        titel: { de: '[Test] Essen' },
        kategorie: 'gemeinde',
        status: 'veroeffentlicht',
        beginn: zeitpunkt(tagPlus(heute, 6), '18:00'),
      })
      .returning({ id: schema.veranstaltung.id });
    const suppe = await dienst('Suppe', {
      symbol: 'suppe',
      veranstaltungId: v.id,
      beginn: zeitpunkt(tagPlus(heute, 6), '18:00'),
      ende: zeitpunkt(tagPlus(heute, 6), '21:00'),
    });
    const mitSuppe = (await laden(wer, 'gemeinde')).zeilen;
    expect(mitSuppe).toHaveLength(4);
    expect(mitSuppe[3]).toMatchObject({
      schluessel: `mitbringen-${suppe}`,
      beginn: '18:00',
      href: `/mein-bereich/ehrenamt#tafel-${v.id}-${tagPlus(heute, 6)}`,
    });
    // Der Termin hat kein Ende; das der Zeile ist technisch
    expect(mitSuppe[3]!.ende).toBeUndefined();
    process.env.FUNKTION_EHRENAMT = 'aus';
    expect((await laden(wer, 'gemeinde')).zeilen).toEqual([]);
    delete process.env.FUNKTION_EHRENAMT;
  });
});
