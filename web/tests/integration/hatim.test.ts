import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { schema } from '@/lib/db';
import { angemeldetAls, verwaltungsUmgebung } from './hilfen/verwaltung';

/** Gemeinsame Hatim (B-19): eindeutige Übernahme je Cüz, Grenze je Person, Abschluss nach 30 gelesenen Cüz. */
const { client, db } = await verwaltungsUmgebung();
const hatim = await import('@/lib/hatim/dienst');
const { ladeMeineHatims } = await import('@/server/queries/mein-bereich/hatim');
const { schalteCuz } = await import('@/server/actions/hatim-cuz');
const { exportiereKontodaten } = await import('@/server/queries/konto');
afterAll(() => client.close());
afterEach(() => {
  for (const f of ['KONTEN', 'HATIM']) delete process.env[`FUNKTION_${f}`];
});

const personen: string[] = [];
let id: string;

beforeAll(async () => {
  for (let i = 0; i < 12; i++) {
    const p = randomUUID();
    await db.insert(schema.user).values({ id: p, name: `Person ${i}`, email: `${p.slice(0, 8)}@example.test`, emailVerified: true });
    personen.push(p);
  }
  id = await hatim.legeHatimAn({ titel: { de: 'Hatim zum Ramadan' }, beginn: '2026-10-13' }, personen[0]);
});

describe('Hatim', () => {
  it('Entwurf ist nicht öffentlich und nimmt keine Übernahmen an', async () => {
    expect(await hatim.ladeHatim(id)).toBeNull();
    expect(await hatim.uebernehmeCuz(id, 1, personen[1])).toBe('geschlossen');
    await db.update(schema.hatim).set({ oeffentlich: 'veroeffentlicht' }).where(eq(schema.hatim.id, id));
    expect((await hatim.ladeHatim(id))?.teile).toHaveLength(30);
  });

  it('gleichzeitige Übernahme desselben Cüz: genau einer gewinnt', async () => {
    const ergebnisse = await Promise.all(personen.slice(1, 6).map((p) => hatim.uebernehmeCuz(id, 5, p)));
    expect(ergebnisse.filter((e) => e === 'ok')).toHaveLength(1);
    expect(ergebnisse.filter((e) => e === 'vergeben')).toHaveLength(4);
  });

  it('höchstens drei offene Cüz je Person', async () => {
    const p = personen[7];
    expect(await hatim.uebernehmeCuz(id, 10, p)).toBe('ok');
    expect(await hatim.uebernehmeCuz(id, 11, p)).toBe('ok');
    expect(await hatim.uebernehmeCuz(id, 12, p)).toBe('ok');
    expect(await hatim.uebernehmeCuz(id, 13, p)).toBe('grenze');
    expect(await hatim.gebeZurueck(id, 12, p)).toBe(true);
    expect(await hatim.gebeZurueck(id, 12, personen[8])).toBe(false);
    // Auch gleichzeitig (zwei Fenster): Zwei hat die Person schon, nur einer kommt dazu
    const zugleich = await Promise.all([14, 15, 16, 17].map((cuz) => hatim.uebernehmeCuz(id, cuz, p)));
    expect(zugleich.toSorted()).toEqual(['grenze', 'grenze', 'grenze', 'ok']);
    expect(await hatim.gebeZurueck(id, [14, 15, 16, 17][zugleich.indexOf('ok')], p)).toBe(true);
  });

  it('öffentlich nur Zahlen, keine Namen; nach 30 gelesenen Cüz abgeschlossen', async () => {
    const h = (await hatim.ladeHatim(id))!;
    expect(JSON.stringify(h)).not.toContain('Person');
    expect(h.vergeben).toBe(3);
    for (let cuz = 1; cuz <= 30; cuz++) {
      const [t] = await db.select().from(schema.hatimTeil).where(eq(schema.hatimTeil.cuz, cuz));
      const p = t.benutzerId ?? personen[(cuz % 10) + 1];
      if (!t.benutzerId) {
        await db.update(schema.hatimTeil).set({ benutzerId: p }).where(eq(schema.hatimTeil.cuz, cuz));
      }
      expect(await hatim.markiereGelesen(id, cuz, p)).toBe(true);
    }
    const fertig = (await hatim.ladeHatim(id))!;
    expect(fertig.gelesen).toBe(30);
    expect(fertig.status).toBe('abgeschlossen');
  });
});

