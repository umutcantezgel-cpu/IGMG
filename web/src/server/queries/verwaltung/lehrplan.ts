import 'server-only';
import { createHash } from 'node:crypto';
import { and, asc, count, eq, gte, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/lib/db';
import { PLAN_GRENZEN } from '@/lib/lernen/plan';
import { tagPlus } from '@/lib/lernen/termine';
import { KURSARTEN, type Kursart } from '@/lib/lernen/verwaltung';
import type { Mehrsprachig } from '@/lib/db/schema/typen';

/**
 * Lehrplan (H-L03): Stufen je Kursart in ihrer Reihenfolge, mit der Zahl erfasster Fortschritte (nur Zähler, keine
 * Personendaten). Inhalte verfassen Lehrkräfte; Platzhalter bleiben in eckigen Klammern (ADR 0030).
 */
export type StufenZeile = { id: string; reihenfolge: number; titel: Mehrsprachig; beschreibung: Mehrsprachig | null; fortschritte: number };

export async function ladeLehrplan(): Promise<Record<Kursart, StufenZeile[]>> {
  const stufen = await db
    .select()
    .from(schema.lehrplanStufe)
    .orderBy(asc(schema.lehrplanStufe.kursart), asc(schema.lehrplanStufe.reihenfolge));
  const ids = stufen.map((s) => s.id);
  const zaehler = ids.length
    ? await db
        .select({ stufeId: schema.lernfortschritt.stufeId, anzahl: count() })
        .from(schema.lernfortschritt)
        .where(inArray(schema.lernfortschritt.stufeId, ids))
        .groupBy(schema.lernfortschritt.stufeId)
    : [];
  const n = new Map(zaehler.map((z) => [z.stufeId, z.anzahl]));
  const ergebnis = Object.fromEntries(KURSARTEN.map((k) => [k, [] as StufenZeile[]])) as Record<Kursart, StufenZeile[]>;
  for (const s of stufen)
    ergebnis[s.kursart].push({
      id: s.id,
      reihenfolge: s.reihenfolge,
      titel: s.titel,
      beschreibung: s.beschreibung,
      fortschritte: n.get(s.id) ?? 0,
    });
  return ergebnis;
}

export async function ladeStufenDerKursart(kursart: Kursart) {
  return db
    .select({ id: schema.lehrplanStufe.id, reihenfolge: schema.lehrplanStufe.reihenfolge })
    .from(schema.lehrplanStufe)
    .where(eq(schema.lehrplanStufe.kursart, kursart))
    .orderBy(asc(schema.lehrplanStufe.reihenfolge));
}

/**
 * Lehrplan-Planer (ADR 0054): aktive Gruppen zur Auswahl mit Kursart, Schuljahr, Zahl der künftigen (nicht
 * ausgefallenen) Termine und dem Stand „x von y Stufen eingeplant“ (nur Zähler, keine Personendaten).
 */
export type PlanerGruppe = {
  id: string;
  name: Mehrsprachig;
  kursart: Kursart | null;
  schuljahr: string | null;
  termineKuenftig: number;
  stufen: number;
  eingeplant: number;
};

export async function ladePlanerGruppen(heute: string): Promise<PlanerGruppe[]> {
  const gruppen = await db
    .select({ id: schema.gruppe.id, name: schema.gruppe.name, kursart: schema.gruppe.kursart, schuljahr: schema.gruppe.schuljahr })
    .from(schema.gruppe)
    .where(eq(schema.gruppe.status, 'aktiv'))
    .orderBy(asc(sql`${schema.gruppe.name}->>'de'`));
  const ids = gruppen.map((g) => g.id);
  if (!ids.length) return [];
  const t = schema.unterrichtstermin;
  const [stufen, termine, eingeplant] = await Promise.all([
    db.select({ kursart: schema.lehrplanStufe.kursart, anzahl: count() }).from(schema.lehrplanStufe).groupBy(schema.lehrplanStufe.kursart),
    db
      .select({ gruppeId: t.gruppeId, anzahl: count() })
      .from(t)
      .where(and(inArray(t.gruppeId, ids), gte(t.datum, heute), eq(t.ausgefallen, false)))
      .groupBy(t.gruppeId),
    // Verschiedene eingeplante Stufen der Kursart der Gruppe (Einträge einer früheren Kursart zählen nicht)
    db
      .select({ gruppeId: t.gruppeId, anzahl: sql<number>`count(distinct ${schema.unterrichtsplan.stufeId})::int` })
      .from(schema.unterrichtsplan)
      .innerJoin(t, eq(t.id, schema.unterrichtsplan.terminId))
      .innerJoin(schema.gruppe, eq(schema.gruppe.id, t.gruppeId))
      .innerJoin(
        schema.lehrplanStufe,
        and(eq(schema.lehrplanStufe.id, schema.unterrichtsplan.stufeId), eq(schema.lehrplanStufe.kursart, schema.gruppe.kursart)),
      )
      .where(inArray(t.gruppeId, ids))
      .groupBy(t.gruppeId),
  ]);
  const s = new Map(stufen.map((z) => [z.kursart, z.anzahl]));
  const k = new Map(termine.map((z) => [z.gruppeId, z.anzahl]));
  const e = new Map(eingeplant.map((z) => [z.gruppeId, Number(z.anzahl)]));
  return gruppen.map((g) => ({
    ...g,
    termineKuenftig: k.get(g.id) ?? 0,
    stufen: g.kursart ? (s.get(g.kursart) ?? 0) : 0,
    eingeplant: e.get(g.id) ?? 0,
  }));
}

export type PlanerTermin = {
  id: string;
  datum: string;
  beginn: string | null;
  ende: string | null;
  ausgefallen: boolean;
  thema: string | null;
  /** Eingeplante Stufen der Kursart der Gruppe in ihrer Reihenfolge. */
  stufen: string[];
};

export type PlanerDaten = {
  gruppe: {
    id: string;
    name: Mehrsprachig;
    kursart: Kursart | null;
    schuljahr: string | null;
    beginn: string | null;
    ende: string | null;
    status: 'aktiv' | 'archiviert';
  };
  stufen: { id: string; reihenfolge: number; titel: Mehrsprachig }[];
  termine: PlanerTermin[];
  /** Mehr als 400 Termine: gezeigt werden die ab 13 Wochen vor heute (höchstens 400). */
  gekuerzt: boolean;
  /** Einträge mit Stufen einer anderen Kursart (Kursart der Gruppe geändert): gehen beim nächsten Speichern weg. */
  fremd: number;
  /** Stand des Plans der gezeigten Termine ({@link planStand}); der Planer schickt ihn beim Speichern mit. */
  stand: string;
};

/** Eintrag in `unterrichtsplan`. */
export type PlanZeile = { terminId: string; stufeId: string; position: number };

/**
 * Stand des Plans (ADR 0054) für eine Menge von Terminen: SHA-256 über die sortierten Einträge (Termin, Stufe, Position
 * – auch Stufen einer früheren Kursart), das Thema je Termin (leer = kein Thema) und ob er ausfällt. Der Planer schickt
 * den Stand mit, auf dem seine Änderungen beruhen; `planSpeichern` rechnet ihn unter der Sperre der Gruppe aus der
 * Datenbank nach und speichert bei Abweichung nichts („veraltet“) – so überschreibt niemand unbemerkt einen inzwischen
 * gespeicherten Plan, und ein inzwischen abgesagter Termin (den der Planer noch als belegbar zeigt) führt zum Hinweis,
 * neu zu laden, statt in die Sackgasse „ausgefallen“.
 */
export function planStand(
  termine: readonly { id: string; thema: string | null; ausgefallen: boolean }[],
  zeilen: readonly PlanZeile[],
): string {
  const teile = [
    ...termine.map((t) => JSON.stringify(['t', t.id, t.thema ?? '', t.ausgefallen])),
    ...zeilen.map((z) => JSON.stringify(['p', z.terminId, z.stufeId, z.position])),
  ].sort();
  return createHash('sha256').update(teile.join('\n')).digest('hex');
}

/** Stand des Plans dieser Termine aus der Datenbank (in `planSpeichern` mit der Transaktion als `verbindung`). */
export async function ladePlanStand(terminIds: readonly string[], verbindung: Pick<typeof db, 'select'> = db): Promise<string> {
  if (!terminIds.length) return planStand([], []);
  const t = schema.unterrichtstermin;
  const p = schema.unterrichtsplan;
  const termine = await verbindung
    .select({ id: t.id, thema: t.thema, ausgefallen: t.ausgefallen })
    .from(t)
    .where(inArray(t.id, [...terminIds]));
  const zeilen = await verbindung
    .select({ terminId: p.terminId, stufeId: p.stufeId, position: p.position })
    .from(p)
    .where(inArray(p.terminId, [...terminIds]));
  return planStand(termine, zeilen);
}

/**
 * Plan einer Gruppe für den Planer: Stufen ihrer Kursart (Reihenfolge des Lehrplans), Termine ab Beginn der Gruppe in
 * Zeitleisten-Reihenfolge mit ausgefallenen Terminen und den eingeplanten Stufen. Unbekannte Gruppe → null.
 */
export async function ladePlan(gruppeId: string, heute: string): Promise<PlanerDaten | null> {
  if (!z.uuid().safeParse(gruppeId).success) return null;
  const [g] = await db
    .select({
      id: schema.gruppe.id,
      name: schema.gruppe.name,
      kursart: schema.gruppe.kursart,
      schuljahr: schema.gruppe.schuljahr,
      beginn: schema.gruppe.beginn,
      ende: schema.gruppe.ende,
      status: schema.gruppe.status,
    })
    .from(schema.gruppe)
    .where(eq(schema.gruppe.id, gruppeId));
  if (!g) return null;
  const t = schema.unterrichtstermin;
  const [stufen, alle] = await Promise.all([
    g.kursart
      ? db
          .select({ id: schema.lehrplanStufe.id, reihenfolge: schema.lehrplanStufe.reihenfolge, titel: schema.lehrplanStufe.titel })
          .from(schema.lehrplanStufe)
          .where(eq(schema.lehrplanStufe.kursart, g.kursart))
          .orderBy(asc(schema.lehrplanStufe.reihenfolge))
      : Promise.resolve([]),
    db
      .select({ id: t.id, datum: t.datum, beginn: t.beginn, ende: t.ende, ausgefallen: t.ausgefallen, thema: t.thema })
      .from(t)
      .where(and(eq(t.gruppeId, gruppeId), g.beginn ? gte(t.datum, g.beginn) : undefined))
      .orderBy(asc(t.datum), asc(t.beginn)),
  ]);
  const gekuerzt = alle.length > PLAN_GRENZEN.termine;
  const ab = tagPlus(heute, -91);
  const termine = gekuerzt ? alle.filter((x) => x.datum >= ab).slice(0, PLAN_GRENZEN.termine) : alle;
  const plan = termine.length
    ? await db
        .select({
          terminId: schema.unterrichtsplan.terminId,
          stufeId: schema.unterrichtsplan.stufeId,
          position: schema.unterrichtsplan.position,
        })
        .from(schema.unterrichtsplan)
        .where(
          inArray(
            schema.unterrichtsplan.terminId,
            termine.map((x) => x.id),
          ),
        )
        .orderBy(asc(schema.unterrichtsplan.terminId), asc(schema.unterrichtsplan.position))
    : [];
  const bekannt = new Set(stufen.map((s) => s.id));
  const jeTermin = new Map<string, string[]>();
  let fremd = 0;
  for (const p of plan) {
    if (!bekannt.has(p.stufeId)) {
      fremd++;
      continue;
    }
    jeTermin.set(p.terminId, [...(jeTermin.get(p.terminId) ?? []), p.stufeId]);
  }
  return {
    gruppe: g,
    stufen,
    termine: termine.map((x) => ({ ...x, stufen: jeTermin.get(x.id) ?? [] })),
    gekuerzt,
    fremd,
    stand: planStand(termine, plan),
  };
}
