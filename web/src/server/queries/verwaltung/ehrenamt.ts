import 'server-only';
import { and, asc, count, countDistinct, eq, gt, gte, inArray, isNull, lt, notInArray, sql } from 'drizzle-orm';
import { protokolliere } from '@/lib/audit';
import { db, schema } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { type DienstSymbol, istSpeise, type Speise, SPEISEN, symbolAus } from '@/lib/ehrenamt/symbole';
import { gezeigtesEnde, tafelzeit, zumTag } from '@/lib/ehrenamt/tafel';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import type { Angemeldet } from '@/lib/rechte/pruefe';
import { naechstesVorkommen } from '@/lib/termine';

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

/** Alle Dienste ab einem Zeitpunkt, der nächste zuerst; die Speisen der gemeinsamen Tafeln stehen in `ladeTafelZeilen` */
export async function ladeDienste(ab: Date): Promise<DienstZeile[]> {
  const zeilen = await db
    .select(spalten)
    .from(d)
    .leftJoin(v, eq(v.id, d.veranstaltungId))
    .where(and(gte(d.ende, ab), notInArray(d.symbol, [...SPEISEN])))
    .orderBy(asc(d.beginn), asc(d.id));
  return zeilen.map(alsZeile);
}

export async function ladeDienstFuerVerwaltung(id: string): Promise<DienstEinzeln | null> {
  const [z] = await db.select(spalten).from(d).leftJoin(v, eq(v.id, d.veranstaltungId)).where(eq(d.id, id));
  if (!z || istSpeise(z.dienst.symbol)) return null;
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

export type TafelGedeck = { id: string; speise: Speise; teller: number; zusagen: number; ohneKonto: number };
export type TafelZeile = {
  veranstaltungId: string;
  titel: string;
  datum: string;
  beginn: Date;
  /** nur zum Einordnen: Ohne Ende im Termin ist es technisch */
  ende: Date;
  /** Ende zum Zeigen, wenn im Termin eins steht */
  bis: Date | null;
  ganztaegig: boolean;
  teller: number;
  /** volle Teller, mit und ohne Konto */
  vergeben: number;
  abgesagt: boolean;
};

const gedeckAus = (zeilen: readonly { dienst: typeof d.$inferSelect; zusagen: number }[]): TafelGedeck[] =>
  zeilen
    .flatMap(({ dienst: z, zusagen: n }) =>
      istSpeise(z.symbol) ? [{ id: z.id, speise: z.symbol, teller: z.plaetze, zusagen: n, ohneKonto: z.ohneKonto }] : [],
    )
    .sort((x, y) => SPEISEN.indexOf(x.speise) - SPEISEN.indexOf(y.speise));

/**
 * Alle Tafeln ab einem Zeitpunkt, je Veranstaltung und Tag eine Zeile. Liegt der Termin im Papierkorb oder nicht mehr auf der Website,
 * fehlt seine Tafel: Sie ließe sich nicht öffnen, und kommt er zurück, steht auch sie wieder da.
 */
export async function ladeTafelZeilen(ab: Date): Promise<TafelZeile[]> {
  const zeilen = await db
    .select({ dienst: d, zusagen, termin: { titel: v.titel, ganztaegig: v.ganztaegig, beginn: v.beginn, ende: v.ende } })
    .from(d)
    .innerJoin(v, and(eq(v.id, d.veranstaltungId), eq(v.status, 'veroeffentlicht'), isNull(v.imPapierkorbSeit)))
    .where(and(gte(d.ende, ab), inArray(d.symbol, [...SPEISEN])))
    .orderBy(asc(d.beginn), asc(d.id));
  const tafeln = Map.groupBy(zeilen, (z) => `${z.dienst.veranstaltungId} ${berlinerDatum(z.dienst.beginn)}`);
  return [...tafeln.values()].map((liste) => {
    const { dienst: z, termin } = liste[0]!;
    const gedecke = gedeckAus(liste);
    return {
      veranstaltungId: z.veranstaltungId!,
      titel: termin.titel.de,
      datum: berlinerDatum(z.beginn),
      beginn: z.beginn,
      ende: z.ende,
      bis: gezeigtesEnde(termin, z.ende),
      ganztaegig: termin.ganztaegig,
      teller: gedecke.reduce((n, g) => n + g.teller, 0),
      vergeben: gedecke.reduce((n, g) => n + Math.min(g.teller, g.zusagen + g.ohneKonto), 0),
      abgesagt: z.abgesagtAm !== null,
    };
  });
}

export type TafelEinzeln = {
  termin: { id: string; slug: string; titel: Mehrsprachig; ganztaegig: boolean; serie: boolean };
  datum: string;
  beginn: Date;
  /** Ende der Veranstaltung, wenn eins eingetragen ist */
  bis: Date | null;
  gedecke: TafelGedeck[];
  hinweis: Mehrsprachig | null;
  abgesagt: boolean;
};

/** Die nächste Tafel einer öffentlichen Veranstaltung, auch wenn noch nichts gedeckt ist. `null`: kein solcher Termin mehr. */
export async function ladeTafelFuerVerwaltung(veranstaltungId: string, jetzt: Date): Promise<TafelEinzeln | null> {
  const [t] = await db
    .select()
    .from(v)
    .where(and(eq(v.id, veranstaltungId), eq(v.status, 'veroeffentlicht'), isNull(v.imPapierkorbSeit)));
  const zeit = t && tafelzeit(t, jetzt);
  if (!t || !zeit) return null;
  const alle = await db
    .select({ dienst: d, zusagen })
    .from(d)
    .where(and(eq(d.veranstaltungId, t.id), inArray(d.symbol, [...SPEISEN])))
    .orderBy(asc(d.beginn), asc(d.id));
  const da = zumTag(
    alle.map((z) => ({ ...z, beginn: z.dienst.beginn })),
    t,
    zeit.datum,
  );
  return {
    termin: { id: t.id, slug: t.slug, titel: t.titel, ganztaegig: t.ganztaegig, serie: t.wiederholung !== null },
    datum: zeit.datum,
    beginn: zeit.beginn,
    bis: gezeigtesEnde(t, zeit.ende),
    gedecke: gedeckAus(da),
    hinweis: da[0]?.dienst.beschreibung ?? null,
    abgesagt: Boolean(da[0]?.dienst.abgesagtAm),
  };
}

export type TafelName = DienstName & { dienstId: string };

/** Wer was mitbringt. Ein Abruf, ein Eintrag im Audit-Log, ohne Namen. */
export async function ladeTafelNamen(tafel: TafelEinzeln, leser: Pick<Angemeldet, 'benutzerId'>): Promise<TafelName[]> {
  if (!tafel.gedecke.length) return [];
  const zeilen = await db
    .select({ dienstId: e.dienstId, benutzerId: e.benutzerId, name: schema.user.name, seit: e.eingetragenAm })
    .from(e)
    .innerJoin(schema.user, eq(schema.user.id, e.benutzerId))
    .where(
      inArray(
        e.dienstId,
        tafel.gedecke.map((g) => g.id),
      ),
    )
    .orderBy(asc(e.eingetragenAm));
  await protokolliere({
    benutzerId: leser.benutzerId,
    aktion: 'ehrenamt.namen_gelesen',
    zielTyp: 'veranstaltung',
    zielId: tafel.termin.id,
  });
  return zeilen;
}

/** Wie viele Menschen etwas mitbringen und bei einer Änderung Bescheid bekommen. Nur die Zahl, nie Namen. */
export async function zaehleTafelPersonen(tafel: Pick<TafelEinzeln, 'gedecke'>): Promise<number> {
  const ids = tafel.gedecke.filter((g) => g.zusagen).map((g) => g.id);
  if (!ids.length) return 0;
  const [{ n }] = await db
    .select({ n: countDistinct(e.benutzerId) })
    .from(e)
    .where(inArray(e.dienstId, ids));
  return n;
}

/** Veranstaltung, zu deren Tafel diese Zeile gehört; `null`, wenn es keine Speise ist. Für alte Links auf einzelne Zeilen. */
export async function ladeTerminDerSpeise(id: string): Promise<string | null> {
  const [z] = await db.select({ symbol: d.symbol, veranstaltungId: d.veranstaltungId }).from(d).where(eq(d.id, id));
  return z && istSpeise(z.symbol) ? z.veranstaltungId : null;
}

export type TafelTermin = {
  id: string;
  titel: string;
  beginn: Date;
  ende: Date | null;
  ganztaegig: boolean;
  /** steht schon eine Tafel, dann ihre Zahlen */
  tafel: Pick<TafelZeile, 'teller' | 'vergeben' | 'abgesagt'> | null;
};

/** Termine auf der Website bis zu einem Zeitpunkt, je Termin der nächste Tag: die Auswahl für „Tafel decken“ */
export async function ladeTafelTermine(jetzt: Date, bis: Date): Promise<TafelTermin[]> {
  const [termine, tafeln] = await Promise.all([
    db
      .select()
      .from(v)
      .where(and(eq(v.status, 'veroeffentlicht'), isNull(v.imPapierkorbSeit), lt(v.beginn, bis))),
    ladeTafelZeilen(jetzt),
  ]);
  return termine
    .flatMap((t) => {
      const naechstes = naechstesVorkommen(t, jetzt);
      if (!naechstes || naechstes.beginn >= bis) return [];
      const datum = berlinerDatum(naechstes.beginn);
      const tafel = tafeln.find((x) => x.veranstaltungId === t.id && (!t.wiederholung || x.datum === datum)) ?? null;
      return [{ id: t.id, titel: t.titel.de, ...naechstes, ganztaegig: t.ganztaegig, tafel }];
    })
    .sort((x, y) => x.beginn.getTime() - y.beginn.getTime());
}
