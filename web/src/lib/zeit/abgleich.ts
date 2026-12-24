/**
 * Wie weit geht die Uhr dieses Geräts falsch? (Welle 24) Drei Fragen an den Server; es gilt die Antwort mit dem kürzesten Weg, denn
 * die halbe Laufzeit ist die Ungenauigkeit. Verglichen werden Zeitpunkte, keine angezeigten Stunden: Eine andere Zeitzone ist kein
 * Fehler. Genau auf etwa eine Sekunde.
 */
export type Messung = {
  /** Uhr des Servers in ms */
  server: number;
  /** Uhr des Geräts bei Ankunft der Antwort in ms */
  geraet: number;
  /** Dauer von Frage bis Antwort in ms, mit der unverstellbaren Uhr gemessen */
  laufzeit: number;
};
/** Unter fünf Sekunden geht eine Uhr richtig */
export const RICHTIG_MS = 5_000;
const LAENGSTE_LAUFZEIT = 8_000;

/** Serverzeit minus Gerätezeit in ms: positiv heißt, das Gerät geht nach. null, wenn keine Messung taugt. */
export function versatzAus(messungen: readonly Messung[]): number | null {
  const beste = messungen
    .filter((m) => Number.isFinite(m.server) && m.server > 0 && m.laufzeit >= 0 && m.laufzeit <= LAENGSTE_LAUFZEIT)
    .toSorted((a, b) => a.laufzeit - b.laufzeit)[0];
  return beste ? Math.round(beste.server + beste.laufzeit / 2 - beste.geraet) : null;
}

/** Größte Einheit, in der die Abweichung eine runde Zahl ist: Sekunden, Minuten, Stunden oder Tage */
export function abweichung(versatzMs: number): { zahl: number; einheit: 'second' | 'minute' | 'hour' | 'day' } {
  const s = Math.round(Math.abs(versatzMs) / 1000);
  if (s < 60) return { zahl: s, einheit: 'second' };
  if (s < 90 * 60) return { zahl: Math.round(s / 60), einheit: 'minute' };
  if (s < 36 * 3600) return { zahl: Math.round(s / 3600), einheit: 'hour' };
  return { zahl: Math.round(s / 86_400), einheit: 'day' };
}

async function miss(): Promise<Messung | null> {
  try {
    const los = performance.now();
    const antwort = await fetch('/api/zeit', { cache: 'no-store', credentials: 'omit' });
    const laufzeit = performance.now() - los;
    const geraet = Date.now();
    if (!antwort.ok) return null;
    const { jetzt } = (await antwort.json()) as { jetzt?: unknown };
    return typeof jetzt === 'number' ? { server: jetzt, geraet, laufzeit } : null;
  } catch {
    return null;
  }
}

/** Dreimal nacheinander fragen; null ohne Netz */
export async function messeVersatz(): Promise<number | null> {
  const messungen: Messung[] = [];
  for (let i = 0; i < 3; i++) {
    const m = await miss();
    if (m) messungen.push(m);
  }
  return versatzAus(messungen);
}
