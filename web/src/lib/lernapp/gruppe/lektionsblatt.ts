/**
 * Was in einer Lektion vorkommt, zum Ansehen für die Lehrkraft (Welle 20, E1): Titel, Wörter und Sätze aus dem Kurspaket, ohne
 * Spieler und ohne Lernstand. Rein und ohne Abhängigkeiten.
 */

/** Ausschnitt eines Kurspakets: Lektionen mit ihren Aufgaben, Einträge je Karte und Übersetzung (`<karte>@<sprache>`) */
export type BlattPaket = {
  ausgangssprache: string;
  lektionen: { schluessel: string; titel?: string; aufgaben: unknown[] }[];
  eintraege: Record<string, { text: string } | undefined>;
};

export type Lektionsblatt = {
  /** Titel in der Ausgangssprache des Kurses */
  titel: string | null;
  worte: { ziel: string; ausgang: string | null }[];
};

/** Karten einer Aufgabe in ihrer Reihenfolge: `karten: [...]` und `karte: '…'`, auch in Paaren und Fragen */
function kartenIn(wert: unknown): string[] {
  if (Array.isArray(wert)) return wert.flatMap(kartenIn);
  if (typeof wert !== 'object' || wert === null) return [];
  return Object.entries(wert).flatMap(([name, w]) =>
    name === 'karte' && typeof w === 'string'
      ? [w]
      : name === 'karten' && Array.isArray(w)
        ? w.filter((x): x is string => typeof x === 'string')
        : kartenIn(w),
  );
}

/** Inhalt einer Lektion; jede Karte einmal, Karten ohne Eintrag im Paket entfallen. */
export function lektionsblatt(paket: BlattPaket, lektion: string): Lektionsblatt {
  const l = paket.lektionen.find((x) => x.schluessel === lektion);
  // „<richtung>:<karte>“: Die Einträge heißen nur nach der Karte
  const karten = [...new Set(kartenIn(l?.aufgaben).map((k) => k.slice(k.indexOf(':') + 1)))];
  const worte = new Map<string, string | null>();
  for (const k of karten) {
    const ziel = paket.eintraege[k]?.text;
    if (ziel && !worte.has(ziel)) worte.set(ziel, paket.eintraege[`${k}@${paket.ausgangssprache}`]?.text ?? null);
  }
  return { titel: l?.titel || null, worte: [...worte].map(([ziel, ausgang]) => ({ ziel, ausgang })) };
}
