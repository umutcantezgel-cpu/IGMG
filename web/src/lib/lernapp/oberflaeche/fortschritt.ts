import { ABZEICHEN, type ErhaltenesAbzeichen } from '../ereignisse/abzeichen';
import { abgeschlosseneStufen, type SprachStufe } from '../ereignisse/stufen';
import { KURS_SLUGS, type KursSlug, RICHTUNGEN, type RichtungId, type Stufe, STUFEN } from '../kurse';
import { profilBereich } from '../lokal/db';
import { ladeBuchstaben } from './buchstaben';
import { frischAbgeleitet, heute, vorhandenesProfil } from './geraet';
import { rundeVon } from './kursverzeichnis';
import { type SerieAnzeige, serieVon } from './stand';

/**
 * Stand für die Seite „Fortschritt“ (PLAN §3.1, ADR 0043): Kennzahlen, Serie und Abzeichen aus den abgeleiteten Speichern
 * der lokalen Datenbank (ADR 0038) – ohne FSRS und ohne Zod; nur wenn sich die Ableitung geändert hat, rechnet
 * `frischAbgeleitet` neu. Nur für die Person auf diesem Gerät, ohne Vergleich mit anderen; Zahlen stehen statisch.
 */
export type FortschrittStand = {
  begonnen: boolean;
  /** Lerntage gesamt (nicht in Folge) */
  lerntage: number;
  xp: number;
  /** verschiedene geschaffte Lektionen, ohne Wiederholungsrunden (sonst stünde hier mehr als neben den Teppichen) */
  lektionen: number;
  /** geübte Karten (Wörter und Sätze) */
  karten: number;
  /** arabische Buchstaben, die in geschafften Lektionen vorkamen */
  buchstaben: number;
  heute: { xp: number; lektionen: number };
  serie: SerieAnzeige | null;
  /** erhaltene Abzeichen in der Reihenfolge des Katalogs */
  abzeichen: ErhaltenesAbzeichen[];
  /** abgeschlossene Stufen je Sprachkurs (ADR 0043 Nr. 5 „Stufe je Kurs“), Kurse in der Reihenfolge von `RICHTUNGEN` */
  stufen: StufenJeKurs[];
  /** Kurse mit geschafften Lektionen, der zuletzt geübte zuerst (für ihre Teppiche, `Werkschau`) */
  stuecke: KursStueck[];
};

export type StufenJeKurs = { kurs: RichtungId; stufen: SprachStufe[] };
/** Ein Kurs mit den Stufen, in denen schon etwas geschafft ist, und den Schlüsseln dieser Lektionen; beides zuletzt Geübtes zuerst */
export type KursStueck = { kurs: KursSlug; stufen: Stufe[]; lektionen: string[] };

export const LEERER_FORTSCHRITT: FortschrittStand = {
  begonnen: false,
  lerntage: 0,
  xp: 0,
  lektionen: 0,
  karten: 0,
  buchstaben: 0,
  heute: { xp: 0, lektionen: 0 },
  serie: null,
  abzeichen: [],
  stufen: [],
  stuecke: [],
};

/** Abgeschlossene Stufen je Sprachkurs aus geschafften Lektionen, nur Kurse mit mindestens einer Stufe (Reihenfolge `RICHTUNGEN`). */
export function stufenJeKurs(lektionen: Iterable<{ kurs: string; lektion: string; art: string }>): StufenJeKurs[] {
  const fertig = abgeschlosseneStufen(lektionen);
  return RICHTUNGEN.flatMap((kurs) => (fertig.get(kurs)?.length ? [{ kurs, stufen: fertig.get(kurs)! }] : []));
}

/**
 * Was in welchem Kurs geschafft ist, zuletzt Geübtes zuerst – erst die Kurse, darin ihre Stufen. Die Stufe steht im Schlüssel der
 * Lektion (`tr-aus-de.b1.e01.l01`). Ohne Koran-Arabisch: Er hat keinen Teppich.
 */
export function kursStuecke(lektionen: Iterable<{ kurs: string; lektion: string; zuletzt: string }>): KursStueck[] {
  const je = new Map<KursSlug, KursStueck>();
  for (const l of [...lektionen].sort((a, b) => b.zuletzt.localeCompare(a.zuletzt))) {
    const kurs = KURS_SLUGS.find((k) => k === l.kurs && k !== 'koran');
    const stufe = STUFEN.find((s) => s === l.lektion.split('.')[1]);
    if (!kurs || !stufe) continue;
    const stueck = je.get(kurs) ?? { kurs, stufen: [], lektionen: [] };
    if (!stueck.stufen.includes(stufe)) stueck.stufen.push(stufe);
    stueck.lektionen.push(l.lektion);
    je.set(kurs, stueck);
  }
  return [...je.values()];
}

export async function ladeFortschritt(jetzt = new Date()): Promise<FortschrittStand> {
  const { sp, profil } = await vorhandenesProfil();
  if (!profil) return LEERER_FORTSCHRITT;
  const p = await frischAbgeleitet(sp, profil);
  const lerntag = heute(jetzt);
  const bereich = profilBereich(p.id);
  const [tage, lektionen, karten, abzeichen, serie, buchstaben] = await Promise.all([
    sp.alle('tage', bereich),
    sp.alle('lektionen', bereich),
    sp.alle('karten', bereich),
    sp.alle('abzeichen', bereich),
    serieVon(sp, p.id, lerntag),
    ladeBuchstaben(sp, p.id),
  ]);
  const tag = tage.find((t) => t.tag === lerntag);
  const erhalten = new Map(abzeichen.map((a) => [a.abzeichen, a.am]));
  return {
    begonnen: tage.length > 0 || lektionen.length > 0,
    lerntage: tage.length,
    xp: tage.reduce((s, t) => s + t.xp, 0),
    lektionen: lektionen.filter((l) => l.lektion !== rundeVon(l.kurs)).length,
    karten: karten.length,
    buchstaben: new Set([...buchstaben.values()].flat()).size,
    heute: { xp: tag?.xp ?? 0, lektionen: tag?.lektionen ?? 0 },
    serie,
    abzeichen: ABZEICHEN.flatMap((a) => (erhalten.has(a.id) ? [{ id: a.id, tag: erhalten.get(a.id)! }] : [])),
    stufen: stufenJeKurs(lektionen),
    stuecke: kursStuecke(lektionen),
  };
}
