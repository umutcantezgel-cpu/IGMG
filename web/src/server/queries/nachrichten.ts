import 'server-only';
import { and, desc, eq, isNull, lte, ne } from 'drizzle-orm';
import { cacheLife, cacheTag } from 'next/cache';
import { TAG } from '@/lib/cache/tags';
import { db, schema } from '@/lib/db';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import type { Mehrsprachig, MehrsprachigRich } from '@/lib/db/schema/typen';
import { bildIdsAus, ladeBilder, type BildDaten, type BildKarte } from '@/lib/medien/bild';

export type NachrichtDaten = {
  id: string;
  slug: string;
  titel: Mehrsprachig;
  kurztext: Mehrsprachig | null;
  inhalt: MehrsprachigRich | null;
  kategorie: (typeof schema.nachrichtKategorieEnum.enumValues)[number];
  wichtig: boolean;
  empfohlen: boolean;
  lesezeit: number | null;
  veroeffentlichtAm: string;
  istBeispiel: boolean;
  organisation: 'at' | 'kt' | 'gt' | 'kgt' | null;
  schlagwoerter: Mehrsprachig[];
  /** Titelbild aus der Mediathek (C11b); null = Platzhalter */
  bild: BildDaten | null;
};

/** Detailseite: zusätzlich die Bilder der Bildknoten im Text (alle Sprachen), nach Medien-ID. */
export type NachrichtDetail = NachrichtDaten & { textBilder: BildKarte };

function zuDaten(n: typeof schema.nachricht.$inferSelect, bilder: BildKarte): NachrichtDaten {
  return {
    id: n.id,
    slug: n.slug,
    titel: n.titel,
    kurztext: n.kurztext,
    inhalt: n.inhalt,
    kategorie: n.kategorie,
    wichtig: n.wichtig,
    empfohlen: n.empfohlen,
    lesezeit: n.lesezeit,
    veroeffentlichtAm: (n.veroeffentlichtAm ?? n.erstelltAm).toISOString(),
    istBeispiel: n.istBeispiel,
    organisation: n.organisation,
    schlagwoerter: n.schlagwoerter,
    bild: (n.bildId && bilder[n.bildId]) || null,
  };
}

/** Zeilen → Daten mit Titelbildern (eine Abfrage für alle). Aufrufer setzen `cacheTag(TAG.medien)`. */
async function mitBildern(zeilen: (typeof schema.nachricht.$inferSelect)[]): Promise<NachrichtDaten[]> {
  const bilder = await ladeBilder(zeilen.map((z) => z.bildId));
  return zeilen.map((z) => zuDaten(z, bilder));
}

/**
 * Öffentlich sichtbar: veröffentlicht, nicht im Papierkorb, Veröffentlichungsdatum erreicht – für Listen, Teaser,
 * Detailseite und Slugs gleich (Tor A SP-A-08: geplante Beiträge nicht vorab per Adresse abrufbar).
 */
function sichtbarInListen() {
  return and(
    eq(schema.nachricht.status, 'veroeffentlicht'),
    isNull(schema.nachricht.imPapierkorbSeit),
    lte(schema.nachricht.veroeffentlichtAm, new Date()),
  );
}

/** Veröffentlichte Nachrichten, neueste zuerst. Geplante Beiträge (Datum in der Zukunft) erscheinen erst ab ihrem Datum. */
export async function ladeNachrichten(): Promise<NachrichtDaten[]> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.nachrichten, TAG.medien);
  // Beispielmodus ohne Datenbank (ADR 0019): nie abstürzen – die Seiten zeigen dann keine Beiträge
  if (!datenbankVerfuegbar()) return [];
  const zeilen = await db.select().from(schema.nachricht).where(sichtbarInListen()).orderBy(desc(schema.nachricht.veroeffentlichtAm));
  return mitBildern(zeilen);
}

/** Wie lange „empfohlen“ einen Beitrag zum Aufmacher der Startseite macht (Sichtabnahme Z-04, ST-1). */
export const EMPFEHLUNG_FRIST_TAGE = 30;

/**
 * Aufmacher der Startseite: der neueste empfohlene Beitrag, dessen Veröffentlichung höchstens `fristTage` vor `heute`
 * liegt; sonst der neueste Beitrag. So bleibt keine alte Empfehlung über Monate oben stehen (ST-1). `nachrichten` ist
 * nach Datum absteigend sortiert (`ladeNachrichten`), `heute` der Kalendertag „JJJJ-MM-TT“ in Europe/Berlin
 * (`heuteBerlin`, gecacht – im Vorrendern keine laufende Uhr). Reine Funktion.
 */
