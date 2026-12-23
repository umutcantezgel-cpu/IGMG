'use client';

import { createContext } from 'react';
import type { Sprache } from './hilfen';

/** Fehler je Feldpfad aus dem letzten Speichern (Pfad wie `projekt.name.de`, Wert = Fehlerschlüssel). */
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

/** Ohne Bearbeitungsrecht: Felder gesperrt, keine Knöpfe zum Ordnen – Aufklappen und Sprachwahl bleiben bedienbar. */
export const NurLesenKontext = createContext(false);
