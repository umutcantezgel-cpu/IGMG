import 'server-only';
import { and, asc, count, eq, gt, gte, isNull, sql } from 'drizzle-orm';
import { protokolliere } from '@/lib/audit';
import { db, schema } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { type DienstSymbol, symbolAus } from '@/lib/ehrenamt/symbole';
import type { Angemeldet } from '@/lib/rechte/pruefe';

/**
 * Lesemodell der Verwaltung „Ehrenamt“ (Dienstwand). Hier stehen nur Zahlen; wer zugesagt hat, liest ausschließlich
 * `ladeDienstNamen` und schreibt dabei ins Audit-Log. Das Recht prüft die Seite (`ehrenamt.bearbeiten`).
 */
const d = schema.dienst;
const e = schema.dienstEintrag;
const v = schema.veranstaltung;

export type DienstZeile = {
  id: string;
  titel: string;
  symbol: DienstSymbol;
  beginn: Date;
  ende: Date;
  plaetze: number;
  /** Zusagen mit Konto und mündliche zusammen */
  belegt: number;
  ohneKonto: number;
  entwurf: boolean;
  abgesagt: boolean;
  serie: string | null;
  termin: { id: string; titel: string } | null;
};
export type DienstEinzeln = DienstZeile & {
  datensatz: {
    titel: Mehrsprachig;
    beschreibung: Mehrsprachig | null;
    symbol: string;
    beginn: Date;
    ende: Date;
    plaetze: number;
    ohneKonto: number;
    veranstaltungId: string | null;
    status: 'entwurf' | 'veroeffentlicht';
  };
  zusagen: number;
  /** wie viele Dienste derselben Reihe danach noch kommen */
  folgende: number;
};

const zusagen = sql<number>`(select count(*)::int from ${e} where ${e.dienstId} = ${d.id})`;
const spalten = { dienst: d, zusagen, terminTitel: v.titel };
type Zeile = { dienst: typeof d.$inferSelect; zusagen: number; terminTitel: Mehrsprachig | null };

const alsZeile = ({ dienst: z, zusagen: n, terminTitel }: Zeile): DienstZeile => ({
  id: z.id,
  titel: z.titel.de,
  symbol: symbolAus(z.symbol),
  beginn: z.beginn,
  ende: z.ende,
  plaetze: z.plaetze,
  belegt: Math.min(z.plaetze, n + z.ohneKonto),
  ohneKonto: z.ohneKonto,
  entwurf: z.status === 'entwurf',
  abgesagt: z.abgesagtAm !== null,
  serie: z.serie,
  termin: z.veranstaltungId && terminTitel ? { id: z.veranstaltungId, titel: terminTitel.de } : null,
});

/** Alle Dienste ab einem Zeitpunkt, der nächste zuerst */
export async function ladeDienste(ab: Date): Promise<DienstZeile[]> {
  const zeilen = await db
    .select(spalten)
    .from(d)
    .leftJoin(v, eq(v.id, d.veranstaltungId))
    .where(gte(d.ende, ab))
    .orderBy(asc(d.beginn), asc(d.id));
  return zeilen.map(alsZeile);
}

export async function ladeDienstFuerVerwaltung(id: string): Promise<DienstEinzeln | null> {
  const [z] = await db.select(spalten).from(d).leftJoin(v, eq(v.id, d.veranstaltungId)).where(eq(d.id, id));
  if (!z) return null;
  const [f] = z.dienst.serie
    ? await db
        .select({ n: count() })
        .from(d)
        .where(and(eq(d.serie, z.dienst.serie), gt(d.beginn, z.dienst.beginn)))
    : [{ n: 0 }];
  return { ...alsZeile(z), datensatz: z.dienst, zusagen: z.zusagen, folgende: f.n };
}

/** Fehlende Helfende in einem Zeitraum: nur Dienste, die gezeigt werden und stattfinden */
export function zaehleLuecken(dienste: readonly DienstZeile[], jetzt: Date, bis: Date): { fehlen: number; dienste: number } {
  const offen = dienste.filter((x) => !x.entwurf && !x.abgesagt && x.beginn > jetzt && x.beginn < bis && x.belegt < x.plaetze);
  return { fehlen: offen.reduce((s, x) => s + x.plaetze - x.belegt, 0), dienste: offen.length };
}

export type DienstName = { benutzerId: string; name: string; seit: Date };

/** Wer zugesagt hat. Jeder Abruf steht im Audit-Log, ohne Namen. */
export async function ladeDienstNamen(id: string, leser: Pick<Angemeldet, 'benutzerId'>): Promise<DienstName[]> {
  const zeilen = await db
    .select({ benutzerId: e.benutzerId, name: schema.user.name, seit: e.eingetragenAm })
    .from(e)
    .innerJoin(schema.user, eq(schema.user.id, e.benutzerId))
    .where(eq(e.dienstId, id))
    .orderBy(asc(e.eingetragenAm));
  await protokolliere({ benutzerId: leser.benutzerId, aktion: 'ehrenamt.namen_gelesen', zielTyp: 'dienst', zielId: id });
  return zeilen;
}

/** Titel einer Veranstaltung für die Auswahl „Gehört zu“, auch wenn sie schon vorbei ist */
export async function ladeTerminTitel(id: string): Promise<string | null> {
  const [z] = await db
    .select({ titel: v.titel })
    .from(v)
    .where(and(eq(v.id, id), isNull(v.imPapierkorbSeit)));
  return z?.titel.de ?? null;
}
