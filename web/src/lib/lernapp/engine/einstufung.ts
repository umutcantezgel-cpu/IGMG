import type { Urteil } from '../abgleich';
import { istHoerTyp, istImplementiert, istStumm } from '../aufgaben/hilfen';
import type { Aufgabe, AufgabenTyp, Lektion } from '../aufgaben/schema';
import type { EreignisEntwurf } from '../ereignisse/typen';
import { SPRACH_STUFEN, type Stufe } from '../kurse';
import { mische } from './zufall';

/**
 * Einstufungstest (ADR 0043 Nr. 6, PLAN §3.1: adaptiv, lokal) als reiner Zustandsautomat. Die Aufgaben kommen aus den
 * Einheitenpaketen des Kurses.
 *
 * Verfahren (Treppe über die Stufen des Kurses, Beginn bei der ersten Stufe – ohne Druck):
 * - Über eine Stufe wird erst nach `EINSTUFUNG_MINDESTENS` Aufgaben geurteilt; eine davon ist möglichst ohne Auswahl
 *   (legen, füllen, schreiben), damit Raten nicht reicht (Welle 23, A4).
 * - **Gekonnt** mit ≥ 2/3 richtig: eine Stufe höher, auf der obersten Stufe Ende. Sonst ist der Einstieg gefunden (Ende).
 * - Ende auch, wenn es auf der aktuellen Stufe keine Aufgabe mehr gibt. Es sind also höchstens drei Aufgaben je Stufe.
 * - Ergebnis: die erste Stufe (aufsteigend), die nicht gekonnt ist – dort beginnt man mit ihrer ersten Einheit; sind alle
 *   gekonnt, die oberste. Dazu je geprüfter Stufe die Zahlen und, wo es sie gibt, die Stufe darunter als leichterer Einstieg.
 *   „Tippfehler“ zählt wie richtig, „Weiß ich nicht“ wie falsch. Es entsteht ein Ereignis `einstufung` (ADR 0038), keine
 *   Bewertung von Karten und keine XP (der Test ist keine Lektion).
 */

/** Aufgaben einer Stufe, bevor über sie geurteilt wird */
export const EINSTUFUNG_MINDESTENS = 3;
/** Anteil richtiger Antworten, ab dem eine Stufe als gekonnt gilt (als Bruch, ganzzahlig gerechnet) */
export const EINSTUFUNG_GEKONNT = { zaehler: 2, nenner: 3 } as const;

/** So viele Aufgaben hat der Test höchstens. */
export const hoechstens = (stufen: readonly Stufe[]): number => stufen.length * EINSTUFUNG_MINDESTENS;

/** Typen für den Test: schnell und eindeutig zu bewerten (keine Wissens- oder Koran-Typen, keine Lehrteile). */
export const EINSTUFUNG_TYPEN: readonly AufgabenTyp[] = [
  'auswahl',
  'bild_wort',
  'wortbank',
  'luecke',
  'satzbau',
  'frei',
  'formen',
  'harakat',
  'hoeren_waehlen',
  'hoeren_schreiben',
  'minimalpaare',
];

export type Kandidat = { aufgabe: Aufgabe; stufe: Stufe; einheit: string };

export type EinstufungsStand = {
  kurs: string;
  /** Stufen des Kurses aufsteigend (aus dem Kursverzeichnis) */
  stufen: readonly Stufe[];
  /** Index der aktuellen Stufe */
  ebene: number;
  anzahl: number;
  verlauf: { schluessel: string; stufe: Stufe; einheit: string; typ: AufgabenTyp; ohneWahl: boolean; richtig: boolean }[];
  fertig: boolean;
};

export type EinstufungsErgebnis = {
  stufe: Stufe;
  einheit?: string;
  richtig: number;
  gesamt: number;
  /** geprüfte Stufen aufsteigend mit ihren Zahlen */
  stufen: { stufe: Stufe; richtig: number; gesamt: number }[];
  /** eine Stufe tiefer mit ihrer ersten Einheit nach dem Schrift-Vorkurs */
  leichter?: { stufe: Stufe; einheit: string };
};

/** Neuer Test (ohne Stufen sofort fertig). */
export const starteEinstufung = (kurs: string, stufen: readonly Stufe[]): EinstufungsStand => ({
  kurs,
  stufen,
  ebene: 0,
  anzahl: hoechstens(stufen),
  verlauf: [],
  fertig: stufen.length === 0,
});

