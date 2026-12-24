import 'server-only';
import { and, asc, count, eq, gt, gte, inArray, isNull, or } from 'drizzle-orm';
import { pfadFuer } from '@/i18n/navigation';
import { db, schema, type Transaktion } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { planeKontoMail } from '@/lib/mail/ausgang';
import type { MailSprache } from '@/lib/mail/konto-vorlagen';
import { basisUrl } from '@/lib/seo/metadaten';
import { zeitraum } from './reihe';
import type { DienstSymbol } from './symbole';

/**
 * Plätze eines Dienstes (Ehrenamt). Eine Regel gilt für alle Wege, die Plätze verändern: erst die Zeile `dienst` sperren, dann in
 * einer eigenen Anweisung zählen. Zählte die sperrende Anweisung mit, sähe sie unter READ COMMITTED den Stand von vor dem Warten,
 * und der letzte Platz wäre doppelt vergeben. Mehrere Dienste einer Reihe sperrt eine Anweisung, immer in derselben Reihenfolge.
 */
const d = schema.dienst;
const e = schema.dienstEintrag;

/** So viele offene Zusagen hat ein Konto höchstens; niemand soll die ganze Wand belegen */
export const HOECHSTENS_ZUSAGEN = 12;

export type Zusage = 'ok' | 'schon' | 'voll' | 'vorbei' | 'abgesagt' | 'weg' | 'grenze';
export type Absage = 'ok' | 'vorbei' | 'weg';

/** Kommende Zusagen eines Kontos, die noch gelten */
async function zaehleOffeneZusagen(tx: Transaktion, benutzerId: string, jetzt: Date): Promise<number> {
  const [z] = await tx
    .select({ n: count() })
    .from(e)
    .innerJoin(d, eq(d.id, e.dienstId))
    .where(and(eq(e.benutzerId, benutzerId), eq(d.status, 'veroeffentlicht'), isNull(d.abgesagtAm), gt(d.beginn, jetzt)));
  return z.n;
}

/** Zusagen. `benutzerId` kommt immer aus der Sitzung, nie aus dem Formular. */
export async function sageZu(dienstId: string, benutzerId: string, jetzt = new Date()): Promise<Zusage> {
  return db.transaction(async (tx) => {
    const [z] = await tx
      .select()
      .from(d)
      .where(and(eq(d.id, dienstId), eq(d.status, 'veroeffentlicht')))
      .for('update');
    if (!z) return 'weg';
    if (z.abgesagtAm) return 'abgesagt';
    if (z.beginn <= jetzt) return 'vorbei';
    const eintraege = await tx.select({ b: e.benutzerId }).from(e).where(eq(e.dienstId, dienstId));
    if (eintraege.some((x) => x.b === benutzerId)) return 'schon';
    if (eintraege.length + z.ohneKonto >= z.plaetze) return 'voll';
    if ((await zaehleOffeneZusagen(tx, benutzerId, jetzt)) >= HOECHSTENS_ZUSAGEN) return 'grenze';
    await tx.insert(e).values({ dienstId, benutzerId }).onConflictDoNothing();
    return 'ok';
  });
}

/** Eigene Zusage zurücknehmen, nur vor Beginn */
export async function sageAb(dienstId: string, benutzerId: string, jetzt = new Date()): Promise<Absage> {
  return db.transaction(async (tx) => {
    const [z] = await tx.select({ beginn: d.beginn }).from(d).where(eq(d.id, dienstId)).for('update');
    if (!z) return 'weg';
    if (z.beginn <= jetzt) return 'vorbei';
    const weg = await tx
      .delete(e)
      .where(and(eq(e.dienstId, dienstId), eq(e.benutzerId, benutzerId)))
      .returning({ b: e.benutzerId });
    return weg.length ? 'ok' : 'weg';
  });
}

/** Austragen durch die Verwaltung (jemand hat angerufen); auch nach Beginn, damit die Liste stimmt */
export async function trageAusDienst(tx: Transaktion, dienstId: string, benutzerId: string): Promise<boolean> {
  await tx.select({ id: d.id }).from(d).where(eq(d.id, dienstId)).for('update');
  const weg = await tx
    .delete(e)
    .where(and(eq(e.dienstId, dienstId), eq(e.benutzerId, benutzerId)))
    .returning({ b: e.benutzerId });
  return weg.length > 0;
}

export type Umfang = 'einer' | 'folgende';
type Zeile = typeof d.$inferSelect;

