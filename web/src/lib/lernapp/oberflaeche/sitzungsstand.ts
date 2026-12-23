import type { SitzungsStand } from '../engine/sitzung';

/**
 * Die Lektion wartet (Welle 20, E2): Stand der einen laufenden Lektion auf diesem Gerät, damit sie nach dem Weglegen des
 * Telefons an derselben Aufgabe weitergeht. Bewusst im `localStorage` und nicht in der Datenbank: Geschrieben ist er sofort,
 * noch bevor die Bewertung in den Ausgang geht – so kann eine Karte nie ein zweites Mal zählen. Er bleibt höchstens sieben
 * Tage, gehört zum Lernprofil, geht nicht in den Abgleich und nicht in die Sicherung und nennt keine Antworten.
 */
export const LEKTIONSSTAND_SCHLUESSEL = 'igmg-lernapp-lektion';
const HOECHSTENS = 7 * 86_400_000;

type Eintrag = { v: 1; profil: string; lektion: string; am: number; stand: SitzungsStand };

function lies(): Eintrag | null {
  try {
    const e = JSON.parse(localStorage.getItem(LEKTIONSSTAND_SCHLUESSEL) ?? 'null') as Partial<Eintrag> | null;
    return e?.v === 1 && typeof e.am === 'number' && e.stand && typeof e.stand === 'object' ? (e as Eintrag) : null;
  } catch {
    return null;
  }
}

function raeume(): void {
  try {
    localStorage.removeItem(LEKTIONSSTAND_SCHLUESSEL);
  } catch {
    // ohne Speicher gibt es nichts zu räumen
  }
}

/** Stand sichern; `null` (nichts beantwortet oder geschafft) räumt den Eintrag dieser Lektion weg. */
export function merkeStand(profil: string, lektion: string, stand: SitzungsStand | null, jetzt = new Date()): void {
  if (!stand) {
    const da = lies();
    if (da?.profil === profil && da.lektion === lektion) raeume();
    return;
  }
  try {
    localStorage.setItem(LEKTIONSSTAND_SCHLUESSEL, JSON.stringify({ v: 1, profil, lektion, am: jetzt.getTime(), stand } satisfies Eintrag));
  } catch {
    // voller oder gesperrter Speicher: Die Lektion läuft weiter, nur ohne Merken
  }
}

/** Gemerkter Stand dieser Lektion; abgelaufene fallen weg. */
export function liesStand(profil: string, lektion: string, jetzt = new Date()): SitzungsStand | null {
  const da = lies();
  if (!da) return null;
  if (jetzt.getTime() - da.am > HOECHSTENS) {
    raeume();
    return null;
  }
  return da.profil === profil && da.lektion === lektion ? da.stand : null;
}