/** Stufe, für die die nächste Aufgabe gebraucht wird (`null`, wenn der Test fertig ist). */
export const bedarf = (st: EinstufungsStand): Stufe | null => (st.fertig ? null : (st.stufen[st.ebene] ?? null));

function zaehle(st: Pick<EinstufungsStand, 'verlauf'>, stufe: Stufe) {
  const v = st.verlauf.filter((x) => x.stufe === stufe);
  return { gesamt: v.length, richtig: v.filter((x) => x.richtig).length };
}

/** Stufe gekonnt: genug Aufgaben, ≥ 2/3 richtig. */
export function gekonnt(st: Pick<EinstufungsStand, 'verlauf'>, stufe: Stufe): boolean {
  const z = zaehle(st, stufe);
  return z.gesamt >= EINSTUFUNG_MINDESTENS && z.richtig * EINSTUFUNG_GEKONNT.nenner >= z.gesamt * EINSTUFUNG_GEKONNT.zaehler;
}

/** Aufgabe ohne Auswahl: legen, füllen oder schreiben. */
export const ohneWahl = (a: Aufgabe): boolean =>
  a.typ === 'luecke' ? !a.optionen?.length : ['wortbank', 'satzbau', 'frei', 'formen', 'hoeren_schreiben'].includes(a.typ);

/**
 * Nächste noch nicht gestellte Aufgabe der aktuellen Stufe: die Einheiten der Bank im Wechsel (erste und letzte umspannen die
 * Stufe), innerhalb davon möglichst eine andere Art als bisher, sonst die Reihenfolge der Bank. War auf dieser Stufe noch
 * keine ohne Auswahl dabei, ist es die letzte, bevor geurteilt wird.
 */
export function waehle(st: EinstufungsStand, bank: readonly Kandidat[]): Kandidat | null {
  const stufe = bedarf(st);
  if (!stufe) return null;
  const hier = st.verlauf.filter((v) => v.stufe === stufe);
  const gestellt = new Set(st.verlauf.map((v) => v.schluessel));
  const offen = bank.filter((k) => k.stufe === stufe && !gestellt.has(k.aufgabe.schluessel));
  const ohne = hier.length >= EINSTUFUNG_MINDESTENS - 1 && !hier.some((v) => v.ohneWahl) ? offen.filter((k) => ohneWahl(k.aufgabe)) : [];
  const schon = (k: Kandidat) =>
    100 * hier.filter((v) => v.einheit === k.einheit).length + hier.filter((v) => v.typ === k.aufgabe.typ).length;
  return (ohne.length ? ohne : offen).reduce<Kandidat | null>((a, k) => (a && schon(a) <= schon(k) ? a : k), null);
}

/** Ende ohne weitere Aufgabe (keine Aufgabe auf der aktuellen Stufe). */
export const beende = (st: EinstufungsStand): EinstufungsStand => ({ ...st, fertig: true });

/** Antwort auf eine Aufgabe einrechnen; nach der letzten Aufgabe einer Stufe geht es höher oder der Einstieg steht fest. */
export function beantworte(st: EinstufungsStand, k: Kandidat, urteil: Urteil): EinstufungsStand {
  if (st.fertig) return st;
  const { aufgabe, stufe, einheit } = k;
  const eintrag = { schluessel: aufgabe.schluessel, stufe, einheit, typ: aufgabe.typ, ohneWahl: ohneWahl(aufgabe) };
  const neu = { ...st, verlauf: [...st.verlauf, { ...eintrag, richtig: urteil !== 'falsch' }] };
  if (zaehle(neu, stufe).gesamt < EINSTUFUNG_MINDESTENS) return neu;
  return gekonnt(neu, stufe) && st.stufen[st.ebene + 1] ? { ...neu, ebene: st.ebene + 1 } : beende(neu);
}

