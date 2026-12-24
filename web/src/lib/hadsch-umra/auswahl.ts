import type { Locale } from '@/i18n/routing';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import type { Abflug, AbflugArt, HadschUmraZiel, Hinweis } from '@/lib/validierung/seiteninhalte/hadsch-umra';

/**
 * Auswahl für die Seite „Hadsch & Umra“ (Plan Marktstart P4): reine Funktionen ohne Datenbank und ohne Uhr – der Tag kommt
 * als Kalendertag JJJJ-MM-TT aus `heuteBerlin()` (statische Seite, stündlich neu). Vergleiche als Text genügen, weil alle
 * Daten im Format JJJJ-MM-TT vorliegen.
 */

/** Hinweise, deren letzter Tag `bis` noch nicht vorbei ist (inklusive heute), nach Frist sortiert. */
export function aktuelleHinweise<H extends Pick<Hinweis, 'bis'>>(hinweise: readonly H[], heute: string): H[] {
  return hinweise.filter((h) => h.bis >= heute).sort((a, b) => a.bis.localeCompare(b.bis));
}

/** Abflüge, deren Abflugtag heute oder später ist (vergangene Abflüge entfallen), nach Abflug sortiert. */
export function kommendeAbfluege<A extends Pick<Abflug, 'hin'>>(abfluege: readonly A[], heute: string): A[] {
  return abfluege.filter((a) => a.hin >= heute).sort((a, b) => a.hin.localeCompare(b.hin));
}

/** Kommende Abflüge je Art (Hadsch zuerst); Arten ohne Abflug entfallen. */
export function abfluegeNachArt(abfluege: readonly Abflug[], heute: string): { art: AbflugArt; eintraege: Abflug[] }[] {
  const kommend = kommendeAbfluege(abfluege, heute);
  return (['hadsch', 'umra'] as const)
    .map((art) => ({ art, eintraege: kommend.filter((a) => a.art === art) }))
    .filter((g) => g.eintraege.length > 0);
}

/** Linkziel für eine Seitensprache: Adresse (Rückfall auf die deutsche), Sprache des Ziels und ob sie abweicht. */
export function zielFuer(ziel: HadschUmraZiel, sprache: Locale): { href: string; zielSprache: Locale; rueckfall: boolean } {
  if (typeof ziel === 'string') return netzwerkZiel(ziel, sprache);
  // Die Hauptadresse `de` hat die Sprache `seitenSprache` (Standard Deutsch); tr/en sind eigene Fassungen
  const eigene = sprache === 'de' ? undefined : ziel[sprache];
  const zielSprache = eigene ? sprache : (ziel.seitenSprache ?? 'de');
  return { href: eigene ?? ziel.de, zielSprache, rueckfall: zielSprache !== sprache };
}

/** Flughafen-Codes einer Angabe („DUS/FRA“ → [„DUS“, „FRA“]); leer ohne Angabe. */
export function flughaefen(angabe: string | undefined): string[] {
  return angabe ? angabe.split('/').filter(Boolean) : [];
}

/** Laufende Nummer eines Kalendertags; Differenzen sind Tage, Sommerzeit und Schaltjahr zählen richtig */
const tagNr = (datum: string) => Date.parse(datum) / 86_400_000;

/** Bahn einer Reise auf der gemeinsamen Achse: Anteile 0 bis 1, Reisetage mit Hin- und Rückreisetag, Tage bis zum Abflug */
export type Reisebahn = { von: number; bis: number; reisetage: number; noch: number };

/**
 * Achse des Reisejahrs: ganze Monate vom laufenden bis zu dem der letzten Rückkehr, dazu je Abflug seine Bahn (Schlüssel ist der
 * Eintrag selbst). `null` ohne Abflug.
 */
export function reisejahr<A extends Pick<Abflug, 'hin' | 'rueck'>>(abfluege: readonly A[], heute: string) {
  if (!abfluege.length) return null;
  const letzter = abfluege.map((a) => a.rueck).reduce((a, b) => (a > b ? a : b));
  const monate: { monat: string; tage: number }[] = [];
  let [jahr, monat] = heute.split('-').map(Number) as [number, number];
  for (;;) {
    const m = `${jahr}-${String(monat).padStart(2, '0')}`;
    if (m > letzter.slice(0, 7)) break;
    monate.push({ monat: m, tage: new Date(Date.UTC(jahr, monat, 0)).getUTCDate() });
    [jahr, monat] = monat === 12 ? [jahr + 1, 1] : [jahr, monat + 1];
  }
  const beginn = tagNr(`${heute.slice(0, 7)}-01`);
  const laenge = monate.reduce((summe, m) => summe + m.tage, 0);
  const lage = (nr: number) => (nr - beginn) / laenge;
  return {
    monate,
    /** Mitte des heutigen Tages */
    heute: lage(tagNr(heute) + 0.5),
    bahnen: new Map<A, Reisebahn>(
      abfluege.map((a) => [
        a,
        {
          von: lage(tagNr(a.hin)),
          bis: lage(tagNr(a.rueck) + 1),
          reisetage: tagNr(a.rueck) - tagNr(a.hin) + 1,
          noch: tagNr(a.hin) - tagNr(heute),
        },
      ]),
    ),
  };
}