describe('Cüz-Kasten in „Mein Bereich“', () => {
  let laufend: string;
  let ich: string;
  const ihr = () => personen[2];
  const stand = async () =>
    (await db.select().from(schema.hatimTeil).where(eq(schema.hatimTeil.hatimId, laufend))).sort((a, b) => a.cuz - b.cuz);
  const tue = (wahl: string, hatimId = laufend) => {
    const fd = new FormData();
    fd.set('hatimId', hatimId);
    fd.set('wahl', wahl);
    return schalteCuz({ nr: 4 }, fd);
  };
  const an = () => {
    process.env.FUNKTION_KONTEN = 'an';
    process.env.FUNKTION_HATIM = 'an';
  };

  beforeAll(async () => {
    laufend = await hatim.legeHatimAn({ titel: { de: 'Zweite Hatim' }, beginn: '2026-11-01' }, personen[0]);
    await db.update(schema.hatim).set({ oeffentlich: 'veroeffentlicht' }).where(eq(schema.hatim.id, laufend));
    ich = (await angemeldetAls([]))!;
    await db.insert(schema.kontoProfil).values({ benutzerId: ich, anzeigename: 'Testperson' });
    await db.insert(schema.gemeindeRolle).values({ benutzerId: ich, rolle: 'gemeinde' });
    await hatim.uebernehmeCuz(laufend, 9, ihr());
  });

  it('nehmen, belegt, Grenze: jede Antwort hat ihren Grund', async () => {
    an();
    expect(await tue('nimm-1')).toEqual({ nr: 5, tat: 'nimm', cuz: 1, ergebnis: 'ok' });
    expect((await tue('nimm-9')).ergebnis).toBe('vergeben');
    expect((await tue('nimm-2')).ergebnis).toBe('ok');
    expect((await tue('nimm-3')).ergebnis).toBe('ok');
    expect((await tue('nimm-4')).ergebnis).toBe('grenze');
    expect((await tue('nimm-1', id)).ergebnis).toBe('geschlossen');
  });

  it('einen fremden Cüz kann niemand melden, zurückgeben oder zurückholen', async () => {
    an();
    const vorher = await stand();
    for (const tat of ['gelesen', 'zurueck', 'doch']) expect((await tue(`${tat}-9`)).ergebnis, tat).toBe('weg');
    expect(await stand()).toEqual(vorher);
    for (const wahl of ['nimm-0', 'nimm-31', 'nimm-1.5', 'alles-1', '']) expect((await tue(wahl)).ergebnis, wahl).toBe('fehler');
    expect(await stand()).toEqual(vorher);
  });

  it('gelesen lässt sich zehn Minuten lang zurücknehmen, danach nicht mehr', async () => {
    an();
    expect((await tue('gelesen-1')).ergebnis).toBe('ok');
    expect((await tue('doch-1')).ergebnis).toBe('ok');
    expect((await stand())[0].gelesenAm).toBeNull();
    expect((await tue('gelesen-1')).ergebnis).toBe('ok');
    await db
      .update(schema.hatimTeil)
      .set({ gelesenAm: new Date(Date.now() - 11 * 60_000) })
      .where(and(eq(schema.hatimTeil.hatimId, laufend), eq(schema.hatimTeil.cuz, 1)));
    expect((await tue('doch-1')).ergebnis).toBe('weg');
    expect((await tue('zurueck-2')).ergebnis).toBe('ok');
  });

  it('die Seite bekommt den Stand und das Eigene, nie eine Kennung anderer', async () => {
    const [meine, ...rest] = await ladeMeineHatims(ich, new Date());
    expect(rest).toEqual([]);
    expect(meine).toMatchObject({ id: laufend, offen: true, eigene: [3], geschafft: [1] });
    expect([1, 2, 3, 9].map((n) => meine.teile[n - 1])).toEqual(['gelesen', 'frei', 'vergeben', 'vergeben']);
    expect(JSON.stringify(meine)).not.toContain(ihr());
    // Vollendet: nur wer mitgelesen hat, sieht sie noch, und nur eine Weile
    const sie = await ladeMeineHatims(personen[7], new Date());
    expect(sie.map((h) => [h.id, h.offen])).toEqual([
      [laufend, true],
      [id, false],
    ]);
    expect(await ladeMeineHatims(personen[7], new Date(Date.now() + 40 * 86_400_000))).toHaveLength(1);
  });

  it('der Datenexport nennt die eigenen Cüz und keine fremden', async () => {
    const [a, b] = [personen[9], personen[10]];
    const h = await hatim.legeHatimAn({ titel: { de: 'Hatim Export' }, beginn: '2026-10-13' }, personen[0]);
    await db.update(schema.hatim).set({ oeffentlich: 'veroeffentlicht' }).where(eq(schema.hatim.id, h));
    await hatim.uebernehmeCuz(h, 3, a);
    await hatim.uebernehmeCuz(h, 4, b);
    const daten = (await exportiereKontodaten(a)) as { hatim: { titel: { de: string } }[] };
    expect(daten.hatim.filter((z) => z.titel.de === 'Hatim Export')).toEqual([
      { titel: { de: 'Hatim Export' }, cuz: 3, uebernommenAm: expect.any(Date), gelesenAm: null },
    ]);
    expect(JSON.stringify(daten)).not.toContain(b);
  });

  it('Schalter aus: keine Wirkung', async () => {
    process.env.FUNKTION_KONTEN = 'an';
    process.env.FUNKTION_HATIM = 'aus';
    expect(await tue('nimm-20')).toEqual({ nr: 5, ergebnis: 'fehler', fehler: 'keinRecht' });
    expect((await stand())[19].benutzerId).toBeNull();
  });
});
