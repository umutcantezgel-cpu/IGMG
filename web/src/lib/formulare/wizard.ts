import type { z } from 'zod';
import type { FormularErgebnis } from './ergebnis';
import { feldFehler, rohwerte } from './rohwerte';

/**
 * Schrittlogik des FormWizard auf dem Server (B01, E-028, ADR 0005 Nachtrag): „Weiter“ und „Zurück“ sind
 * Absende-Knöpfe (`richtung`), der aktuelle Schritt steht im versteckten Feld `schritt`. Geprüft wird mit dem
 * ganzen Schema; als Fehler zählen nur Felder des aktuellen Schritts (so greifen auch feldübergreifende Regeln).
 * Im letzten Schritt meldet die Funktion „absenden“ – dann übernimmt `verarbeiteFormular` (Schutz, Speichern).
 *
 * Formulare mit Angabenblatt im letzten Schritt (Voranmeldung) kennen zwei weitere Richtungen: `zu-<n>` („Ändern“) springt vom
 * letzten Schritt auf einen früheren, `blatt` prüft dort und führt geradewegs zurück. Eine erfundene Schrittnummer lässt das
 * Formular stehen, wo es ist – sie sendet nie ab.
 *
 * `bekannt` (Geschwisterkind, Welle 20): Schritte, die schon ausgefüllt mitkommen. „Weiter“ und „Zurück“ gehen an ihnen vorbei,
 * solange darin nichts zu verbessern ist.
 */
export type Fehlerstand = Extract<FormularErgebnis, { status: 'fehler' }>;

export type WizardStand =
  | {
      art: 'schritt';
      schritt: number;
      werte: Record<string, unknown>;
      ergebnis?: Fehlerstand;
      /** Vom Angabenblatt aus geöffnet: „Weiter“ führt dorthin zurück */
      aendern?: boolean;
      /** Zurück auf dem Blatt: der Schritt, der eben geändert wurde */
      geaendert?: number;
    }
  | { art: 'absenden'; schritt: number };

export function wizardSchritt(
  fd: FormData,
  schema: z.ZodType,
  felderJeSchritt: readonly (readonly string[])[],
  mehrfach: readonly string[] = [],
  bekannt: readonly number[] = [],
): WizardStand {
  const letzter = felderJeSchritt.length - 1;
  const roh = Number.parseInt(String(fd.get('schritt') ?? '0'), 10);
  const schritt = Number.isInteger(roh) ? Math.min(Math.max(roh, 0), letzter) : 0;
  const werte = rohwerte(fd, mehrfach);
  const richtung = String(fd.get('richtung') ?? '');
  if (richtung.startsWith('zu-')) {
    const ziel = Number(/^zu-(\d{1,2})$/.exec(richtung)?.[1] ?? Number.NaN);
    const erlaubt = schritt === letzter && ziel < letzter;
    return erlaubt ? { art: 'schritt', schritt: ziel, werte, aendern: true } : { art: 'schritt', schritt, werte };
  }
  const geprueft = schema.safeParse(werte);
  const fehlerIn = (nr: number): Fehlerstand | undefined => {
    if (geprueft.success) return undefined;
    const eigene = new Set(felderJeSchritt[nr]);
    const fehler = feldFehler(geprueft.error.issues.filter((f) => eigene.has(String(f.path[0] ?? ''))));
    return Object.keys(fehler).length ? { status: 'fehler', fehler: 'pruefen', feldFehler: fehler, werte } : undefined;
  };
  /** Nächster Schritt in Laufrichtung, an den bekannten vorbei; der letzte Schritt wird nie übersprungen */
  const naechster = (weg: 1 | -1): number => {
    let nr = schritt + weg;
    while (nr > 0 && nr < letzter && bekannt.includes(nr) && !fehlerIn(nr)) nr += weg;
    return Math.max(0, nr);
  };
  if (richtung === 'zurueck') return { art: 'schritt', schritt: naechster(-1), werte };
  const aendern = richtung === 'blatt' && schritt < letzter ? true : undefined;
  const ergebnis = fehlerIn(schritt);
  if (ergebnis) return { art: 'schritt', schritt, werte, ergebnis, aendern };
  if (aendern) {
    // Aufs Blatt nur, wenn davor nichts offen ist; sonst zum ersten Schritt, der noch etwas braucht
    for (let nr = 0; nr < letzter; nr++) {
      const offen = fehlerIn(nr);
      if (offen) return { art: 'schritt', schritt: nr, werte, ergebnis: offen, aendern };
    }
    return { art: 'schritt', schritt: letzter, werte, geaendert: schritt };
  }
  if (schritt < letzter) return { art: 'schritt', schritt: naechster(1), werte };
  return { art: 'absenden', schritt };
}

/**
 * Für feldübergreifende Regeln in Wizard-Schemas: Zod 4 überspringt `refine`, solange irgendein Feld ungültig ist –
 * im Wizard sind spätere Schritte aber noch leer. `{ when: wennGueltig('email', 'wiederholung') }` lässt die Regel
 * laufen, sobald die genannten Felder selbst gültig sind.
 */
export const wennGueltig =
  (...felder: string[]) =>
  (p: z.core.ParsePayload): boolean =>
    p.issues.every((i) => !felder.includes(String(i.path?.[0] ?? '')));

/** Erster Schritt, der ein fehlerhaftes Feld enthält (nach dem Absenden); sonst der letzte Schritt. */
export function schrittMitFehler(feldFehler: Record<string, string> | undefined, felderJeSchritt: readonly (readonly string[])[]): number {
  const namen = Object.keys(feldFehler ?? {}).map((k) => k.split('.')[0]);
  const i = felderJeSchritt.findIndex((felder) => namen.some((n) => felder.includes(n)));
  return i === -1 ? felderJeSchritt.length - 1 : i;
}
