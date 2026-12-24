import 'server-only';
import { and, asc, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { cacheLife, cacheTag } from 'next/cache';
import { TAG } from '@/lib/cache/tags';
import { db, schema } from '@/lib/db';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import type { FreierPlatz } from '@/lib/ehrenamt/oeffentlich';
import { symbolAus } from '@/lib/ehrenamt/symbole';

/**
 * Freie Plätze der kommenden Dienste für die öffentlichen Seiten (Abschnitt „Mithelfen“). Nur Zeichen, Zeit und Zahl: kein Titel,
 * keine Beschreibung, keine Namen, keine Kennung eines Dienstes. Dienste an einem nicht öffentlichen Termin fehlen.
 */
export async function ladeFreiePlaetze(): Promise<FreierPlatz[]> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.dienste, TAG.veranstaltungen);
  if (!datenbankVerfuegbar()) return [];
  const [d, e, v] = [schema.dienst, schema.dienstEintrag, schema.veranstaltung];
  const frei = sql<number>`(${d.plaetze} - ${d.ohneKonto} - (select count(*) from ${e} where ${e.dienstId} = ${d.id}))::int`;
  const zeilen = await db
    .select({ symbol: d.symbol, veranstaltungId: d.veranstaltungId, wiederholung: v.wiederholung, beginn: d.beginn, frei })
    .from(d)
    .leftJoin(v, eq(v.id, d.veranstaltungId))
    .where(
      and(
        eq(d.status, 'veroeffentlicht'),
        isNull(d.abgesagtAm),
        gt(d.beginn, new Date()),
        sql`${frei} > 0`,
        or(isNull(d.veranstaltungId), and(eq(v.status, 'veroeffentlicht'), isNull(v.imPapierkorbSeit))),
      ),
    )
    .orderBy(asc(d.beginn));
  return zeilen.map((z) => ({
    symbol: symbolAus(z.symbol),
    veranstaltungId: z.veranstaltungId,
    einmalig: z.wiederholung === null,
    beginn: z.beginn.toISOString(),
    frei: z.frei,
  }));
}