export function waehleAufmacher<T extends Pick<NachrichtDaten, 'empfohlen' | 'veroeffentlichtAm'>>(
  nachrichten: readonly T[],
  heute: string,
  fristTage: number = EMPFEHLUNG_FRIST_TAGE,
): T | undefined {
  const grenze = Date.parse(`${heute}T00:00:00Z`) - fristTage * 24 * 60 * 60 * 1000;
  return nachrichten.find((n) => n.empfohlen && Date.parse(n.veroeffentlichtAm) >= grenze) ?? nachrichten[0];
}

/** So lange gilt ein Beitrag auf der Startseite als Neuigkeit (Welle 21, A2). */
export const NEUIGKEIT_FRIST_MONATE = 12;

/** Beiträge der letzten zwölf Monate bis `heute` („JJJJ-MM-TT“); ältere stehen weiter unter /nachrichten. Reine Funktion. */
export function nurFrische<T extends Pick<NachrichtDaten, 'veroeffentlichtAm'>>(
  nachrichten: readonly T[],
  heute: string,
  monate: number = NEUIGKEIT_FRIST_MONATE,
): T[] {
  const grenze = new Date(`${heute}T00:00:00Z`);
  grenze.setUTCMonth(grenze.getUTCMonth() - monate);
  return nachrichten.filter((n) => Date.parse(n.veroeffentlichtAm) >= grenze.getTime());
}

/** „Eröffnung der neuen Fatih-Moschee“, „Fatih-Moschee Wetzlar feierlich eröffnet“ */
const EROEFFNUNG = [
  /(?:eröffnung|einweihung)\s+(?:(?:der|unserer|neuen)\s+)*(?:fatih-)?moschee(?![\p{L}-])/iu,
  /moschee\s+(?:(?:wetzlar|ist|wird|wurde|feierlich|offiziell)\s+)*(?:eröffnet|eingeweiht)\s*[.!]?$/iu,
];

/**
 * Meldet der Beitrag die Eröffnung der Moschee selbst? Steht sie schon als eigener Abschnitt da, lassen die Neuigkeiten sie aus. Was
 * die Moschee eröffnet („Fatih-Moschee eröffnet Jugendraum“, „Eröffnung der Moschee-Bibliothek“), bleibt eine Neuigkeit.
 */
export function istEroeffnung(n: Pick<NachrichtDaten, 'titel'>): boolean {
  const titel = n.titel.de?.trim() ?? '';
  return EROEFFNUNG.some((muster) => muster.test(titel));
}

export async function ladeNachricht(slug: string): Promise<NachrichtDetail | null> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.nachrichten, TAG.medien);
  // Beispielmodus ohne Datenbank (ADR 0019): nie abstürzen – leer bzw. Standardwerte, die Seite antwortet mit 404
  if (!datenbankVerfuegbar()) return null;
  const [z] = await db
    .select()
    .from(schema.nachricht)
    .where(and(sichtbarInListen(), eq(schema.nachricht.slug, slug)))
    .limit(1);
  if (!z) return null;
  cacheTag(TAG.nachricht(z.id));
  const bilder = await ladeBilder([z.bildId, ...bildIdsAus(z.inhalt)]);
  return { ...zuDaten(z, bilder), textBilder: bilder };
}

/** Slugs für generateStaticParams: dieselbe Auswahl wie ladeNachricht. */
export async function ladeNachrichtenSlugs(): Promise<string[]> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.nachrichten);
  const zeilen = await db.select({ slug: schema.nachricht.slug }).from(schema.nachricht).where(sichtbarInListen());
  return zeilen.map((z) => z.slug);
}

/** Slugs mit Änderungszeitpunkt für die Sitemap (lastModified, ADR 0049): dieselbe Auswahl wie ladeNachricht. */
export async function ladeNachrichtenStaende(): Promise<{ slug: string; aktualisiertAm: string }[]> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.nachrichten);
  // Beispielmodus ohne Datenbank (ADR 0019): nie abstürzen – die Sitemap nennt dann keine Beiträge
  if (!datenbankVerfuegbar()) return [];
  const zeilen = await db
    .select({ slug: schema.nachricht.slug, aktualisiertAm: schema.nachricht.aktualisiertAm })
    .from(schema.nachricht)
    .where(sichtbarInListen());
  return zeilen.map((z) => ({ slug: z.slug, aktualisiertAm: z.aktualisiertAm.toISOString() }));
}

/** Weitere sichtbare Beiträge derselben Kategorie, neueste zuerst, ohne den angegebenen Beitrag (Detailseite). */
export async function ladeAehnlicheNachrichten(
  kategorie: NachrichtDaten['kategorie'],
  ohneId: string,
  anzahl = 3,
): Promise<NachrichtDaten[]> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.nachrichten, TAG.medien);
  const zeilen = await db
    .select()
    .from(schema.nachricht)
    .where(and(sichtbarInListen(), eq(schema.nachricht.kategorie, kategorie), ne(schema.nachricht.id, ohneId)))
    .orderBy(desc(schema.nachricht.veroeffentlichtAm))
    .limit(anzahl);
  return mitBildern(zeilen);
}
