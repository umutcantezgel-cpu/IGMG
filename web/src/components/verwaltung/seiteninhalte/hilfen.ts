/**
 * Hilfen der Verwaltung „Seiteninhalte“ (V05): Platzhalter, Übersetzungen, Listen und Feldnamen. Reine Funktionen ohne
 * Oberfläche, damit Browser und Server dieselben Regeln nutzen.
 */

/** Mehrsprachiger Text wie im Schema: Deutsch Pflicht, Türkisch und Englisch optional (ADR 0002). */
export type Mehrsprachig = { de: string; tr?: string | undefined; en?: string | undefined };

/** Platzhalter in eckigen Klammern (G-05): Sie dürfen stehen bleiben; die Oberfläche weist darauf hin. */
const PLATZHALTER = /\[[^\]]*\]/;

export function hatPlatzhalter(text: string): boolean {
  return PLATZHALTER.test(text);
}

/** Anzahl der Texte im Inhalt, die noch einen Platzhalter enthalten. */
export function zaehlePlatzhalter(wert: unknown): number {
  if (typeof wert === 'string') return hatPlatzhalter(wert) ? 1 : 0;
  if (Array.isArray(wert)) return wert.reduce<number>((summe, teil: unknown) => summe + zaehlePlatzhalter(teil), 0);
  if (wert !== null && typeof wert === 'object') return zaehlePlatzhalter(Object.values(wert as Record<string, unknown>));
  return 0;
}

/** Kennung eines Felds (aus dem Schema-Pfad): Fehler-Zusammenfassung und Sprungverweise zeigen darauf. */
export function feldId(pfad: string, vorsatz = 'si'): string {
  return `${vorsatz}-${pfad.replace(/\./g, '-')}`;
}

/** Gehört ein Feldpfad zu einem dieser Teile des Inhalts (`kontakt.email` zu `kontakt`)? */
export const gehoertZu = (pfad: string, teile: readonly string[]): boolean =>
  teile.some((teil) => pfad === teil || pfad.startsWith(`${teil}.`));

/** Steht in diesem Teil des Inhalts nichts, was sich lesen ließe? */
export function istLeer(wert: unknown): boolean {
  if (typeof wert === 'string') return !wert.trim();
  if (wert === null || wert === undefined || typeof wert === 'boolean') return true;
  return typeof wert === 'object' && Object.values(wert).every(istLeer);
}

/** Übersetzungen ohne Text entfallen; Deutsch bleibt. */
export function bereinige(m: Mehrsprachig): Mehrsprachig {
  return { de: m.de, ...(m.tr ? { tr: m.tr } : {}), ...(m.en ? { en: m.en } : {}) };
}

/** Optionaler Text: ohne jeden Eintrag entfällt er ganz (das Schema verlangt dann kein Deutsch). */
export function optional(m: Mehrsprachig): Mehrsprachig | undefined {
  return m.de.trim() || m.tr?.trim() || m.en?.trim() ? bereinige(m) : undefined;
}

/** Laufende Nummer (Schema-Feld `reihenfolge`) nach jeder Änderung der Liste; wessen Nummer stimmt, bleibt dasselbe Objekt. */
export function nummeriert<T extends { reihenfolge: number }>(liste: readonly T[]): T[] {
  return liste.map((eintrag, index) => (eintrag.reihenfolge === index ? eintrag : { ...eintrag, reihenfolge: index }));
}

/** Setzt einen Eintrag an eine andere Stelle; die übrigen rücken auf (Pfeile und Ziehen). */
export function versetze<T>(liste: readonly T[], von: number, nach: number): T[] {
  const neu = liste.filter((_, index) => index !== von);
  neu.splice(nach, 0, liste[von]);
  return neu;
}

export type Sprache = 'de' | 'tr' | 'en';
export const SPRACHEN = ['de', 'tr', 'en'] as const satisfies readonly Sprache[];

/** Sprache, in der ein Feldpfad endet (`werte.0.titel.tr`), sonst nichts. */
export const spracheAus = (pfad: string): Sprache | undefined => SPRACHEN.find((s) => pfad.endsWith(`.${s}`));

/** Adressen je Sprache haben eigene Felder nebeneinander und zählen nicht als Übersetzung. */
const ADRESSEN = new Set(['url', 'link', 'stelle']);

/** Alle mehrsprachigen Texte in einem Teil des Inhalts, auch in Listen darin. */
function sprachtexte(wert: unknown): Mehrsprachig[] {
  if (Array.isArray(wert)) return wert.flatMap(sprachtexte);
  if (wert === null || typeof wert !== 'object') return [];
  const teil = wert as Record<string, unknown>;
  if (typeof teil.de === 'string') return [teil as Mehrsprachig];
  return Object.entries(teil).flatMap(([feld, inhalt]) => (ADRESSEN.has(feld) ? [] : sprachtexte(inhalt)));
}

export type Uebersetzungsstand = 'voll' | 'teils' | 'leer';

