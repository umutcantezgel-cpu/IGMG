import 'server-only';
import { and, asc, eq, gt, inArray } from 'drizzle-orm';
import { schema, type Transaktion } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { naechstesVorkommen } from '@/lib/termine';
import texte from '../../../messages/bereiche/tafel.json';
import { sageBescheid, zusagenVon } from './dienst';
import { type DienstTag, zeitraum } from './reihe';
import { HOECHSTENS_TELLER, type Speise, SPEISEN } from './symbole';

/**
 * Die gemeinsame Tafel (Welle 30): Zu einer Veranstaltung deckt die Gemeinde zusammen. Je Speise gibt es eine Zeile `dienst` mit so
 * vielen Plätzen wie Tellern; zugesagt wird mit denselben Wegen, Sperren und Grenzen wie an der Dienstwand (`dienst.ts`). Alle Speisen
 * einer Tafel tragen dieselbe `serie`. Wer die Tafel ändert, sperrt zuerst die Veranstaltung, dann ihre Zeilen; so entstehen auch bei
 * zwei gleichzeitigen Fenstern nie zwei Tafeln.
 */
const d = schema.dienst;
const v = schema.veranstaltung;

type Termin = Pick<typeof v.$inferSelect, 'id' | 'beginn' | 'ende' | 'ganztaegig' | 'wiederholung' | 'ausnahmen'>;
type Zeile = typeof d.$inferSelect;
export type Deckplan = Record<Speise, { teller: number; ohneKonto: number }>;
export type TafelFehler = 'nichtGefunden' | 'vorbei' | 'leer' | 'wenigerAlsZugesagt';
export type TafelErgebnis = { ok: true; serie: string; neu: boolean } | { ok: false; fehler: TafelFehler; speise?: Speise };

/** Ohne Ende im Termin steht die Tafel drei Stunden */
const OHNE_ENDE = 3 * 3_600_000;

/** Name der Speise in allen Sprachen; steht als Titel in der Zeile, damit Datenexport und Mail ohne Sonderweg stimmen */
export const speisenTitel = (s: Speise): Mehrsprachig => ({
  de: texte.de.tafel.speise[s],
  tr: texte.tr.tafel.speise[s],
  en: texte.en.tafel.speise[s],
});

/**
 * Wann die nächste Tafel eines Termins steht. Bei einem ganztägigen Termin gilt Mittag als Beginn: Nur daran hängt, bis wann man
 * zusagen kann, gezeigt wird dann bloß der Tag.
 */
export function tafelzeit(t: Termin, jetzt: Date): DienstTag | null {
  const naechstes = naechstesVorkommen(t, jetzt);
  if (!naechstes) return null;
  const datum = berlinerDatum(naechstes.beginn);
  if (t.ganztaegig) return zeitraum(datum, '12:00', '18:00');
  const { beginn, ende } = naechstes;
  return { datum, beginn, ende: ende && ende > beginn ? ende : new Date(beginn.getTime() + OHNE_ENDE) };
}

/** Das Ende, das im Termin steht. `null`: Keins eingetragen, die Zeile der Speise trägt dann nur ein technisches, das niemand sehen soll. */
export const gezeigtesEnde = (t: Pick<Termin, 'beginn' | 'ende'>, ende: Date): Date | null => (t.ende && t.ende > t.beginn ? ende : null);

/** Die Zeilen, die zur Tafel an diesem Tag gehören. Findet der Termin nur einmal statt, gehören alle dazu, auch nach einem Umzug. */
export const zumTag = <T extends { beginn: Date }>(zeilen: readonly T[], t: Pick<Termin, 'wiederholung'>, datum: string): T[] =>
  zeilen.filter((z) => !t.wiederholung || berlinerDatum(z.beginn) === datum);

async function sperreTermin(tx: Transaktion, id: string) {
  const [t] = await tx.select().from(v).where(eq(v.id, id)).for('update');
  return t ?? null;
}
const sperreSpeisen = (tx: Transaktion, veranstaltungId: string): Promise<Zeile[]> =>
  tx
    .select()
    .from(d)
    .where(and(eq(d.veranstaltungId, veranstaltungId), inArray(d.symbol, [...SPEISEN])))
    .orderBy(asc(d.beginn), asc(d.id))
    .for('update');

