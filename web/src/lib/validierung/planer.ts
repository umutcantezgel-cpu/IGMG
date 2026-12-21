import { z } from 'zod';
import { PLAN_GRENZEN } from '@/lib/lernen/plan';

/**
 * Lehrplan-Planer (ADR 0054, Muster 6): Eingabe von `planSpeichern` – der Plan einer Gruppe als JSON im Formularfeld
 * `plan` (`planEingabe` aus `src/lib/lernen/plan.ts`) und im Feld `stand` der Stand, auf dem die Änderungen beruhen
 * (SHA-256 als 64 Hex-Zeichen, `planStand` in `src/server/queries/verwaltung/lehrplan.ts`). Grenzen: höchstens 400
 * Termine, 20 Stufen je Termin, Thema höchstens 200 Zeichen. Fehler sind Schlüssel unter `verwaltung.planer.fehler.*`.
 */
export const PLAN_FEHLER = [
  'pruefen',
  'zuVieleTermine',
  'zuVieleStufen',
  'themaZuLang',
  'doppelt',
  'fremderTermin',
  'fremdeStufe',
  'ausgefallen',
  'veraltet',
  'nichtGefunden',
  'archiviert',
  'keinRecht',
  // Nur in der Oberfläche: Die Antwort kam nicht an (Netz, Server); Belegung und Themen bleiben, erneut speichern geht
  'unbekannt',
] as const;
export type PlanFehler = (typeof PLAN_FEHLER)[number];

/**
 * Obergrenze des JSON-Textes; größer → gar nicht erst lesen. Der größte gültige Plan (400 Termine × 20 Stufen-IDs, je
 * Termin ein Thema mit 200 maskierten Zeichen) bleibt mit rund 0,5 Mio. Zeichen darunter.
 */
export const PLAN_HOECHSTENS_ZEICHEN = 600_000;

const eindeutig = (liste: readonly string[]) => new Set(liste).size === liste.length;

export const planSchema = z.object({
  gruppeId: z.uuid('pruefen'),
  termine: z
    .array(
      z.object({
        id: z.uuid('pruefen'),
        stufen: z.array(z.uuid('pruefen'), 'pruefen').max(PLAN_GRENZEN.stufenJeTermin, 'zuVieleStufen').refine(eindeutig, 'doppelt'),
        thema: z
          .string('pruefen')
          .trim()
          .max(PLAN_GRENZEN.thema, 'themaZuLang')
          // Eine Zeile: Zeilenumbrüche und Mehrfach-Leerraum werden zu einem Leerzeichen
          .transform((s) => s.replace(/\s+/g, ' '))
          .default(''),
      }),
      'pruefen',
    )
    .max(PLAN_GRENZEN.termine, 'zuVieleTermine')
    .refine((t) => eindeutig(t.map((x) => x.id)), 'doppelt'),
  stand: z.string('pruefen').regex(/^[0-9a-f]{64}$/, 'pruefen'),
});
export type PlanGeprueft = z.infer<typeof planSchema>;

/**
 * Formular → Rohwert: JSON aus dem Feld `plan` mit dem Feld `stand` daneben; `plan` fehlt, ist zu groß oder kein
 * JSON-Objekt → null (Schema meldet „pruefen“).
 */
export function planAusFormular(fd: FormData): unknown {
  const roh = fd.get('plan');
  if (typeof roh !== 'string' || roh.length > PLAN_HOECHSTENS_ZEICHEN) return null;
  let plan: unknown;
  try {
    plan = JSON.parse(roh);
  } catch {
    return null;
  }
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return null;
  return { ...plan, stand: fd.get('stand') };
}

/** Erster bekannter Fehlerschlüssel der Prüfung, sonst „pruefen“. */
export function planFehler(fehler: z.ZodError): PlanFehler {
  for (const i of fehler.issues) {
    const treffer = PLAN_FEHLER.find((f) => f === i.message);
    if (treffer && treffer !== 'pruefen') return treffer;
  }
  return 'pruefen';
}
