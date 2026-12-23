import { sofortTreffer, type SofortEintrag } from './sofort';

/** Eintrag des Verzeichnisses auf dem Server: Der Schlüssel des Menüs wählt die Fliese einer Seite, der Bereich ihre Glasur. */
export type VerzeichnisEintrag = SofortEintrag & { schluessel?: string; bereich?: string };

/**
 * Direkte Ziele der Trefferseite: Die Volltextsuche kennt nur Neuigkeiten, Veranstaltungen und Wissensthemen. Wer „Ramadan“,
 * „cuma“ oder „Yasin“ eingibt, will meist die Seite oder die Sure selbst. Beide kommen aus demselben Verzeichnis und mit
 * derselben Regel wie die Vorschläge beim Tippen (`sofortTreffer`): Was dort vorgeschlagen wird, steht auch hier.
 * `alles`: Der Volltext hat nichts gefunden, dann gelten auch Termine, Neuigkeiten und Themen des Verzeichnisses.
 * Reine Funktion ohne Datenbank (tests/unit/suche-direkt.test.ts).
 */
export function direktZiele(verzeichnis: readonly VerzeichnisEintrag[], begriff: string, alles = false): VerzeichnisEintrag[] {
  const auswahl = alles ? verzeichnis : verzeichnis.filter((e) => e.art === 'seite' || e.art === 'sure');
  return [...new Map(sofortTreffer(auswahl, begriff).map((e) => [e.href, e])).values()];
}