/** Decken oder umdecken. Kein Teller verschwindet, den schon jemand übernommen hat; scheitert eine Speise, bleibt alles, wie es war. */
export async function deckeTafel(
  tx: Transaktion,
  eingabe: { veranstaltungId: string; gedeck: Deckplan; hinweis: Mehrsprachig | null; neueSerie: string; benutzerId: string },
  jetzt = new Date(),
): Promise<TafelErgebnis> {
  const t = await sperreTermin(tx, eingabe.veranstaltungId);
  if (!t || t.imPapierkorbSeit || t.status !== 'veroeffentlicht') return { ok: false, fehler: 'nichtGefunden' };
  const zeit = tafelzeit(t, jetzt);
  if (!zeit) return { ok: false, fehler: 'vorbei' };
  const da = zumTag(await sperreSpeisen(tx, t.id), t, zeit.datum);
  const je = new Map(da.map((z) => [z.symbol, z]));
  const zusagen = da.length
    ? await zusagenVon(
        tx,
        da.map((z) => z.id),
      )
    : new Map<string, number>();

  const { gedeck } = eingabe;
  if (SPEISEN.every((s) => gedeck[s].teller === 0)) return { ok: false, fehler: 'leer' };
  for (const s of SPEISEN) {
    const z = je.get(s);
    const { teller, ohneKonto } = gedeck[s];
    if ((z ? (zusagen.get(z.id) ?? 0) : 0) + ohneKonto > Math.min(teller, HOECHSTENS_TELLER))
      return { ok: false, fehler: 'wenigerAlsZugesagt', speise: s };
  }

  const serie = da[0]?.serie ?? eingabe.neueSerie;
  const abgesagtAm = da[0]?.abgesagtAm ?? null;
  for (const s of SPEISEN) {
    const z = je.get(s);
    const { teller, ohneKonto } = gedeck[s];
    if (!teller) {
      if (z) await tx.delete(d).where(eq(d.id, z.id));
      continue;
    }
    const werte = { plaetze: teller, ohneKonto, beschreibung: eingabe.hinweis, serie, beginn: zeit.beginn, ende: zeit.ende };
    if (z) await tx.update(d).set(werte).where(eq(d.id, z.id));
    else
      await tx.insert(d).values({
        ...werte,
        titel: speisenTitel(s),
        symbol: s,
        status: 'veroeffentlicht',
        veranstaltungId: t.id,
        abgesagtAm,
        erstelltVon: eingabe.benutzerId,
      });
  }
  return { ok: true, serie, neu: !da.length };
}

/** Die Tafel fällt aus oder findet doch statt. Die Zusagen bleiben; wer zugesagt hat, bekommt einmal Bescheid. */
export async function setzeTafelAusfall(
  tx: Transaktion,
  veranstaltungId: string,
  faelltAus: boolean,
  jetzt = new Date(),
): Promise<{ geaendert: boolean; betroffen: number }> {
  if (!(await sperreTermin(tx, veranstaltungId))) return { geaendert: false, betroffen: 0 };
  const treffer = (await sperreSpeisen(tx, veranstaltungId)).filter((z) => z.beginn > jetzt && Boolean(z.abgesagtAm) !== faelltAus);
  if (!treffer.length) return { geaendert: false, betroffen: 0 };
  const ids = treffer.map((z) => z.id);
  await tx
    .update(d)
    .set({ abgesagtAm: faelltAus ? jetzt : null })
    .where(inArray(d.id, ids));
  return { geaendert: true, betroffen: await sageBescheid(tx, ids) };
}

/**
 * Nach dem Speichern einer Veranstaltung: Die kommenden Tafeln ziehen auf die neue Zeit mit. Bei einer Serie behält jede ihren Tag und
 * nimmt nur die Uhrzeit. Bescheid bekommt, wer zugesagt hat, und nur, wenn sich Tag oder Beginn ändern.
 */
export async function zieheTafelNach(tx: Transaktion, veranstaltungId: string, jetzt = new Date()): Promise<number> {
  const zeilen = await tx
    .select({ id: d.id })
    .from(d)
    .where(and(eq(d.veranstaltungId, veranstaltungId), inArray(d.symbol, [...SPEISEN]), gt(d.beginn, jetzt)))
    .limit(1);
  if (!zeilen.length) return 0;
  const t = await sperreTermin(tx, veranstaltungId);
  const zeit = t && tafelzeit(t, jetzt);
  if (!t || !zeit) return 0;
  const dauer = zeit.ende.getTime() - zeit.beginn.getTime();
  const verlegt: string[] = [];
  for (const z of (await sperreSpeisen(tx, veranstaltungId)).filter((x) => x.beginn > jetzt)) {
    const beginn = t.wiederholung
      ? zeitraum(berlinerDatum(z.beginn), uhrzeitBerlin(zeit.beginn), uhrzeitBerlin(zeit.ende)).beginn
      : zeit.beginn;
    const ende = new Date(beginn.getTime() + dauer);
    if (beginn.getTime() === z.beginn.getTime() && ende.getTime() === z.ende.getTime()) continue;
    if (beginn.getTime() !== z.beginn.getTime() && !z.abgesagtAm) verlegt.push(z.id);
    await tx.update(d).set({ beginn, ende }).where(eq(d.id, z.id));
  }
  return sageBescheid(tx, verlegt);
}
