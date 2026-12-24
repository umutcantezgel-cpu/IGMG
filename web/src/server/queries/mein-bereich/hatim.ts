import 'server-only';
import { and, asc, eq, gt, inArray, or, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import type { CuzStand } from '@/lib/hatim/dienst';
import { zeichenFuer } from '@/lib/hatim/steinzeichen';

/**
 * Hatims für „Mein Bereich“: jeder Cüz mit seinem Stand und ob er mir gehört. Wer die übrigen liest, verlässt die Datenbank hier
 * nicht, auch nicht als Kennung. Die Benutzerkennung kommt immer aus der Sitzung.
 */
const h = schema.hatim;
const c = schema.hatimTeil;

/** So lange steht eine vollendete Hatim noch da, wenn ich mitgelesen habe */
const NACHKLANG = 30 * 86_400_000;

export type MeineHatim = {
  id: string;
  titel: Mehrsprachig;
  beginn: string;
  ziel: string | null;
  offen: boolean;
  /** Stand von Cüz 1 bis 30 */
  teile: CuzStand[];
  /** Eigene Cüz, die ich noch lese, in der Reihenfolge der Übernahme */
  eigene: number[];
  /** Eigene Cüz, die ich gelesen habe */
  geschafft: number[];
  /** Nummer meines Zeichens in dieser Hatim (`steinzeichen.ts`) */
  zeichen: number;
};

/** Laufende Hatims (die mit eigenen Cüz zuerst), danach die zuletzt vollendeten, bei denen ich dabei war. */
export async function ladeMeineHatims(benutzerId: string, jetzt: Date): Promise<MeineHatim[]> {
  const mitgelesen = db
    .select({ id: c.hatimId })
    .from(c)
    .where(and(eq(c.benutzerId, benutzerId), gt(c.gelesenAm, new Date(jetzt.getTime() - NACHKLANG))));
  const zeilen = await db
    .select({
      id: h.id,
      titel: h.titel,
      beginn: h.beginn,
      ziel: h.ziel,
      status: h.status,
      cuz: c.cuz,
      gelesen: sql<boolean>`${c.gelesenAm} is not null`,
      vergeben: sql<boolean>`${c.benutzerId} is not null`,
      eigen: sql<boolean>`${c.benutzerId} is not distinct from ${benutzerId}`,
      seit: c.vergebenAm,
    })
    .from(h)
    .innerJoin(c, eq(c.hatimId, h.id))
    .where(
      and(eq(h.oeffentlich, 'veroeffentlicht'), or(eq(h.status, 'offen'), and(eq(h.status, 'abgeschlossen'), inArray(h.id, mitgelesen)))),
    )
    .orderBy(sql`${h.beginn} desc`, asc(h.id), asc(c.cuz));

  const hatims = [...Map.groupBy(zeilen, (z) => z.id).values()].map((teile): MeineHatim => {
    const [{ id, titel, beginn, ziel, status }] = teile as [(typeof teile)[number]];
    const meine = teile.filter((z) => z.eigen);
    return {
      id,
      titel,
      beginn,
      ziel,
      offen: status === 'offen',
      teile: teile.map((z) => (z.gelesen ? 'gelesen' : z.vergeben ? 'vergeben' : 'frei')),
      eigene: meine
        .filter((z) => !z.gelesen)
        .sort((a, b) => Number(a.seit) - Number(b.seit))
        .map((z) => z.cuz),
      geschafft: meine.filter((z) => z.gelesen).map((z) => z.cuz),
      zeichen: zeichenFuer(benutzerId, id),
    };
  });
  const rang = (x: MeineHatim) => (x.offen ? (x.eigene.length + x.geschafft.length ? 0 : 1) : 2);
  return hatims.sort((a, b) => rang(a) - rang(b));
}
