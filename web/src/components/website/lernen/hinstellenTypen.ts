import type { ReactNode } from 'react';

/** Die drei Dinge von „Stell es hin“, in der Reihenfolge, in der sie auf dem Tisch warten */
export const DINGE = ['tee', 'laterne', 'uhr'] as const;
export type Ding = (typeof DINGE)[number];
export const PLAETZE = ['links', 'mitte', 'rechts'] as const;
export const SAETZE = ['eins', 'zwei', 'drei'] as const;

/** Wo jedes Ding steht: Platz auf dem Bord (0 = links) oder noch auf dem Tisch */
export type Stand = Record<Ding, number | null>;
export const TISCH: Stand = { tee: null, laterne: null, uhr: null };

/** Die Sprache, in der geübt wird */
export type Zielsprache = 'de' | 'tr';

/** Sätze (Ortswörter in `<a>…</a>`, `<b>…</b>`) und Namen der Dinge in einer Sprache */
export type Wortschatz = { saetze: Record<(typeof SAETZE)[number], string>; dinge: Record<Ding, string> };

export type HinstellenTexte = {
  titel: string;
  satz: string;
  sprachwahl: string;
  deutsch: string;
  tuerkisch: string;
  uebersetzung: string;
  plaetze: Record<(typeof PLAETZE)[number], string>;
  leer: string;
  belegt: string;
  anleitung: string;
  genommen: string;
  platzZuerst: string;
  falsch: string;
  richtig: string;
  weiter: string;
  nochmal: string;
  app: string;
};

export type HinstellenDaten = {
  /** Sprache der Seite */
  sprache: string;
  /** Sprache des ersten Satzes */
  zuerst: Zielsprache;
  texte: HinstellenTexte;
  woerter: Record<string, Wortschatz>;
  bilder: Record<Ding, ReactNode>;
  /** Adresse der Lern-App */
  app: string;
};
