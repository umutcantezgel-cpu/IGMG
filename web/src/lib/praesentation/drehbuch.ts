/**
 * Selbstpräsentation (ADR 0053): Drehbuch und Tonspur als reine Daten. Die Seite `/praesentation` zeigt die echten Seiten
 * der Website in einem Rahmen und spricht dazu; was in welcher Reihenfolge geschieht, steht in
 * `inhalte/praesentation/drehbuch.json`, die erzeugte Tonspur in `inhalte/praesentation/ton.json`
 * (`scripts/praesentation/vertonen.py`). Ohne `server-only`: auch Tests lesen es.
 */
import drehbuchRoh from '../../../inhalte/praesentation/drehbuch.json';
import tonRoh from '../../../inhalte/praesentation/ton.json';
import { kontoZuSchluessel } from '@/lib/vorfuehrung/konten';

export const PRAESENTATION_SPRACHEN = ['de', 'tr'] as const;
export type PraesentationsSprache = (typeof PRAESENTATION_SPRACHEN)[number];

/** Testzugänge der Vorführung (ADR 0052), mit denen sich die Präsentation selbst anmeldet. */
export const PRAESENTATION_ZUGAENGE = ['admin', 'lehrkraft', 'eltern'] as const;
export type PraesentationsZugang = (typeof PRAESENTATION_ZUGAENGE)[number];

type Zweisprachig = Record<PraesentationsSprache, string>;

/** Wie ein Ziel hervorgehoben wird: der umgebende Abschnitt (Standard), nur das Element selbst oder gar nicht. */
export type Markierung = 'abschnitt' | 'element' | 'keine';
export type Ansicht = 'voll' | 'telefon';

export type DrehbuchSchritt = {
  id: string;
  /** Seite, die vor dem Sprechen geladen wird (Pfad je Sprache); ohne Angabe bleibt die bisherige Seite. */
  seite?: Zweisprachig;
  /** Testzugang, mit dem sich die Präsentation vorher anmeldet (nur in der Vorführung). */
  anmelden?: PraesentationsZugang;
  /** Links, denen die Präsentation nacheinander folgt (CSS-Selektoren, je der erste Treffer). */
  oeffne?: string[];
  /** CSS-Selektor des Elements, zu dem gescrollt und das hervorgehoben wird. */
  ziel?: string;
  markiere?: Markierung;
  ansicht?: Ansicht;
  /** Untertitel. */
  text: Zweisprachig;
  /** Fassung für die Sprachausgabe (Zahlen ausgeschrieben, Lautschrift für Fremdwörter), sonst gilt `text`. */
  sprechtext?: Partial<Zweisprachig>;
  /** Nur in der Vorführung (z. B. der Hinweis auf die Beispieldaten); sonst entfällt der Schritt. */
  nurVorfuehrung?: boolean;
};

export type DrehbuchSzene = {
  id: string;
  titel: Zweisprachig;
  /** Nur in der Vorführung mit Testzugang (Verwaltung, Mein Bereich); sonst entfällt die Szene. */
  nurVorfuehrung?: boolean;
  schritte: DrehbuchSchritt[];
};

export type Drehbuch = { version: number; szenen: DrehbuchSzene[] };

export type TonEintrag = {
  datei: string;
  dauer_s: number;
  bytes: number;
  sha256: string;
  text_sha: string;
  samen: number;
  /** Rückerkennung (Whisper) der gewählten Fassung: Wortfehlerrate, Zeichenfehlerrate ohne Leerzeichen, Abschrift. */
  rueck_wer: number;
  rueck_cer: number;
  erkannt: string;
};

export type Tonspur = {
  stimme: { id: string; katalog: string; ki_erzeugt: boolean };
  sprachen: Partial<Record<PraesentationsSprache, { modell: string; schritte: Record<string, TonEintrag> }>>;
};

export const drehbuch = drehbuchRoh as unknown as Drehbuch;
export const tonspur = tonRoh as unknown as Tonspur;

/** Ein Schritt so, wie der Spieler ihn braucht: ein Satz, eine Sprache, mit Kapitel und Tondatei. */
export type AblaufSchritt = {
  id: string;
  kapitel: number;
  kapitelTitel: string;
  seite: string | null;
  /**
   * Anmeldung mit einem Testzugang vor dem Schritt; `ziel` ist die Seite, auf die der Server danach weiterleitet
   * (`ziel` des Kontos in `src/lib/vorfuehrung/konten.ts`).
   */
  anmelden: { als: PraesentationsZugang; ziel: string } | null;
  oeffne: string[];
  ziel: string | null;
  markiere: Markierung;
  ansicht: Ansicht;
  text: string;
  ton: { datei: string; dauer: number } | null;
  /** Ersatzdauer in Sekunden, falls der Ton fehlt oder nicht abspielt (Untertitel laufen weiter). */
  dauer: number;
};

/** Geschätzte Sprechdauer eines Satzes: 2,4 Wörter je Sekunde, mindestens drei Sekunden. */
export function geschaetzteDauer(text: string): number {
  const woerter = text.split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.round((woerter / 2.4) * 10) / 10);
}

/**
 * Der Ablauf in einer Sprache: alle Schritte der Reihe nach. Szenen und Schritte „nur Vorführung“ entfallen außerhalb
 * der Vorführung. Die Ansicht gilt je Schritt (Standard „voll“); `anmelden` nur in der Vorführung.
 */
export function ablauf(sprache: PraesentationsSprache, { vorfuehrung }: { vorfuehrung: boolean }): AblaufSchritt[] {
  const ton = tonspur.sprachen[sprache]?.schritte ?? {};
  const schritte: AblaufSchritt[] = [];
  let kapitel = 0;
  for (const szene of drehbuch.szenen) {
    if (szene.nurVorfuehrung && !vorfuehrung) continue;
    for (const s of szene.schritte) {
      if (s.nurVorfuehrung && !vorfuehrung) continue;
      const eintrag = ton[s.id];
      const konto = vorfuehrung && s.anmelden ? kontoZuSchluessel(s.anmelden) : null;
      schritte.push({
        id: s.id,
        kapitel,
        kapitelTitel: szene.titel[sprache],
        seite: s.seite?.[sprache] ?? null,
        anmelden: konto && s.anmelden ? { als: s.anmelden, ziel: konto.ziel } : null,
        oeffne: s.oeffne ?? [],
        ziel: s.ziel ?? null,
        markiere: s.markiere ?? 'abschnitt',
        ansicht: s.ansicht ?? 'voll',
        text: s.text[sprache],
        ton: eintrag ? { datei: eintrag.datei, dauer: eintrag.dauer_s } : null,
        dauer: eintrag?.dauer_s ?? geschaetzteDauer(s.text[sprache]),
      });
    }
    kapitel += 1;
  }
  return schritte;
}

/**
 * Gesamtdauer in ganzen Minuten (gerundet), mit 1,7 s je Schritt für Seitenwechsel, Zeiger und Pausen (gemessen im
 * Durchlauf des Vorführbaus am 20.12.2026: 37 Schritte, 348 s bei 286 s Sprechdauer).
 */
export function minuten(schritte: readonly AblaufSchritt[]): number {
  const sekunden = schritte.reduce((summe, s) => summe + s.dauer + 1.7, 0);
  return Math.max(1, Math.round(sekunden / 60));
}
