import 'server-only';
import { and, asc, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { type DienstSymbol, symbolAus } from '@/lib/ehrenamt/symbole';

/**
 * Dienste für „Mein Bereich“ (Ehrenamt). Heraus kommen nur Zahlen und die eigene Zusage: Wer sonst zugesagt hat, verlässt die
 * Datenbank hier nicht, auch nicht als Kennung. Die Benutzerkennung kommt immer aus der Sitzung.
 */
const d = schema.dienst;
const e = schema.dienstEintrag;
const v = schema.veranstaltung;

/** So weit reicht die Wand, und so viele Dienste hängen höchstens daran */
const TAGE = 35;
const HOECHSTENS = 40;

const eigene = (benutzerId: string) =>
  sql<boolean>`exists (select 1 from ${e} where ${e.dienstId} = ${d.id} and ${e.benutzerId} = ${benutzerId})`;
const zusagen = sql<number>`(select count(*)::int from ${e} where ${e.dienstId} = ${d.id})`;

export type WandDienst = {
  id: string;
  titel: Mehrsprachig;
  beschreibung: Mehrsprachig | null;
  symbol: DienstSymbol;
  serie: string | null;
  beginn: Date;
  ende: Date;
  plaetze: number;
  /** Plätze, die andere übernommen haben (mit und ohne Konto) */
  andere: number;
  dabei: boolean;
  faelltAus: boolean;
  /** Termin der Gemeinde, nur wenn er öffentlich ist */
  termin: { slug: string; titel: Mehrsprachig } | null;
};

/** Die nächsten fünf Wochen. Was ausfällt, sieht nur, wer zugesagt hatte; was schon läuft, nur, wer dabei ist. */
export async function ladeDienstwand(benutzerId: string, jetzt: Date): Promise<WandDienst[]> {
  const ich = eigene(benutzerId);
  const zeilen = await db
    .select({ dienst: d, zusagen, ich, slug: v.slug, termin: v.titel })
    .from(d)
    .leftJoin(v, and(eq(v.id, d.veranstaltungId), eq(v.status, 'veroeffentlicht'), isNull(v.imPapierkorbSeit)))
    .where(
      and(
        eq(d.status, 'veroeffentlicht'),
        gt(d.ende, jetzt),
        lt(d.beginn, new Date(jetzt.getTime() + TAGE * 86_400_000)),
        or(and(gt(d.beginn, jetzt), isNull(d.abgesagtAm)), ich),
      ),
    )
    .orderBy(asc(d.beginn), asc(d.id))
    .limit(HOECHSTENS);
  return zeilen.map(({ dienst: z, zusagen: n, ich: dabei, slug, termin }) => ({
    id: z.id,
    titel: z.titel,
    beschreibung: z.beschreibung,
    symbol: symbolAus(z.symbol),
    serie: z.serie,
    beginn: z.beginn,
    ende: z.ende,
    plaetze: z.plaetze,
    andere: Math.min(z.plaetze - Number(dabei), n + z.ohneKonto - Number(dabei)),
    dabei,
    faelltAus: z.abgesagtAm !== null,
    termin: slug && termin ? { slug, titel: termin } : null,
  }));
}

/** Eigene Zusagen für „Was ansteht“, ohne ausgefallene */
export async function ladeEigeneDienste(benutzerId: string, ab: Date) {
  return db
    .select({ id: d.id, titel: d.titel, beginn: d.beginn, ende: d.ende })
    .from(d)
    .where(and(eq(d.status, 'veroeffentlicht'), isNull(d.abgesagtAm), gt(d.ende, ab), eigene(benutzerId)))
    .orderBy(asc(d.beginn), asc(d.id))
    .limit(12);
}