/** Der Dienst und, bei „folgende“, alle späteren seiner Reihe: gesperrt in einer Anweisung, sortiert nach Beginn */
async function sperre(tx: Transaktion, id: string, umfang: Umfang): Promise<{ dieser: Zeile; alle: Zeile[] } | null> {
  const [dieser] = await tx.select().from(d).where(eq(d.id, id));
  if (!dieser) return null;
  const reihe = umfang === 'folgende' && dieser.serie ? and(eq(d.serie, dieser.serie), gte(d.beginn, dieser.beginn)) : undefined;
  const alle = await tx
    .select()
    .from(d)
    .where(reihe ? or(eq(d.id, id), reihe) : eq(d.id, id))
    .orderBy(asc(d.beginn), asc(d.id))
    .for('update');
  const aktuell = alle.find((z) => z.id === id);
  return aktuell ? { dieser: aktuell, alle } : null;
}

/** Zusagen mit Konto je Dienst, gezählt nach der Sperre */
export async function zusagenVon(tx: Transaktion, ids: readonly string[]): Promise<Map<string, number>> {
  const zeilen = await tx
    .select({ id: e.dienstId, n: count() })
    .from(e)
    .where(inArray(e.dienstId, [...ids]))
    .groupBy(e.dienstId);
  return new Map(zeilen.map((z) => [z.id, z.n]));
}

/**
 * Eine Mail je zugesagter Person und Vorgang, auch wenn eine ganze Reihe betroffen ist: ohne Dienst und ohne Namen, nur mit dem
 * Weg zu „Mein Bereich“. Zurück kommt, wie viele Menschen es betrifft (Adressen unter `.invalid` bekommen nichts).
 */
export async function sageBescheid(tx: Transaktion, ids: readonly string[]): Promise<number> {
  if (!ids.length) return 0;
  const personen = await tx
    .selectDistinct({ id: schema.user.id, email: schema.user.email, sprache: schema.kontoProfil.sprache })
    .from(e)
    .innerJoin(schema.user, eq(schema.user.id, e.benutzerId))
    .leftJoin(schema.kontoProfil, eq(schema.kontoProfil.benutzerId, schema.user.id))
    .where(inArray(e.dienstId, [...ids]));
  for (const p of personen) {
    const sprache: MailSprache = p.sprache === 'tr' || p.sprache === 'en' ? p.sprache : 'de';
    await planeKontoMail(
      {
        an: p.email,
        vorlage: 'konto-dienst',
        sprache,
        daten: { link: `${basisUrl()}${pfadFuer('/mein-bereich/ehrenamt', sprache)}` },
      },
      tx,
    );
  }
  return personen.length;
}

const giltNoch = (z: Zeile, jetzt: Date) => z.status === 'veroeffentlicht' && !z.abgesagtAm && z.beginn > jetzt;

export type DienstAenderung = {
  titel: Mehrsprachig;
  beschreibung: Mehrsprachig | null;
  symbol: DienstSymbol;
  status: 'entwurf' | 'veroeffentlicht';
  datum: string;
  von: string;
  bis: string;
  plaetze: number;
  /** nur für diesen Dienst: Mündliche Zusagen gehören zu einem Tag */
  ohneKonto: number;
  veranstaltungId: string | null;
  /** Der Termin wiederholt sich selbst: Dann gehört er zu jedem Dienst der Reihe */
  terminFuerAlle?: boolean;
};
export type AenderungFehler = 'nichtGefunden' | 'vorbei' | 'tagNurEinzeln' | 'wenigerAlsZugesagt' | 'entwurfMitZusagen';
export type AenderungErgebnis =
  { ok: true; ids: string[]; betroffen: number } | { ok: false; fehler: AenderungFehler; /** Tag, an dem es scheitert */ datum?: string };

/**
 * Einen Dienst oder ihn und alle folgenden seiner Reihe ändern. Scheitert einer, bleibt alles, wie es war: Plätze fallen nie unter
 * die Zusagen, und was Menschen zugesagt haben, verschwindet nicht als Entwurf (dafür gibt es „Fällt aus“ mit Bescheid).
 */
