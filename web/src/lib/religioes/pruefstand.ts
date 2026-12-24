import type { schema } from '@/lib/db';
import { inhaltHash } from '@/lib/lernapp/paket/hash';

/**
 * Freigegeben wird, was man gesehen hat (ADR 0030 Nr. 9). Jedes Formular, das religiös oder redaktionell freigibt, trägt den
 * Prüfstand – den Hash der geprüften Felder – im verborgenen Feld `stand`. Die Action liest die Zeile mit `for update`,
 * rechnet neu und trägt bei Abweichung nichts ein ({@link standGesehen}). Dasselbe Verfahren wie bei den Bausteinen der
 * Lern-App (`lernapp/freigabe.ts`, `gesehenerHash`). Zurückweisen und Aufheben brauchen den Stand nicht: Sie machen nichts
 * öffentlich und müssen immer möglich sein.
 */
type Zeilen = {
  seite: typeof schema.seite.$inferSelect;
  quran_wortbedeutung: typeof schema.quranWortbedeutung.$inferSelect;
  quran_wortbedeutung_ort: typeof schema.quranWortbedeutungOrt.$inferSelect;
  tajwid_regel: typeof schema.tajwidRegel.$inferSelect;
  hadith_uebersetzung: typeof schema.hadithUebersetzung.$inferSelect;
  elifbe_lektion: typeof schema.elifbeLektion.$inferSelect;
  besonderer_tag: typeof schema.besondererTag.$inferSelect;
  wissen_thema: typeof schema.wissenThema.$inferSelect;
  anzeige_folie: typeof schema.anzeigeFolie.$inferSelect;
  quran_ausgabe: typeof schema.quranAusgabe.$inferSelect;
};

/** Welche Felder je Inhaltsart zur Prüfung gehören. Alles andere (Status, Personen, Reihenfolge, Zeitplan) zählt nicht. */
export const PRUEF_FELDER = {
  seite: ['slugDe', 'titel', 'beschreibung', 'bloecke'],
  quran_wortbedeutung: ['bedeutung', 'wurzel', 'anmerkung'],
  quran_wortbedeutung_ort: ['bedeutung'],
  tajwid_regel: ['name', 'kurz', 'erklaerung'],
  hadith_uebersetzung: ['text', 'uebersetzer', 'quelle', 'lizenz'],
  elifbe_lektion: ['titel', 'ziel', 'inhalt'],
  besonderer_tag: ['art', 'datum', 'titel', 'beschreibung'],
  wissen_thema: ['titel', 'kurztext', 'inhalt'],
  anzeige_folie: ['art', 'inhalt'],
  quran_ausgabe: ['titel', 'uebersetzer', 'version', 'lizenz', 'sha256'],
} as const satisfies { [A in keyof Zeilen]: readonly (keyof Zeilen[A])[] };

export type PruefstandArt = keyof typeof PRUEF_FELDER;
type Geprueft<A extends PruefstandArt> = A extends PruefstandArt
  ? Pick<Zeilen[A], Extract<(typeof PRUEF_FELDER)[A][number], keyof Zeilen[A]>>
  : never;

/** Prüfstand eines Inhalts aus seiner Zeile (SHA-256 der geprüften Felder). */
export function pruefStand<A extends PruefstandArt>(art: A, zeile: Geprueft<A>): string {
  const werte = zeile as Record<string, unknown>;
  return inhaltHash({ art, felder: PRUEF_FELDER[art].map((feld) => werte[feld] ?? null) });
}

/** Hat die Person genau diesen Stand gesehen? `gesehen` = Feld `stand` des Formulars; fehlt es, gilt es als nicht gesehen. */
export function standGesehen<A extends PruefstandArt>(art: A, zeile: Geprueft<A>, gesehen: unknown): boolean {
  return gesehen === pruefStand(art, zeile);
}
