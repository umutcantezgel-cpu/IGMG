import 'server-only';
import { and, desc, eq, isNotNull, isNull, like, or, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { z } from 'zod';
import { db, schema } from '@/lib/db';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import { MEDIUM_FREI } from '@/lib/medien/bild';

/**
 * Verwaltung „Medien“ (C11, V11, ADR 0007). Ohne Cache. Verwendung: Bild-Spalten von Veranstaltungen, Neuigkeiten und
 * Kursen, Bildknoten (`mediumId`) im Rich-Text von Neuigkeiten und Veranstaltungen, Bausteine freier Seiten, Aussprache im
 * Elif-Ba und Vereinbarungen – ein genutztes Medium wird nie gelöscht. Vertrauliche Medien (unterschriebene Vereinbarungen)
 * gibt es für die Mediathek nicht: weder in der Liste noch einzeln noch zum Ändern oder Löschen.
 */
const m = schema.medium;

export const medienFilter = z.object({
  ansicht: z.enum(['aktiv', 'papierkorb']).catch('aktiv').default('aktiv'),
  art: z.enum(['bilder', 'pdf']).optional().catch(undefined),
});

export type MediumZeile = typeof m.$inferSelect;

export async function ladeMedien(filter: z.infer<typeof medienFilter>): Promise<MediumZeile[]> {
  return db
    .select()
    .from(m)
    .where(
      and(
        eq(m.vertraulich, false),
        filter.ansicht === 'papierkorb' ? isNotNull(m.imPapierkorbSeit) : isNull(m.imPapierkorbSeit),
        filter.art === 'pdf' ? eq(m.typ, 'application/pdf') : filter.art === 'bilder' ? like(m.typ, 'image/%') : undefined,
      ),
    )
    .orderBy(desc(m.erstelltAm))
    .limit(500);
}

export async function ladeMedium(id: string): Promise<MediumZeile | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [z0] = await db
    .select()
    .from(m)
    .where(and(eq(m.id, id), eq(m.vertraulich, false)))
    .limit(1);
  return z0 ?? null;
}

/** Für die Auslieferung, auch vertrauliche und solche im Papierkorb: Die Route entscheidet, was sie herausgibt. */
export async function ladeMediumNachSchluessel(schluessel: string): Promise<MediumZeile | null> {
  // Beispielmodus ohne Datenbank (ADR 0019): unbekannt statt Absturz – die Route antwortet mit 404
  if (!datenbankVerfuegbar()) return null;
  const [z0] = await db.select().from(m).where(eq(m.schluessel, schluessel)).limit(1);
  return z0 ?? null;
}

export type Verwendung = {
  art: 'veranstaltung' | 'nachricht' | 'kurs' | 'seite' | 'aussprache' | 'vereinbarung';
  id: string;
  /** Bei Aussprache und Vereinbarung nur die Kennung, nie ein Name */
  titel: string;
};

/**
 * Bildknoten im Rich-Text (alle Sprachen, jede Tiefe) mit dieser Medien-ID. Strukturell über JSONPath statt Textsuche
 * (Tor B/C SP-C2 B1: `jsonb::text` schreibt `"mediumId": "…"` mit Leerzeichen, ein LIKE ohne fand nie etwas).
 */
const imRichText = (spalte: AnyPgColumn, id: string) =>
  sql`jsonb_path_exists(coalesce(${spalte}, '{}'::jsonb), '$.** ? (@.type == "image" && @.attrs.mediumId == $id)', jsonb_build_object('id', ${id}::text))`;

/**
 * Wo wird das Medium genutzt? Muss jeden Fremdschlüssel mit `restrict` auf `medium` kennen, sonst scheitert das Löschen in der
 * Datenbank und mit ihm der tägliche Löschlauf.
 */
