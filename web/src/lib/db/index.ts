import 'server-only';
import { attachDatabasePool } from '@vercel/functions';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { installiereFehlerKuerzung } from './fehler';
import * as schema from './schema';
import { INHALT_DATEI, entpackeSchnappschuss } from '@/lib/vorfuehrung/entpacken';
import { VORFUEHRUNG_ORDNER, vorfuehrung } from '@/lib/vorfuehrung/modus';
import { datenbankVerfuegbar } from './verfuegbar';

/**
 * Datenbankzugang (K-05, ADR 0001, ADR 0017, ADR 0018): PostgreSQL über `pg` (Betrieb, docker compose, Vercel).
 * PGlite nur in Entwicklung/Tests ohne DATABASE_URL und beim Image-Bau (BAU_PGLITE=1, ADR 0017).
 * Die Verbindung entsteht erst beim ersten Zugriff (Import allein verbindet nicht – wichtig für `next build`).
 * Alle Zugriffe laufen über Drizzle mit Parametern (K-13, S8).
 */
export type Datenbank = NodePgDatabase<typeof schema>;
/** Offene Transaktion (`db.transaction(async (tx) => …)`) für Hilfsfunktionen, die im selben `tx` arbeiten. */
export type Transaktion = Parameters<Parameters<Datenbank['transaction']>[0]>[0];

const globalFuerDb = globalThis as unknown as { __igmgDb?: Datenbank; __igmgPool?: Pool };

function erzeuge(): Datenbank {
  // Fehlermeldungen ohne Parameter und Zeilenwerte ins Protokoll (V-10, fehler.ts)
  installiereFehlerKuerzung();
  const url = process.env.DATABASE_URL;
  if (url) {
    const pool = globalFuerDb.__igmgPool ?? neuerPool(url);
    globalFuerDb.__igmgPool = pool;
    return drizzlePg(pool, { schema, casing: 'snake_case' });
  }
  if (!datenbankVerfuegbar()) {
    throw new Error('DATABASE_URL fehlt (Betrieb braucht PostgreSQL).');
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require('@electric-sql/pglite') as typeof import('@electric-sql/pglite');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle: drizzleLite } = require('drizzle-orm/pglite') as typeof import('drizzle-orm/pglite');
  // Vorführung mit Testzugang (ADR 0052): zur Laufzeit der Schnappschuss der Bau-Datenbank, je Instanz eine eigene Kopie
  const verzeichnis = vorfuehrung() && process.env.BAU_PGLITE !== '1' ? vorfuehrungsVerzeichnis() : pgliteVerzeichnis();
  const client = new PGlite(verzeichnis);
  return drizzleLite(client, { schema, casing: 'snake_case' }) as unknown as Datenbank;
}

/**
 * Vorführung (ADR 0052): Der Bau legt die Bau-Datenbank als Schnappschuss neben die Funktionen (`.vorfuehrung/`). Beim
 * ersten Zugriff entpackt die Instanz ihn in ihren Zwischenspeicher (`/tmp`, je Prozess ein Ordner) und öffnet ihn dort –
 * lesend und schreibend. Was dort geändert wird, bleibt in dieser Instanz und endet mit ihr; jede neue Instanz beginnt
 * mit dem Stand des Baus. Fehlt der Schnappschuss, scheitert der Zugriff mit klarer Meldung (kein stiller leerer Stand).
 */
function vorfuehrungsVerzeichnis(): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { existsSync, rmSync } = require('node:fs') as typeof import('node:fs');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { join } = require('node:path') as typeof import('node:path');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { tmpdir } = require('node:os') as typeof import('node:os');
  const quelle = join(/*turbopackIgnore: true*/ process.cwd(), VORFUEHRUNG_ORDNER);
  if (!existsSync(/*turbopackIgnore: true*/ join(quelle, INHALT_DATEI))) throw new Error('Vorführung: Schnappschuss der Datenbank fehlt.');
  raeumeBeendeteAuf(tmpdir(), 'igmg-vorfuehrung-');
  // Next rechnet in der Entwicklung Seitenparameter in einem eigenen Faden aus: gleiche Prozess-ID, eigener Speicher. Teilen
  // sich beide einen Ordner, löscht der zweite dem ersten die offenen Dateien („could not open file“, „File exists“).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { threadId } = require('node:worker_threads') as typeof import('node:worker_threads');
  const ziel = join(/*turbopackIgnore: true*/ tmpdir(), `igmg-vorfuehrung-${process.pid}${threadId ? `-${threadId}` : ''}`);
  rmSync(/*turbopackIgnore: true*/ ziel, { recursive: true, force: true });
  entpackeSchnappschuss(quelle, ziel);
  return ziel;
}