export async function aendereDienst(
  tx: Transaktion,
  id: string,
  umfang: Umfang,
  neu: DienstAenderung,
  jetzt = new Date(),
): Promise<AenderungErgebnis> {
  const gesperrt = await sperre(tx, id, umfang);
  if (!gesperrt) return { ok: false, fehler: 'nichtGefunden' };
  const { dieser, alle } = gesperrt;
  if (alle.length > 1 && neu.datum !== berlinerDatum(dieser.beginn)) return { ok: false, fehler: 'tagNurEinzeln' };
  const zusagen = await zusagenVon(
    tx,
    alle.map((z) => z.id),
  );
  const plan = alle.map((z) => {
    const datum = z.id === id ? neu.datum : berlinerDatum(z.beginn);
    const { beginn, ende } = zeitraum(datum, neu.von, neu.bis);
    const ohneKonto = z.id === id ? neu.ohneKonto : z.ohneKonto;
    return { alt: z, datum, beginn, ende, ohneKonto, zugesagt: zusagen.get(z.id) ?? 0 };
  });
  // Ein kommender Dienst rutscht nicht durch einen Tippfehler in die Vergangenheit: Dort sähe ihn niemand mehr
  if (dieser.beginn > jetzt && plan.some((p) => p.alt.id === id && p.beginn <= jetzt)) return { ok: false, fehler: 'vorbei' };
  const zuEng = plan.find((p) => p.zugesagt + p.ohneKonto > neu.plaetze);
  if (zuEng) return { ok: false, fehler: 'wenigerAlsZugesagt', datum: zuEng.datum };
  const versteckt = neu.status === 'entwurf' ? plan.find((p) => p.alt.status === 'veroeffentlicht' && p.zugesagt > 0) : undefined;
  if (versteckt) return { ok: false, fehler: 'entwurfMitZusagen', datum: versteckt.datum };

  // Ein Termin nur für diesen Dienst: Die folgenden behalten ihren, es sei denn, es ist der, der hier gerade wegfällt
  const terminVon = (z: Zeile) => {
    if (z.id === id || neu.terminFuerAlle) return neu.veranstaltungId;
    return neu.veranstaltungId !== dieser.veranstaltungId && z.veranstaltungId === dieser.veranstaltungId ? null : z.veranstaltungId;
  };
  const verlegt: string[] = [];
  for (const p of plan) {
    if (giltNoch(p.alt, jetzt) && (p.beginn.getTime() !== p.alt.beginn.getTime() || p.ende.getTime() !== p.alt.ende.getTime()))
      verlegt.push(p.alt.id);
    await tx
      .update(d)
      .set({
        titel: neu.titel,
        beschreibung: neu.beschreibung,
        symbol: neu.symbol,
        status: neu.status,
        plaetze: neu.plaetze,
        beginn: p.beginn,
        ende: p.ende,
        ohneKonto: p.ohneKonto,
        veranstaltungId: terminVon(p.alt),
      })
      .where(eq(d.id, p.alt.id));
  }
  return { ok: true, ids: plan.map((p) => p.alt.id), betroffen: await sageBescheid(tx, verlegt) };
}

/** Dienst fällt aus oder findet doch statt. Die Zusagen bleiben; wer zugesagt hat, bekommt Bescheid. */
export async function setzeAusfallVon(
  tx: Transaktion,
  id: string,
  umfang: Umfang,
  faelltAus: boolean,
  jetzt = new Date(),
): Promise<{ ids: string[]; betroffen: number }> {
  const gesperrt = await sperre(tx, id, umfang);
  const treffer = gesperrt?.alle.filter((z) => Boolean(z.abgesagtAm) !== faelltAus) ?? [];
  if (!treffer.length) return { ids: [], betroffen: 0 };
  const ids = treffer.map((z) => z.id);
  await tx
    .update(d)
    .set({ abgesagtAm: faelltAus ? jetzt : null })
    .where(inArray(d.id, ids));
  const kommend = treffer.filter((z) => z.status === 'veroeffentlicht' && z.beginn > jetzt).map((z) => z.id);
  return { ids, betroffen: await sageBescheid(tx, kommend) };
}

/** Entwürfe ohne Zusagen löschen; alles andere bleibt stehen */
export async function loescheEntwuerfe(tx: Transaktion, id: string, umfang: Umfang): Promise<string[]> {
  const gesperrt = await sperre(tx, id, umfang);
  if (!gesperrt) return [];
  const zusagen = await zusagenVon(
    tx,
    gesperrt.alle.map((z) => z.id),
  );
  const ids = gesperrt.alle.filter((z) => z.status === 'entwurf' && !zusagen.get(z.id)).map((z) => z.id);
  if (ids.length) await tx.delete(d).where(inArray(d.id, ids));
  return ids;
}
