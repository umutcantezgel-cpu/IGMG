import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { schema, type Datenbank } from '@/lib/db';
import { zeitraum } from '@/lib/ehrenamt/reihe';
import { verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Der letzte Platz ist nie doppelt vergeben: zwanzig gleichzeitige Zusagen über zwanzig Verbindungen gegen echtes PostgreSQL. PGlite
 * kann das nicht zeigen, es hat nur eine Sitzung. Läuft nur mit `TEST_PG_URL` auf eine Testdatenbank (Name mit „test“); sie wird dabei
 * geleert. Beispiel: `TEST_PG_URL=postgres://postgres@127.0.0.1:5432/igmg_test`.
 */
const url = process.env.TEST_PG_URL;
const { client } = await verwaltungsUmgebung();
const { aendereDienst, sageAb, sageZu } = await import('@/lib/ehrenamt/dienst');
afterAll(() => client.close());

describe.skipIf(!url)('Dienstplätze gegen echtes PostgreSQL', () => {
  let pool: Pool;
  let pg: Datenbank;
  let vorher: unknown;
  const globalDb = globalThis as unknown as { __igmgDb?: unknown };
  const personen: string[] = [];
  const tag = { datum: '2027-06-05', von: '10:00', bis: '12:00' };

  beforeAll(async () => {
    if (!new URL(url!).pathname.includes('test')) throw new Error('TEST_PG_URL muss auf eine Testdatenbank zeigen (Name mit „test“).');
    pool = new Pool({ connectionString: url, max: 20 });
    pg = drizzle(pool, { schema, casing: 'snake_case' }) as unknown as Datenbank;
    await pg.execute(sql`drop schema if exists public cascade`);
    await pg.execute(sql`drop schema if exists drizzle cascade`);
    await pg.execute(sql`create schema public`);
    // Jede Migration für sich: PostgreSQL 16 lehnt neue Werte eines Typs ab, die dieselbe Transaktion erst anlegt (tests/e2e/LIESMICH.md 1a)
    for (const m of readMigrationFiles({ migrationsFolder: join(import.meta.dirname, '../../drizzle/migrations') }))
      for (const anweisung of m.sql) await pool.query(anweisung);
    vorher = globalDb.__igmgDb;
    globalDb.__igmgDb = pg;
    for (let i = 0; i < 20; i++) {
      const id = randomUUID();
      await pg.insert(schema.user).values({ id, name: `Testperson ${i}`, email: `person${i}@example.test`, emailVerified: true });
      personen.push(id);
    }
  }, 60_000);

  afterAll(async () => {
    globalDb.__igmgDb = vorher;
    await pool?.end();
  });

  async function dienst(plaetze: number): Promise<string> {
    const [z] = await pg
      .insert(schema.dienst)
      .values({ titel: { de: '[Test] Teedienst' }, status: 'veroeffentlicht', ...zeitraum(tag.datum, tag.von, tag.bis), plaetze })
      .returning({ id: schema.dienst.id });
    return z.id;
  }
  const eintraege = (id: string) => pg.select().from(schema.dienstEintrag).where(eq(schema.dienstEintrag.dienstId, id));

  it('zwanzig wollen einen Platz: genau eine Zusage, neunzehn „voll“', async () => {
    for (let runde = 0; runde < 5; runde++) {
      const id = await dienst(1);
      const ergebnisse = await Promise.all(personen.map((p) => sageZu(id, p)));
      expect(ergebnisse.filter((x) => x === 'ok')).toHaveLength(1);
      expect(ergebnisse.filter((x) => x === 'voll')).toHaveLength(19);
      expect(await eintraege(id)).toHaveLength(1);
      await pg.delete(schema.dienst).where(eq(schema.dienst.id, id));
    }
  });

  it('dieselbe Person tippt zwanzigmal: eine Zusage', async () => {
    const id = await dienst(5);
    const ergebnisse = await Promise.all(Array.from({ length: 20 }, () => sageZu(id, personen[0])));
    expect(ergebnisse.filter((x) => x === 'ok')).toHaveLength(1);
    expect(ergebnisse.filter((x) => x === 'schon')).toHaveLength(19);
    expect(await eintraege(id)).toHaveLength(1);
  });

  it('Plätze verringern, während zugesagt wird: nie mehr Zusagen als Plätze', async () => {
    for (let runde = 0; runde < 5; runde++) {
      const id = await dienst(10);
      const verkleinern = () =>
        pg.transaction((tx) =>
          aendereDienst(tx, id, 'einer', {
            titel: { de: '[Test] Teedienst' },
            beschreibung: null,
            symbol: 'tee',
            status: 'veroeffentlicht',
            ...tag,
            plaetze: 3,
            ohneKonto: 0,
            veranstaltungId: null,
          }),
        );
      const [kleiner] = await Promise.all([verkleinern(), ...personen.map((p) => sageZu(id, p))]);
      const n = (await eintraege(id)).length;
      expect(n).toBe(kleiner.ok ? 3 : 10);
      await pg.delete(schema.dienst).where(eq(schema.dienst.id, id));
    }
  });

  it('absagen und zusagen zugleich: Der freie Platz geht genau einmal weiter', async () => {
    const id = await dienst(1);
    expect(await sageZu(id, personen[0])).toBe('ok');
    const [weg, ...rest] = await Promise.all([sageAb(id, personen[0]), ...personen.slice(1).map((p) => sageZu(id, p))]);
    expect(weg).toBe('ok');
    expect(rest.filter((x) => x === 'ok').length).toBeLessThanOrEqual(1);
    expect((await eintraege(id)).length).toBe(rest.filter((x) => x === 'ok').length);
  });
});