/** Wie weit ein Eintrag je Sprache ausgefüllt ist, gemessen an den Texten, die es überhaupt gibt. Ohne Sprachfelder: null. */
export function sprachstand(wert: unknown): Record<Sprache, Uebersetzungsstand> | null {
  const texte = sprachtexte(wert);
  if (texte.length === 0) return null;
  const belegt = texte.filter((m) => SPRACHEN.some((s) => m[s]?.trim()));
  const stand = (s: Sprache): Uebersetzungsstand => {
    const fertig = belegt.filter((m) => m[s]?.trim()).length;
    return fertig === 0 ? 'leer' : fertig === belegt.length ? 'voll' : 'teils';
  };
  return { de: stand('de'), tr: stand('tr'), en: stand('en') };
}

/** Felder, die einen Eintrag benennen können, das treffendste zuerst. */
const NAMENSFELDER = ['name', 'titel', 'frage', 'gruppe', 'label', 'text', 'absatz', 'punkte'];

/** Name eines Eintrags aus seinem Inhalt: das erste ausgefüllte Textfeld. Leer, solange nichts eingetragen ist. */
export function benenne(eintrag: unknown): string {
  if (typeof eintrag === 'string') return eintrag.trim();
  if (Array.isArray(eintrag)) return eintrag.map(benenne).find(Boolean) ?? '';
  if (eintrag === null || typeof eintrag !== 'object') return '';
  const teil = eintrag as Record<string, unknown>;
  const felder: readonly string[] = typeof teil.de === 'string' ? SPRACHEN : NAMENSFELDER;
  return felder.map((feld) => benenne(teil[feld])).find(Boolean) ?? '';
}

/** Stelle des Eintrags einer Liste, zu dem ein Feldpfad gehört (`werte.2.titel.de` in `werte` → 2), sonst -1. */
export function stelleIn(liste: string, pfad: string): number {
  if (!pfad.startsWith(`${liste}.`)) return -1;
  const stelle = Number(pfad.slice(liste.length + 1).split('.')[0]);
  return Number.isInteger(stelle) ? stelle : -1;
}

/** Einträge einer Liste mit Schlüsseln, die beim Ändern, Verschieben und Löschen am Eintrag bleiben. */
export type Reihe<T> = { eintraege: readonly T[]; schluessel: readonly string[]; naechster: number };

export const ersteReihe = <T>(eintraege: readonly T[]): Reihe<T> => ({
  eintraege,
  schluessel: eintraege.map((_, i) => `e${i}`),
  naechster: eintraege.length,
});

/**
 * Überträgt die Schlüssel auf den neuen Stand der Liste, egal wer sie geändert hat (Pfeil, Ziehen, Feed-Abruf): erst dasselbe
 * Objekt, dann gleicher Inhalt (`reihenfolge` zählt nicht), dann – bei gleicher Länge – die gleiche Stelle (ein Feld wurde
 * bearbeitet). Was übrig bleibt, ist neu.
 */
export function naechsteReihe<T>(alt: Reihe<T>, eintraege: readonly T[]): Reihe<T> {
  const frei = new Set(alt.eintraege.keys());
  const herkunft = new Map<number, number>();
  const ordne = (gleich: (a: T, b: T) => boolean) => {
    const suche = (finde: (e: T, i: number) => number | undefined) =>
      eintraege.forEach((e, i) => {
        const j = herkunft.has(i) ? undefined : finde(e, i);
        if (j === undefined) return;
        herkunft.set(i, j);
        frei.delete(j);
      });
    suche((e, i) => (frei.has(i) && gleich(alt.eintraege[i], e) ? i : undefined));
    suche((e) => [...frei].find((j) => gleich(alt.eintraege[j], e)));
  };
  const inhalt = (e: T) => JSON.stringify(e, (feld, wert: unknown) => (feld === 'reihenfolge' ? undefined : wert));
  ordne((a, b) => a === b);
  ordne((a, b) => inhalt(a) === inhalt(b));
  if (eintraege.length === alt.eintraege.length) for (const j of frei) if (!herkunft.has(j)) herkunft.set(j, j);
  let naechster = alt.naechster;
  const schluessel = eintraege.map((_, i) => {
    const j = herkunft.get(i);
    return j === undefined ? `e${naechster++}` : alt.schluessel[j];
  });
  return { eintraege, schluessel, naechster };
}

/**
 * Feldpfad in Klartext für die Fehler-Zusammenfassung, z. B. „meilensteine.0.titel.tr“ → „Meilenstein 1 › Titel › Türkisch“.
 * `t` und `hat` stammen aus den Texten des Namensraums `verwaltung.seiteninhalte`.
 */
export function beschreibePfad(
  pfad: string,
  t: (schluessel: string, werte?: Record<string, string | number>) => string,
  hat: (schluessel: string) => boolean,
): string {
  return pfad
    .split('.')
    .map((teil) => {
      if (/^\d+$/.test(teil)) return t('eintrag', { nr: Number(teil) + 1 });
      if (teil === 'de' || teil === 'tr' || teil === 'en') return t(`sprache.${teil}`);
      const schluessel = `feld.${teil}`;
      return hat(schluessel) ? t(schluessel) : teil;
    })
    .join(' › ');
}
