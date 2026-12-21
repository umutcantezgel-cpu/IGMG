/**
 * Lehrplan-Planer (ADR 0054): reine Funktionen ohne Datenbank und ohne Browser für die Belegung der Unterrichtstermine
 * einer Gruppe mit Stufen des Lehrplans. Kalendertage als „JJJJ-MM-TT“; die Termine kommen in der Reihenfolge der
 * Zeitleiste (Datum, Beginn).
 *
 * Regeln: Eine Stufe darf mehrere Termine belegen (sie kann mehrere Stunden dauern), in einem Termin aber nur einmal
 * stehen; höchstens {@link PLAN_GRENZEN}.stufenJeTermin Stufen je Termin. Ausgefallene Termine sind nie belegbar. Jede
 * Änderung liefert eine neue Belegung; ist nichts zu tun, kommt dieselbe Referenz zurück (der Aufrufer erkennt daran,
 * dass nichts geschah).
 */

/** Grenzen der Planung (Prüfung in `src/lib/validierung/planer.ts` und in der Oberfläche). */
export const PLAN_GRENZEN = { termine: 400, stufenJeTermin: 20, thema: 200 } as const;

export type PlanTermin = { id: string; datum: string; ausgefallen: boolean };
/** Termin → Stufen in ihrer Reihenfolge (`unterrichtsplan.position`). Fehlender Eintrag = leer. */
export type Belegung = Readonly<Record<string, readonly string[]>>;
/** Termin → freies Thema (`unterrichtstermin.thema`). Fehlender Eintrag = leer. */
export type Themen = Readonly<Record<string, string>>;

const LEER: readonly string[] = [];

export function stufenIn(b: Belegung, terminId: string): readonly string[] {
  return b[terminId] ?? LEER;
}

/** Belegung ohne leere Einträge (gleiche Referenz, wenn schon sauber). */
function bereinigt(b: Record<string, readonly string[]>): Belegung {
  const leer = Object.keys(b).filter((k) => !b[k].length);
  if (!leer.length) return b;
  const neu = { ...b };
  for (const k of leer) delete neu[k];
  return neu;
}

function finde<T extends PlanTermin>(termine: readonly T[], id: string): T | undefined {
  return termine.find((t) => t.id === id);
}

/** Darf die Stufe in diesen Termin (vorhanden, nicht ausgefallen, noch nicht drin, nicht voll)? */
export function darfHinein(termine: readonly PlanTermin[], b: Belegung, stufeId: string, terminId: string): boolean {
  const t = finde(termine, terminId);
  if (!t || t.ausgefallen) return false;
  const drin = stufenIn(b, terminId);
  return !drin.includes(stufeId) && drin.length < PLAN_GRENZEN.stufenJeTermin;
}

/** Stufe in einen Termin einplanen (ans Ende oder an `position`). Nicht erlaubt → unverändert. */
export function einplanen(termine: readonly PlanTermin[], b: Belegung, stufeId: string, terminId: string, position?: number): Belegung {
  if (!darfHinein(termine, b, stufeId, terminId)) return b;
  const neu = [...stufenIn(b, terminId)];
  const stelle = position === undefined ? neu.length : Math.max(0, Math.min(neu.length, Math.trunc(position)));
  neu.splice(stelle, 0, stufeId);
  return { ...b, [terminId]: neu };
}

/** Stufe aus einem Termin nehmen. Nicht drin → unverändert. */
export function ausplanen(b: Belegung, stufeId: string, terminId: string): Belegung {
  const drin = stufenIn(b, terminId);
  if (!drin.includes(stufeId)) return b;
  return bereinigt({ ...b, [terminId]: drin.filter((s) => s !== stufeId) });
}

