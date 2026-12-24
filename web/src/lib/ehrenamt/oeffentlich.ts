import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { tagPlus } from '@/lib/lernen/termine';
import { type DienstSymbol, type Speise, SYMBOLE } from './symbole';

/**
 * Was die öffentlichen Seiten von der Dienstwand wissen: Zeichen, Zeit und Zahl der freien Plätze. Der eingetragene Titel fehlt mit
 * Absicht, er könnte einen Namen enthalten.
 */
export type FreierPlatz = {
  symbol: DienstSymbol;
  veranstaltungId: string | null;
  /** Der Termin findet nur einmal statt */
  einmalig: boolean;
  beginn: string;
  frei: number;
};
export type Bedarf = { symbol: DienstSymbol; frei: number };

/** Eine Speise auf der gemeinsamen Tafel: so viele Teller stehen da, so viele sind schon voll */
export type Gedeck = { speise: Speise; teller: number; vergeben: number };
export type OeffentlicheTafel = { veranstaltungId: string; datum: string; gedecke: Gedeck[] };

/** So weit schaut die Übersicht der Veranstaltungen voraus */
export const TAGE_VORAUS = 14;

/** Gleiche Zeichen zusammengezählt, in der festen Reihenfolge der Zeichen */
function zusammen(liste: readonly FreierPlatz[]): Bedarf[] {
  return SYMBOLE.map((symbol) => ({
    symbol,
    frei: liste.reduce((summe, d) => (d.symbol === symbol ? summe + d.frei : summe), 0),
  })).filter((b) => b.frei > 0);
}

const tagVon = (iso: string) => berlinerDatum(new Date(iso));

/** Dienste ohne Veranstaltung in den nächsten vierzehn Tagen */
export function bedarfOhneTermin(liste: readonly FreierPlatz[], heute: string): Bedarf[] {
  const ende = tagPlus(heute, TAGE_VORAUS);
  return zusammen(liste.filter((d) => d.veranstaltungId === null && tagVon(d.beginn) >= heute && tagVon(d.beginn) < ende));
}

/**
 * Dienste zu einer Veranstaltung. Findet sie nur einmal statt, gehört auch das Aufbauen am Vortag dazu; bei einer Serie zählt nur der
 * Tag, den die Seite gerade zeigt.
 */
export function bedarfZumTermin(liste: readonly FreierPlatz[], termin: { id: string; beginn: string }): Bedarf[] {
  const tag = tagVon(termin.beginn);
  return zusammen(liste.filter((d) => d.veranstaltungId === termin.id && (d.einmalig || tagVon(d.beginn) === tag)));
}

/** Leere Teller einer Tafel */
export const freieTeller = (gedecke: readonly Pick<Gedeck, 'teller' | 'vergeben'>[]): number =>
  gedecke.reduce((summe, g) => summe + Math.max(0, g.teller - g.vergeben), 0);

/** Die Tafel zu genau dem Tag, den die Seite einer Veranstaltung zeigt */
export const tafelZumTermin = (tafeln: readonly OeffentlicheTafel[], termin: { id: string; beginn: string }): OeffentlicheTafel | null =>
  tafeln.find((t) => t.veranstaltungId === termin.id && t.datum === tagVon(termin.beginn)) ?? null;
