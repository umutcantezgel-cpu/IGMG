import 'server-only';
import { createChallenge, randomInt, verifySolution, type Challenge, type Payload } from 'altcha-lib';
import { deriveKey } from 'altcha-lib/algorithms/pbkdf2';
import { lt, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { sha256 } from '@/lib/krypto';
import { VORFUEHRUNG_SCHLUESSEL, vorfuehrung } from '@/lib/vorfuehrung/modus';

/**
 * ALTCHA, selbst gehostet (K-07, ADR 0005): Proof-of-Work ohne Drittanbieter und ohne Cookies.
 * Wiederverwendung wird über `verbrauchte_challenge` verhindert (atomar per Primärschlüssel).
 */
const GUELTIG_MINUTEN = 10;
const KOSTEN = 5_000;

/**
 * Geheimnis für Signaturen: `ALTCHA_GEHEIMNIS`; in der Vorführung mit Testzugang (ADR 0052) ohne Geheimnis in der Umgebung
 * der feste, öffentliche Schlüssel der Vorführung (wie `lib/krypto`), damit die Formulare dort überhaupt absendbar sind.
 * Dieser Schlüssel steht im Quelltext: Wer ihn kennt, signiert eigene Aufgaben mit bekannter Lösung und spart die
 * Rechenarbeit. In der Vorführung ohne `ALTCHA_GEHEIMNIS` schützt ALTCHA deshalb nicht gegen gezielte Massen-Einsendungen;
 * es wirkt nur die Ratenbegrenzung (`pruefeRate`, je IP) – und Änderungen bleiben in der Vorführung ohnehin nicht. Wer auf
 * der Testadresse echten Schutz will, setzt `ALTCHA_GEHEIMNIS` (hat immer Vorrang). Bewusst kein Zufallsgeheimnis je
 * Instanz: Vercel-Instanzen teilen nichts, eine Aufgabe der einen Instanz wäre auf der anderen ungültig. Mit `DATABASE_URL`
 * greift der Rückfall nie (`vorfuehrung()` ist dann false).
 */
function geheimnis(): string | undefined {
  return process.env.ALTCHA_GEHEIMNIS || (vorfuehrung() ? VORFUEHRUNG_SCHLUESSEL : undefined);
}

/** Ob ALTCHA eingerichtet ist (Geheimnis mit mindestens 32 Zeichen); im Beispielmodus ohne Geheimnisse nein. */
export function altchaBereit(): boolean {
  const g = geheimnis();
  return Boolean(g && g.length >= 32);
}

function geheimnisse(): { signatur: string; schluessel: string } {
  const g = geheimnis();
  if (!g || g.length < 32) throw new Error('ALTCHA_GEHEIMNIS fehlt oder ist kürzer als 32 Zeichen.');
  return { signatur: sha256(`signatur|${g}`), schluessel: sha256(`schluessel|${g}`) };
}

export async function neueChallenge(): Promise<Challenge> {
  const g = geheimnisse();
  return createChallenge({
    algorithm: 'PBKDF2/SHA-256',
    cost: KOSTEN,
    // Gesuchter Zähler gleichverteilt in 1 … 2·KOSTEN (altcha-lib: randomInt(max, min)). Eine Untergrenze > 1 könnte ein
    // Angreifer überspringen, der Browser-Löser beginnt bei 0 (Tor B/C SP-B B6): im Mittel KOSTEN Versuche für alle.
    counter: randomInt(KOSTEN * 2, 1),
    deriveKey,
    expiresAt: new Date(Date.now() + GUELTIG_MINUTEN * 60_000),
    hmacSignatureSecret: g.signatur,
    hmacKeySignatureSecret: g.schluessel,
  });
}

function leseNutzlast(roh: unknown): Payload | null {
  if (typeof roh !== 'string' || roh.length === 0 || roh.length > 10_000) return null;
  try {
    const p = JSON.parse(Buffer.from(roh, 'base64').toString('utf8')) as Payload;
    return p && typeof p === 'object' && 'challenge' in p && 'solution' in p ? p : null;
  } catch {
    return null;
  }
}

/** Prüft die Lösung und markiert sie als verbraucht. true = gültig und erstmals verwendet. */
export async function pruefeAltcha(roh: unknown): Promise<boolean> {
  const nutzlast = leseNutzlast(roh);
  if (!nutzlast) return false;
  const g = geheimnisse();
  const ergebnis = await verifySolution({
    challenge: nutzlast.challenge,
    solution: nutzlast.solution,
    deriveKey,
    hmacSignatureSecret: g.signatur,
    hmacKeySignatureSecret: g.schluessel,
  });
  if (!ergebnis.verified) return false;
  const kennung = sha256(nutzlast.challenge.signature ?? nutzlast.challenge.parameters.nonce);
  const ablauf = new Date((nutzlast.challenge.parameters.expiresAt ?? Math.floor(Date.now() / 1000) + GUELTIG_MINUTEN * 60) * 1000);
  const eingefuegt = await db
    .insert(schema.verbrauchteChallenge)
    .values({ signaturHash: kennung, laeuftAb: ablauf })
    .onConflictDoNothing()
    .returning({ k: schema.verbrauchteChallenge.signaturHash });
  return eingefuegt.length === 1;
}

/** Abgelaufene Einträge entfernen (Wartungsroute). */
export async function raeumeAltchaAuf(): Promise<void> {
  await db.delete(schema.verbrauchteChallenge).where(lt(schema.verbrauchteChallenge.laeuftAb, sql`now()`));
}