/** Stufe von einem Termin in einen anderen verschieben. Gleicher Termin, nicht drin oder Ziel nicht erlaubt → unverändert. */
export function verschiebe(
  termine: readonly PlanTermin[],
  b: Belegung,
  stufeId: string,
  von: string,
  nach: string,
  position?: number,
): Belegung {
  if (von === nach || !stufenIn(b, von).includes(stufeId) || !darfHinein(termine, b, stufeId, nach)) return b;
  return einplanen(termine, ausplanen(b, stufeId, von), stufeId, nach, position);
}

/**
 * Nachbar für „früher“ (-1) bzw. „später“ (1): der nächste Termin in dieser Richtung, in den die Stufe darf –
 * ausgefallene, volle und Termine, die die Stufe schon haben, werden übersprungen. Keiner → null.
 */
export function nachbarTermin(
  termine: readonly PlanTermin[],
  b: Belegung,
  stufeId: string,
  terminId: string,
  richtung: -1 | 1,
): string | null {
  const i = termine.findIndex((t) => t.id === terminId);
  if (i < 0) return null;
  for (let j = i + richtung; j >= 0 && j < termine.length; j += richtung) {
    if (darfHinein(termine, b, stufeId, termine[j].id)) return termine[j].id;
  }
  return null;
}

/** Termine (in Zeitleisten-Reihenfolge), in denen eine Stufe steht – je Stufe. */
export function termineJeStufe(termine: readonly PlanTermin[], b: Belegung): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const t of termine) for (const s of stufenIn(b, t.id)) m.set(s, [...(m.get(s) ?? []), t.id]);
  return m;
}

/** Fortschritt „x von y Stufen eingeplant“: Stufen der Liste, die mindestens einen Termin belegen. */
export function fortschritt(stufen: readonly string[], termine: readonly PlanTermin[], b: Belegung) {
  const belegt = termineJeStufe(termine, b);
  const eingeplant = stufen.filter((s) => belegt.has(s)).length;
  const gesamt = stufen.length;
  return { eingeplant, gesamt, prozent: gesamt ? Math.round((eingeplant / gesamt) * 100) : 0 };
}

/** Frei für „Automatisch verteilen“: ab heute, nicht ausgefallen, ohne Stufen und ohne Thema. */
export function freieTermine<T extends PlanTermin>(termine: readonly T[], b: Belegung, themen: Themen, heute: string): T[] {
  return termine.filter((t) => t.datum >= heute && !t.ausgefallen && !stufenIn(b, t.id).length && !(themen[t.id] ?? '').trim());
}

/**
 * Vorschlag für „Einplanen in …“: der nächste freie künftige Termin; sonst der nächste künftige, in den die Stufe darf;
 * sonst irgendeiner, in den sie darf. Keiner → null.
 */
export function vorschlagFuer(termine: readonly PlanTermin[], b: Belegung, themen: Themen, stufeId: string, heute: string): string | null {
  const frei = freieTermine(termine, b, themen, heute)[0];
  if (frei) return frei.id;
  const kuenftig = termine.find((t) => t.datum >= heute && darfHinein(termine, b, stufeId, t.id));
  if (kuenftig) return kuenftig.id;
  return termine.find((t) => darfHinein(termine, b, stufeId, t.id))?.id ?? null;
}

/**
 * „Automatisch verteilen“: Die noch nicht eingeplanten Stufen (in Lehrplan-Reihenfolge) gehen gleichmäßig auf die freien
 * künftigen Termine – Stufe i auf den freien Termin ⌊i · T / S⌋. Gibt es mehr Termine als Stufen, bleiben die Lücken
 * gleichmäßig verteilt; gibt es mehr Stufen, teilen sich Termine höchstens ⌈S / T⌉ Stufen (Grenze je Termin). Keine
 * Annahme darüber, wie lange eine Stufe dauert: Jede Stufe steht genau einmal da, die Lehrkraft passt an.
 */