export async function verwendungVon(id: string): Promise<Verwendung[]> {
  const v = schema.veranstaltung;
  const n = schema.nachricht;
  const k = schema.kurs;
  const s = schema.seite;
  const ea = schema.elifbeAudio;
  const r = schema.quranRezitation;
  const sp = schema.lernappSprecher;
  const [va, na, ku, se, au, re, spr] = await Promise.all([
    db
      .select({ id: v.id, titel: v.titel })
      .from(v)
      .where(or(eq(v.bildId, id), imRichText(v.beschreibung, id))),
    db
      .select({ id: n.id, titel: n.titel })
      .from(n)
      .where(or(eq(n.bildId, id), imRichText(n.inhalt, id))),
    db.select({ id: k.id, titel: k.titel }).from(k).where(eq(k.bildId, id)),
    // Bild, Galerie, Download und Bildknoten im Text der Bausteine tragen alle `mediumId`
    db
      .select({ id: s.id, titel: s.titel })
      .from(s)
      .where(sql`jsonb_path_exists(${s.bloecke}, '$.** ? (@.mediumId == $id)', jsonb_build_object('id', ${id}::text))`),
    db
      .select({ id: ea.schluessel, vereinbarung: ea.vereinbarungMediumId })
      .from(ea)
      .where(or(eq(ea.mediumId, id), eq(ea.vereinbarungMediumId, id))),
    db.select({ id: r.id }).from(r).where(eq(r.vereinbarungMediumId, id)),
    db.select({ id: sp.id }).from(sp).where(eq(sp.vereinbarungMediumId, id)),
  ]);
  return [
    ...va.map((z0) => ({ art: 'veranstaltung' as const, id: z0.id, titel: z0.titel.de })),
    ...na.map((z0) => ({ art: 'nachricht' as const, id: z0.id, titel: z0.titel.de })),
    ...ku.map((z0) => ({ art: 'kurs' as const, id: z0.id, titel: z0.titel.de })),
    ...se.map((z0) => ({ art: 'seite' as const, id: z0.id, titel: z0.titel.de })),
    ...au.map((z0) => ({ art: z0.vereinbarung === id ? ('vereinbarung' as const) : ('aussprache' as const), id: z0.id, titel: z0.id })),
    ...[...re, ...spr].map((z0) => ({ art: 'vereinbarung' as const, id: z0.id, titel: z0.id })),
  ];
}

/** Steht das Medium in einem Inhalt der Website? Dann kann es keine (vertrauliche) Vereinbarung werden. */
export async function inInhaltenVerwendet(id: string): Promise<boolean> {
  return (await verwendungVon(id)).some((v) => v.art !== 'vereinbarung');
}

/**
 * Vereinbarung einer Sprecherin oder eines Sprechers der Lern-App, die im Audio-Studio beendet wurde (im Papierkorb, weiter
 * verknüpft)? Erneutes Hochladen darf sie nicht nebenbei wieder gelten lassen.
 */
export async function vereinbarungBeendet(id: string): Promise<boolean> {
  const sp = schema.lernappSprecher;
  const [z0] = await db
    .select({ id: sp.id })
    .from(sp)
    .innerJoin(m, eq(m.id, sp.vereinbarungMediumId))
    .where(and(eq(m.id, id), isNotNull(m.imPapierkorbSeit)))
    .limit(1);
  return Boolean(z0);
}

/** Eintrag der Bildauswahl (C11b): nur Bilder außerhalb des Papierkorbs, neueste zuerst. */
export type BildWahl = { id: string; url: string; alt: string; breite: number; hoehe: number; dateiname: string | null };

/**
 * Bilder für die Auswahl in Formularen (Titelbild, Bild im Text). Die Formularseite lädt die Liste und gibt sie dem
 * Formular mit – keine eigene Schnittstelle. Höchstens 300 Einträge (älteste fallen weg; Hinweis im Dialog).
 */
export const BILDWAHL_GRENZE = 300;
export async function ladeBildAuswahl(): Promise<BildWahl[]> {
  const zeilen = await db
    .select({ id: m.id, schluessel: m.schluessel, alt: m.alt, breite: m.breite, hoehe: m.hoehe, dateiname: m.dateiname })
    .from(m)
    .where(and(MEDIUM_FREI, like(m.typ, 'image/%'), isNotNull(m.breite), isNotNull(m.hoehe)))
    .orderBy(desc(m.erstelltAm))
    .limit(BILDWAHL_GRENZE);
  return zeilen.map((z) => ({
    id: z.id,
    url: `/medien/${z.schluessel}`,
    alt: z.alt.de,
    breite: z.breite!,
    hoehe: z.hoehe!,
    dateiname: z.dateiname,
  }));
}
