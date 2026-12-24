import 'server-only';
import { and, asc, eq, gt, inArray, isNull, notInArray, or, sql } from 'drizzle-orm';
import { cacheLife, cacheTag } from 'next/cache';
import { TAG } from '@/lib/cache/tags';
import { db, schema } from '@/lib/db';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import type { FreierPlatz, OeffentlicheTafel } from '@/lib/ehrenamt/oeffentlich';
import { istSpeise, SPEISEN, symbolAus } from '@/lib/ehrenamt/symbole';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';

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
        notInArray(d.symbol, [...SPEISEN]),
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

/**
 * Kommende Tafeln für die öffentlichen Seiten: je Veranstaltung und Tag, welche Speise wie viele Teller hat und wie viele davon schon
 * jemand bringt. Nur Zahlen, keine Namen, kein Hinweis der Gemeinde und keine Kennung einer Speise.
 */
export async function ladeTafeln(): Promise<OeffentlicheTafel[]> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.dienste, TAG.veranstaltungen);
  if (!datenbankVerfuegbar()) return [];
  const [d, e, v] = [schema.dienst, schema.dienstEintrag, schema.veranstaltung];
  const zeilen = await db
    .select({
      symbol: d.symbol,
      veranstaltungId: v.id,
      beginn: d.beginn,
      teller: d.plaetze,
      vergeben: sql<number>`least(${d.plaetze}, ${d.ohneKonto} + (select count(*) from ${e} where ${e.dienstId} = ${d.id}))::int`,
    })
    .from(d)
    .innerJoin(v, eq(v.id, d.veranstaltungId))
    .where(
      and(
        eq(d.status, 'veroeffentlicht'),
        isNull(d.abgesagtAm),
        gt(d.beginn, new Date()),
        inArray(d.symbol, [...SPEISEN]),
        eq(v.status, 'veroeffentlicht'),
        isNull(v.imPapierkorbSeit),
      ),
    )
    .orderBy(asc(d.beginn));
  const tafeln = Map.groupBy(zeilen, (z) => `${z.veranstaltungId} ${berlinerDatum(z.beginn)}`);
  return [...tafeln.values()].map((liste) => ({
    veranstaltungId: liste[0]!.veranstaltungId,
    datum: berlinerDatum(liste[0]!.beginn),
    gedecke: liste
      .flatMap(({ symbol, teller, vergeben }) => (istSpeise(symbol) ? [{ speise: symbol, teller, vergeben }] : []))
      .sort((x, y) => SPEISEN.indexOf(x.speise) - SPEISEN.indexOf(y.speise)),
  }));
}