export function verteileStufen(
  stufen: readonly string[],
  termine: readonly PlanTermin[],
  b: Belegung,
  themen: Themen,
  heute: string,
): { belegung: Belegung; verteilt: number } {
  const belegt = termineJeStufe(termine, b);
  const offen = stufen.filter((s) => !belegt.has(s));
  const frei = freieTermine(termine, b, themen, heute);
  if (!offen.length || !frei.length) return { belegung: b, verteilt: 0 };
  const anzahl = Math.min(offen.length, frei.length * PLAN_GRENZEN.stufenJeTermin);
  const neu: Record<string, readonly string[]> = { ...b };
  for (let i = 0; i < anzahl; i++) {
    const ziel = frei[Math.floor((i * frei.length) / anzahl)].id;
    neu[ziel] = [...(neu[ziel] ?? []), offen[i]];
  }
  return { belegung: neu, verteilt: anzahl };
}

/** Zahl der Stufen auf ausgefallenen Terminen (müssen vor dem Speichern weg). */
export function aufAusgefallenen(termine: readonly PlanTermin[], b: Belegung): number {
  return termine.filter((t) => t.ausgefallen).reduce((n, t) => n + stufenIn(b, t.id).length, 0);
}

/** Kalenderwoche nach ISO 8601 (Woche mit dem ersten Donnerstag ist Woche 1; das Jahr ist das der Woche). */
export function isoWoche(datum: string): { jahr: number; woche: number } {
  const d = new Date(`${datum}T12:00:00Z`);
  const wochentag = (d.getUTCDay() + 6) % 7; // Montag = 0
  const donnerstag = new Date(d);
  donnerstag.setUTCDate(d.getUTCDate() - wochentag + 3);
  const jahr = donnerstag.getUTCFullYear();
  const ersterDonnerstag = new Date(Date.UTC(jahr, 0, 4, 12));
  ersterDonnerstag.setUTCDate(ersterDonnerstag.getUTCDate() - ((ersterDonnerstag.getUTCDay() + 6) % 7) + 3);
  const woche = 1 + Math.round((donnerstag.getTime() - ersterDonnerstag.getTime()) / (7 * 24 * 3600 * 1000));
  return { jahr, woche };
}

export type Woche<T> = { schluessel: string; jahr: number; woche: number; termine: T[] };
export type Monat<T> = { monat: string; wochen: Woche<T>[] };

/** Termine nach Kalenderwoche (Reihenfolge bleibt). */
export function nachWochen<T extends { datum: string }>(termine: readonly T[]): Woche<T>[] {
  const wochen: Woche<T>[] = [];
  for (const t of termine) {
    const { jahr, woche } = isoWoche(t.datum);
    const schluessel = `${jahr}-W${String(woche).padStart(2, '0')}`;
    const letzte = wochen.at(-1);
    if (letzte?.schluessel === schluessel) letzte.termine.push(t);
    else wochen.push({ schluessel, jahr, woche, termine: [t] });
  }
  return wochen;
}

/** Wochen unter Monatsüberschriften („JJJJ-MM“ des ersten Termins der Woche). */
export function nachMonaten<T extends { datum: string }>(termine: readonly T[]): Monat<T>[] {
  const monate: Monat<T>[] = [];
  for (const w of nachWochen(termine)) {
    const monat = w.termine[0].datum.slice(0, 7);
    const letzter = monate.at(-1);
    if (letzter?.monat === monat) letzter.wochen.push(w);
    else monate.push({ monat, wochen: [w] });
  }
  return monate;
}

export type PlanEingabe = { gruppeId: string; termine: { id: string; stufen: string[]; thema: string }[] };

/** Eingabe für `planSpeichern` (alle gezeigten Termine, auch leere: so leert die Action auch). Feste Reihenfolge. */
export function planEingabe(gruppeId: string, termine: readonly { id: string }[], b: Belegung, themen: Themen): PlanEingabe {
  return {
    gruppeId,
    termine: termine.map((t) => ({ id: t.id, stufen: [...stufenIn(b, t.id)], thema: (themen[t.id] ?? '').trim() })),
  };
}
