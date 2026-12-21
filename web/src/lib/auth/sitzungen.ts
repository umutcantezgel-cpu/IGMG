import 'server-only';
import { and, eq, ne } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { auth } from './server';

/**
 * Sitzungen rund um den zweiten Faktor (N-1 der Prüfung S1): Ob der Faktor erfüllt ist, steht am Konto, nicht an der
 * Sitzung (`ladeAngemeldet`, `ladeKonto`). Deshalb darf nach der Einrichtung keine Sitzung weiterleben, die nur mit dem
 * Passwort entstanden ist – auch keine, die in genau diesem Augenblick entsteht:
 * - {@link beendeAndereSitzungen} nach dem Einrichten: alles außer der neuen Sitzung dieser Antwort.
 * - {@link beendeWennFaktorAn} nach jeder Anmeldung nur mit Passwort: Better Auth entscheidet mit dem Stand von vor der
 *   Passwortprüfung; ist der Faktor inzwischen an, endet diese Sitzung sofort.
 */

/** Token der Sitzung, die Better Auth in dieser Antwort gesetzt hat (Cookie `<token>.<Signatur>`), sonst null. */
async function neuesToken(kopf: Headers): Promise<string | null> {
  const name = (await auth.$context).authCookies.sessionToken.name;
  const werte = kopf
    .getSetCookie()
    .filter((c) => c.startsWith(`${name}=`))
    .map((c) => decodeURIComponent(c.slice(name.length + 1).split(';')[0]).split('.')[0])
    .filter(Boolean);
  return werte.at(-1) ?? null;
}

/**
 * Beendet alle Sitzungen des Kontos außer der neuen aus `kopf` (`returnHeaders: true`). Bewusst nicht über `createdAt`:
 * Better Auth gibt einer ersetzten Sitzung seit 1.7.29 den Beginn der alten – „älter als jetzt“ beendete auch die neue,
 * und die Person stand nach der Einrichtung wieder vor der Anmeldung. Fehlt das Cookie, enden alle (sicherer Rückfall).
 */
export async function beendeAndereSitzungen(benutzerId: string, kopf: Headers): Promise<void> {
  const token = await neuesToken(kopf);
  const eigene = eq(schema.session.userId, benutzerId);
  await db.delete(schema.session).where(token ? and(eigene, ne(schema.session.token, token)) : eigene);
}

/** Wahr, wenn das Konto inzwischen einen zweiten Faktor hat; die eben nur mit Passwort entstandene Sitzung ist dann beendet. */
export async function beendeWennFaktorAn(benutzerId: string, anmeldung: unknown): Promise<boolean> {
  const [u] = await db.select({ an: schema.user.twoFactorEnabled }).from(schema.user).where(eq(schema.user.id, benutzerId)).limit(1);
  if (!u?.an) return false;
  const token = anmeldung && typeof anmeldung === 'object' && 'token' in anmeldung ? anmeldung.token : null;
  const eigene = eq(schema.session.userId, benutzerId);
  await db.delete(schema.session).where(typeof token === 'string' ? and(eigene, eq(schema.session.token, token)) : eigene);
  return true;
}
