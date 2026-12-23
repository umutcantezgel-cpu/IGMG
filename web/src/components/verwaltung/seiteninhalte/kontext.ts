'use client';

import { createContext, useContext } from 'react';
import { feldId, type Sprache } from './hilfen';

/** Fehler je Feldpfad aus dem letzten Speichern (Pfad wie `projekt.name.de`, Wert = Satz am Feld). */
export type Feldfehler = Readonly<Record<string, string>>;
/** Ein festes leeres Objekt: Listen erkennen neue Fehler daran, dass sich das Objekt ändert. */
export const OHNE_FEHLER: Feldfehler = {};
export const FehlerKontext = createContext<Feldfehler>(OHNE_FEHLER);

/** Sprung aus der Fehlerliste zu einem Feld: Jede Liste auf dem Weg dorthin öffnet den richtigen Eintrag. */
export type Sprung = { pfad: string };
export const SprungKontext = createContext<Sprung | null>(null);

/** Die Sprache gilt für das ganze Formular: Wer übersetzt, wählt sie einmal und geht dann Eintrag für Eintrag durch. */
export const SprachKontext = createContext<{ sprache: Sprache; setze: (sprache: Sprache) => void }>({
  sprache: 'de',
  setze: () => undefined,
});

/** Ohne Bearbeitungsrecht: Die Felder stehen als Text da, das Formular wird zum ruhigen Dokument. */
export const NurLesenKontext = createContext(false);

/** Vorsilbe der Feldkennungen: `si` (Seiteninhalte) oder `feld` (Kontakt und Organisationen). */
export const VorsatzKontext = createContext('si');
export function useFeldId(): (pfad: string) => string {
  const vorsatz = useContext(VorsatzKontext);
  return (pfad) => feldId(pfad, vorsatz);
}

/** Kapitel des Formulars: welche offen sind und wo noch Ungespeichertes liegt. `null`: Abschnitte lassen sich nicht zuklappen. */
export type Kapitelstand = {
  offen: ReadonlySet<string>;
  /** Dieses Kapitel klappt ohne Bewegung auf (Sprung aus dem Verzeichnis oder zu einem Fehler) */
  sofort: string | null;
  geaendert: ReadonlySet<string>;
  klappe: (id: string, auf: boolean) => void;
};
export const KapitelKontext = createContext<Kapitelstand | null>(null);