/** Ergebnis: erste nicht gekonnte Stufe (sonst die oberste) und ihre erste Einheit aus dem Kursverzeichnis. */
export function ergebnis(st: EinstufungsStand, einheiten: readonly { schluessel: string; stufe: Stufe }[]): EinstufungsErgebnis | null {
  if (!st.verlauf.length || !st.stufen.length) return null;
  const stufe = st.stufen.find((s) => !gekonnt(st, s)) ?? (st.stufen.at(-1) as Stufe);
  const erste = (s: Stufe | undefined) => einheiten.find((e) => e.stufe === s);
  const einheit = erste(stufe)?.schluessel;
  const darunter = st.stufen[st.stufen.indexOf(stufe) - 1];
  // Die Stufe darunter ist gekonnt: Ihr Schrift-Vorkurs wäre kein Einstieg mehr
  const tiefer = einheiten.find((e) => e.stufe === darunter && !istVorkursEinheit(e.schluessel)) ?? erste(darunter);
  return {
    stufe,
    ...(einheit ? { einheit } : {}),
    richtig: st.verlauf.filter((v) => v.richtig).length,
    gesamt: st.verlauf.length,
    stufen: st.stufen.map((s) => ({ stufe: s, ...zaehle(st, s) })).filter((s) => s.gesamt),
    ...(tiefer ? { leichter: { stufe: tiefer.stufe, einheit: tiefer.schluessel } } : {}),
  };
}

type SprachStufe = (typeof SPRACH_STUFEN)[number];
const istSprachStufe = (s: Stufe): s is SprachStufe => (SPRACH_STUFEN as readonly Stufe[]).includes(s);

/**
 * Ereignis `einstufung` (ADR 0038) zum Ergebnis; Gerät, Nummer, Zeit und Lerntag ergänzt der Ausgang. Nur für die Stufen der
 * Sprachkurse (A1–C1, wie das Ereignis-Schema) – sonst `null`.
 */
export function einstufungsEreignis(kurs: string, e: EinstufungsErgebnis): EreignisEntwurf | null {
  if (!istSprachStufe(e.stufe)) return null;
  return {
    art: 'einstufung',
    daten: { kurs, stufe: e.stufe, ...(e.einheit ? { einheit: e.einheit } : {}), richtig: e.richtig, gesamt: e.gesamt },
  };
}

/**
 * Kandidaten aus den Lektionen einer Einheit: nur Typen aus `EINSTUFUNG_TYPEN`, Hörübungen nur mit Clip und wenn Hören an
 * ist; gemischt mit festem Startwert (gleiche Bank auf jedem Gerät).
 */
export function kandidatenAus(
  einheit: { schluessel: string; stufe: Stufe },
  lektionen: readonly Pick<Lektion, 'aufgaben'>[],
  { hoeren = true }: { hoeren?: boolean } = {},
): Kandidat[] {
  const passend = lektionen
    .flatMap((l) => l.aufgaben)
    .filter((a) => istImplementiert(a.typ) && EINSTUFUNG_TYPEN.includes(a.typ))
    .filter((a) => !istHoerTyp(a.typ) || (hoeren && !istStumm(a)));
  return mische(passend, `einstufung:${einheit.schluessel}`).map((aufgabe) => ({
    aufgabe,
    stufe: einheit.stufe,
    einheit: einheit.schluessel,
  }));
}

/** Schrift-Vorkurs (`<kurs>.a1.e00-<ausgang>`): Schriftübungen ohne Kandidaten des Einstufungstests. */
export const istVorkursEinheit = (schluessel: string): boolean => /\.e00(?:-[a-z]{2})?$/.test(schluessel);

/**
 * Einheiten, deren Pakete für eine Stufe geladen werden: die erste und die letzte der Stufe (sie umspannen die Stufe), ohne
 * Schrift-Vorkurse – sonst wäre in A1 der Vorkurs die erste Einheit und die Bank käme fast ganz aus der letzten (Stufe C).
 */
export function einheitenFuer<E extends { schluessel: string; stufe: Stufe }>(einheiten: readonly E[], stufe: Stufe): E[] {
  const der = einheiten.filter((e) => e.stufe === stufe && !istVorkursEinheit(e.schluessel));
  const erste = der[0];
  const letzte = der.at(-1);
  return !erste ? [] : letzte && letzte !== erste ? [erste, letzte] : [erste];
}

/** Stufen des Kurses aufsteigend, wie sie im Kursverzeichnis vorkommen. */
export const stufenAus = (einheiten: readonly { stufe: Stufe }[]): Stufe[] => [...new Set(einheiten.map((e) => e.stufe))];
