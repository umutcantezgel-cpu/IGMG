'use server';

import { and, eq, inArray, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { protokolliere } from '@/lib/audit';
import { db, schema } from '@/lib/db';
import { funktionAn } from '@/lib/funktionen';
import { KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import { planAusFormular, planFehler, planSchema, type PlanFehler } from '@/lib/validierung/planer';
import { ladePlanStand, planStand } from '@/server/queries/verwaltung/lehrplan';

/**
 * Lehrplan-Planer (ADR 0054): speichert, welche Stufen in welchen Unterrichtsterminen einer Gruppe dran sind, und das
 * freie Thema je Termin. Reihenfolge (Muster 5): Recht `lehrplan.bearbeiten` (Sitzung, zweiter Faktor, Rolle) → Schalter
 * `lernplattform` → Eingabe (Zod) → unter Sperre je Gruppe prüfen, dass alle Termine zur Gruppe gehören, dass Plan und
 * Ausfall dieser Termine noch der Stand sind, auf dem die Änderungen beruhen (sonst „veraltet“, nichts geändert), und
 * dass alle Stufen zur Kursart gehören, dann den Plan der übergebenen Termine ersetzen → Audit ohne Personendaten (nur
 * Zahlen).
 *
 * Die Oberfläche schickt alle gezeigten Termine der Gruppe, auch leere – so leert „Alles leeren“ auch in der Datenbank.
 * Termine außerhalb des gezeigten Zeitraums bleiben unberührt. Lernfortschritte hängen nie am Plan.
 * Nach dem Speichern kommt der neue Stand zurück (`stand`): Auf ihm beruhen die weiteren Änderungen des Planers.
 */
export type PlanZustand = { gespeichert?: number; anzahl?: number; stand?: string; fehler?: PlanFehler };

export async function planSpeichern(_vorher: PlanZustand, fd: FormData): Promise<PlanZustand> {
  const a = await verlangeRecht('lehrplan.bearbeiten').catch((e: unknown) => {
    if (e instanceof KeinRecht) return null;
    throw e;
  });
  if (!a || !(await funktionAn('lernplattform'))) return { fehler: 'keinRecht' };
  const p = planSchema.safeParse(planAusFormular(fd));
  if (!p.success) return { fehler: planFehler(p.error) };
  const { gruppeId, termine, stand } = p.data;
  const terminIds = termine.map((x) => x.id);
  const stufenIds = [...new Set(termine.flatMap((x) => x.stufen))];
  const t = schema.unterrichtstermin;

  const ergebnis = await db.transaction(async (tx): Promise<{ fehler: PlanFehler } | { anzahl: number; stand: string }> => {
    // Je Gruppe nacheinander; die Gruppe selbst (Kursart, Status) bleibt bis zum Ende der Transaktion stehen
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`igmg:lehrplan:plan:${gruppeId}`}))`);
    const [g] = await tx
      .select({ kursart: schema.gruppe.kursart, status: schema.gruppe.status })
      .from(schema.gruppe)
      .where(eq(schema.gruppe.id, gruppeId))
      .for('share');
    if (!g) return { fehler: 'nichtGefunden' };
    if (g.status !== 'aktiv') return { fehler: 'archiviert' };
    const vorhanden = terminIds.length
      ? await tx
          .select({ id: t.id, ausgefallen: t.ausgefallen, thema: t.thema })
          .from(t)
          .where(and(eq(t.gruppeId, gruppeId), inArray(t.id, terminIds)))
      : [];
    if (vorhanden.length !== terminIds.length) return { fehler: 'fremderTermin' };
    // Inzwischen anderswo gespeichert (andere Person, anderes Fenster)? Dann nichts überschreiben.
    if ((await ladePlanStand(terminIds, tx)) !== stand) return { fehler: 'veraltet' };
    if (stufenIds.length) {
      if (!g.kursart) return { fehler: 'fremdeStufe' };
      const passend = await tx
        .select({ id: schema.lehrplanStufe.id })
        .from(schema.lehrplanStufe)
        .where(and(eq(schema.lehrplanStufe.kursart, g.kursart), inArray(schema.lehrplanStufe.id, stufenIds)));
      if (passend.length !== stufenIds.length) return { fehler: 'fremdeStufe' };
    }
    const alt = new Map(vorhanden.map((x) => [x.id, x]));
    if (termine.some((x) => x.stufen.length > 0 && alt.get(x.id)?.ausgefallen)) return { fehler: 'ausgefallen' };

    if (terminIds.length) await tx.delete(schema.unterrichtsplan).where(inArray(schema.unterrichtsplan.terminId, terminIds));
    const zeilen = termine.flatMap((x) => x.stufen.map((stufeId, position) => ({ terminId: x.id, stufeId, position })));
    if (zeilen.length) await tx.insert(schema.unterrichtsplan).values(zeilen);
    // Thema nur dort schreiben, wo es sich geändert hat (leer = keins)
    for (const x of termine) {
      const neu = x.thema || null;
      if ((alt.get(x.id)?.thema ?? null) !== neu) await tx.update(t).set({ thema: neu }).where(eq(t.id, x.id));
    }
    await protokolliere(
      {
        benutzerId: a.benutzerId,
        aktion: 'lehrplan.geaendert',
        zielTyp: 'gruppe',
        zielId: gruppeId,
        details: { aenderung: 'geplant', anzahl: zeilen.length },
      },
      tx,
    );
    // Neuer Stand: genau das eben Geschriebene (Themen wie gespeichert, Einträge mit ihren Positionen, Ausfall wie gelesen)
    return {
      anzahl: zeilen.length,
      stand: planStand(
        termine.map((x) => ({ id: x.id, thema: x.thema || null, ausgefallen: alt.get(x.id)?.ausgefallen ?? false })),
        zeilen,
      ),
    };
  });
  if ('fehler' in ergebnis) return ergebnis;
  // Seite neu rendern (gemerkte Stände für Zurück/Vor verfallen); der Planer behält seinen Zustand
  refresh();
  return { gespeichert: Date.now(), anzahl: ergebnis.anzahl, stand: ergebnis.stand };
}
