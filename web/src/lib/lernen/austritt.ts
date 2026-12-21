import 'server-only';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { schema, type Transaktion } from '@/lib/db';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { loeseAbgabenVonGruppe } from '@/lib/lernapp/schreiben/folgen';

/**
 * Status einer/eines Lernenden mit allen Folgen setzen – gemeinsam für die Detailansicht (`setzeLernendeStatus`) und die
 * Schülertabelle (Abmelden/Wiederaufnehmen, ADR 0054). Keine Server Action: Die Actions prüfen vorher Recht und Schalter
 * und schreiben das Audit im selben `tx`.
 *
 * Austritt („beendet“): alle Gruppenmitgliedschaften enden heute, die Löschfrist läuft (12 Monate, DSFA D-10), die
 * Schreibabgaben der Lern-App lösen sich von ihren Gruppen (S-L2 N-2) und der Tag der Abmeldung steht in der Tabelle
 * (ein schon gesetzter Tag bleibt). Jeder andere Status hebt Löschfrist und Abmeldetag auf (Wiederaufnahme).
 */

/** DSFA D-10: Nach dem Austritt bleiben die Daten 12 Monate, danach löscht der tägliche Löschlauf sie. */
export const AUSTRITT_FRIST_MONATE = 12;

export function loeschenNachAustritt(jetzt: Date): Date {
  const d = new Date(jetzt);
  d.setUTCMonth(d.getUTCMonth() + AUSTRITT_FRIST_MONATE);
  return d;
}

export type LernendeStatusWert = 'aktiv' | 'pausiert' | 'beendet';

/** Setzt den Status samt Folgen. false = keine Lernende mit dieser ID. */
export async function setzeStatusMitFolgen(
  tx: Transaktion,
  lernendeId: string,
  status: LernendeStatusWert,
  jetzt: Date = new Date(),
): Promise<boolean> {
  const l = schema.lernende;
  const beendet = status === 'beendet';
  const heute = berlinerDatum(jetzt);
  const z0 = await tx
    .update(l)
    .set({
      status,
      loeschenAb: beendet ? loeschenNachAustritt(jetzt) : null,
      abgemeldetAm: beendet ? sql`coalesce(${l.abgemeldetAm}, ${heute}::date)` : null,
    })
    .where(eq(l.id, lernendeId))
    .returning({ id: l.id });
  if (!z0.length) return false;
  if (beendet) {
    await tx
      .update(schema.gruppenMitglied)
      .set({ bis: heute })
      .where(and(eq(schema.gruppenMitglied.lernendeId, lernendeId), isNull(schema.gruppenMitglied.bis)));
    await loeseAbgabenVonGruppe(tx, { lernendeId });
  }
  return true;
}
