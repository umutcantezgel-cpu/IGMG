'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Formstand } from './useFormstand';

const Kontext = createContext<Formstand | null>(null);

/** Reicht den Stand eines Formulars an Handlungen daneben weiter, z. B. den Versand unter dem Newsletter-Entwurf. */
export const StandKontext = Kontext.Provider;

const nichts = () => () => {};

/** Hat das Formular nebenan Änderungen, die noch nicht gespeichert sind? Ohne Formular: nein. */
export function useNebenanOffen(): boolean {
  const formstand = useContext(Kontext);
  return useSyncExternalStore(
    formstand?.abonniere ?? nichts,
    () => formstand?.stand().offen ?? false,
    () => false,
  );
}
