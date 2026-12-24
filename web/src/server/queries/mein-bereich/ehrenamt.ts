import 'server-only';
import { and, asc, eq, gt, inArray, isNull, lt, notInArray, or, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { type DienstSymbol, istSpeise, type Speise, SPEISEN, symbolAus } from '@/lib/ehrenamt/symbole';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';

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
        notInArray(d.symbol, [...SPEISEN]),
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

export type Tafel = {
  /** Kennung für Anker und Schlüssel: Veranstaltung und Tag */
  schluessel: string;
  datum: string;
  termin: Pick<typeof v.$inferSelect, 'slug' | 'titel' | 'ort' | 'ganztaegig'>;
  /** Uhrzeit der Veranstaltung; bei einem ganztägigen Termin nur technisch und nie zu zeigen */
  beginn: Date;
  ende: Date;
  /** freier Satz der Gemeinde */
  hinweis: Mehrsprachig | null;
  faelltAus: boolean;
  gedecke: { id: string; speise: Speise; teller: number; andere: number; dabei: boolean }[];
};

/** So weit im Voraus steht eine Tafel; vor einem Fest fragt man früher als vor dem Teedienst */
const TAFEL_TAGE = 60;

/**
 * Kommende Tafeln, die nächste zuerst. Wie an der Wand nur Zahlen und die eigene Zusage. Fällt eine aus oder läuft sie schon, sieht
 * sie nur, wer etwas mitbringt.
 */
export async function ladeTafelnFuer(benutzerId: string, jetzt: Date): Promise<Tafel[]> {
  const zeilen = await db
    .select({ dienst: d, zusagen, ich: eigene(benutzerId), termin: { slug: v.slug, titel: v.titel, ort: v.ort, ganztaegig: v.ganztaegig } })
    .from(d)
    .innerJoin(v, and(eq(v.id, d.veranstaltungId), eq(v.status, 'veroeffentlicht'), isNull(v.imPapierkorbSeit)))
    .where(
      and(
        eq(d.status, 'veroeffentlicht'),
        inArray(d.symbol, [...SPEISEN]),
        gt(d.ende, jetzt),
        lt(d.beginn, new Date(jetzt.getTime() + TAFEL_TAGE * 86_400_000)),
      ),
    )
    .orderBy(asc(d.beginn), asc(d.id));
  const tafeln = Map.groupBy(zeilen, (z) => `${z.dienst.veranstaltungId}-${berlinerDatum(z.dienst.beginn)}`);
  return [...tafeln].flatMap(([schluessel, liste]) => {
    const { dienst: z, termin } = liste[0]!;
    const faelltAus = z.abgesagtAm !== null;
    if ((faelltAus || z.beginn <= jetzt) && !liste.some((x) => x.ich)) return [];
    return {
      schluessel,
      datum: berlinerDatum(z.beginn),
      termin,
      beginn: z.beginn,
      ende: z.ende,
      hinweis: z.beschreibung,
      faelltAus,
      gedecke: liste
        .flatMap(({ dienst: x, zusagen: n, ich }) =>
          istSpeise(x.symbol)
            ? [
                {
                  id: x.id,
                  speise: x.symbol,
                  teller: x.plaetze,
                  andere: Math.min(x.plaetze - Number(ich), n + x.ohneKonto - Number(ich)),
                  dabei: ich,
                },
              ]
            : [],
        )
        .sort((x, y) => SPEISEN.indexOf(x.speise) - SPEISEN.indexOf(y.speise)),
    };
  });
}

/**
 * Eigene Zusagen für „Was ansteht“, ohne ausgefallene; Speisen heißen nach dem, was man mitbringt. `mitEnde`: Der Termin der Speise hat
 * ein Ende; sonst ist das der Zeile technisch und bleibt ungezeigt.
 */
export async function ladeEigeneDienste(benutzerId: string, ab: Date) {
  return db
    .select({
      id: d.id,
      titel: d.titel,
      symbol: d.symbol,
      beginn: d.beginn,
      ende: d.ende,
      terminId: v.id,
      ganztaegig: v.ganztaegig,
      mitEnde: sql<boolean>`coalesce(${v.ende} > ${v.beginn}, false)`,
    })
    .from(d)
    .leftJoin(v, eq(v.id, d.veranstaltungId))
    .where(and(eq(d.status, 'veroeffentlicht'), isNull(d.abgesagtAm), gt(d.ende, ab), eigene(benutzerId)))
    .orderBy(asc(d.beginn), asc(d.id))
    .limit(12);
}
