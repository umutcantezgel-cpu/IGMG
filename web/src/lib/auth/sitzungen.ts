import 'server-only';
import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';

/**
 * Sitzungen eines Kontos, die eine Sicherheitsänderung beenden soll (N-1 der Prüfung S1: Nach der Einrichtung des zweiten
 * Faktors enden alle Sitzungen, die ohne ihn entstanden sind). Vor der Änderung mit {@link sitzungenVorher} merken, danach
 * mit {@link beendeSitzungen} beenden. Bewusst über die Kennungen und nicht über `createdAt`: Better Auth gibt der neuen
 * Sitzung seit 1.7.29 den Beginn der ersetzten – ein Vergleich „älter als jetzt“ beendete auch die neue, und die Person
 * stand nach der Einrichtung wieder vor der Anmeldung.
 */
export async function sitzungenVorher(benutzerId: string): Promise<string[]> {
  const zeilen = await db.select({ id: schema.session.id }).from(schema.session).where(eq(schema.session.userId, benutzerId));
  return zeilen.map((z) => z.id);
}

export async function beendeSitzungen(benutzerId: string, ids: readonly string[]): Promise<void> {
  if (!ids.length) return;
  await db.delete(schema.session).where(and(eq(schema.session.userId, benutzerId), inArray(schema.session.id, [...ids])));
}