/**
 * Löscht Datenbank-Kopien, deren Prozess nicht mehr läuft (Ordner `<praefix><Prozess-ID>[-<Faden>]`, je etwa 200 MB). Next beendet
 * seine Prozesse ohne „exit“-Ereignis; ohne das Aufräumen füllen die Kopien beim Entwickeln die Platte.
 */
function raeumeBeendeteAuf(basis: string, praefix = '') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { readdirSync, rmSync } = require('node:fs') as typeof import('node:fs');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { join } = require('node:path') as typeof import('node:path');
  for (const eintrag of readdirSync(/*turbopackIgnore: true*/ basis)) {
    const nummer = eintrag.startsWith(praefix) ? /^(\d+)(-\d+)?$/.exec(eintrag.slice(praefix.length))?.[1] : undefined;
    if (!nummer || Number(nummer) === process.pid) continue;
    try {
      process.kill(Number(nummer), 0);
    } catch (fehler) {
      // Nur „gibt es nicht“ zählt; „keine Berechtigung“ heißt, dass der Prozess läuft
      if ((fehler as NodeJS.ErrnoException).code !== 'ESRCH') continue;
      rmSync(/*turbopackIgnore: true*/ join(basis, eintrag), { recursive: true, force: true });
    }
  }
}

/**
 * Beim Bau ohne Datenbank (BAU_PGLITE=1, ADR 0017/0019) sammeln mehrere Worker-Prozesse gleichzeitig Seitendaten. PGlite
 * erlaubt je Datenverzeichnis nur einen Prozess; zwei gleichzeitige Öffner brechen mit „RuntimeError: Aborted()“ ab
 * (Vorschau 39c76b1). Deshalb öffnet jeder Bau-Prozess eine eigene Kopie der Bau-Datenbank – beim Bau wird nur gelesen.
 * Außerhalb des Baus (Entwicklung, Tests, lokaler Server) bleibt es beim gemeinsamen Verzeichnis.
 */
function pgliteVerzeichnis(): string {
  const quelle = process.env.PGLITE_VERZEICHNIS ?? '.pglite';
  if (process.env.BAU_PGLITE !== '1' || process.env.NEXT_PHASE !== 'phase-production-build') return quelle;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { cpSync, mkdirSync, rmSync } = require('node:fs') as typeof import('node:fs');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { join } = require('node:path') as typeof import('node:path');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { tmpdir } = require('node:os') as typeof import('node:os');
  // Eine Kopie je Prozess-ID. Next beendet seine Bau-Worker ohne „exit“-Ereignis; Kopien beendeter Prozesse räumt
  // deshalb der nächste Start auf.
  const basis = join(/*turbopackIgnore: true*/ tmpdir(), 'igmg-pglite-bau');
  mkdirSync(/*turbopackIgnore: true*/ basis, { recursive: true });
  raeumeBeendeteAuf(basis);
  const ziel = join(/*turbopackIgnore: true*/ basis, String(process.pid));
  rmSync(/*turbopackIgnore: true*/ ziel, { recursive: true, force: true });
  cpSync(/*turbopackIgnore: true*/ quelle, ziel, { recursive: true });
  process.once('exit', () => rmSync(/*turbopackIgnore: true*/ ziel, { recursive: true, force: true }));
  return ziel;
}

/**
 * Auf Vercel (Fluid compute, ADR 0018): kleiner Pool mit kurzer Leerlaufzeit, und `attachDatabasePool` schließt ruhende
 * Verbindungen, bevor Vercel die Instanz einfriert. Sonst (Docker, lokal) wie bisher.
 */
function neuerPool(url: string): Pool {
  if (process.env.VERCEL !== '1') return new Pool({ connectionString: url, max: 10 });
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000 });
  attachDatabasePool(pool);
  return pool;
}

export function holeDb(): Datenbank {
  return (globalFuerDb.__igmgDb ??= erzeuge());
}

/** Datenbank-Objekt; verbindet beim ersten Zugriff. */
export const db: Datenbank = new Proxy({} as Datenbank, {
  get(_ziel, eigenschaft) {
    const echt = holeDb();
    const wert = Reflect.get(echt, eigenschaft, echt) as unknown;
    return typeof wert === 'function' ? (wert as (...a: unknown[]) => unknown).bind(echt) : wert;
  },
});

export { schema };
