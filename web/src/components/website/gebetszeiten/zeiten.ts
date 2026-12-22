import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { restzeit, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { GebetszeitenEinstellung } from '@/lib/validierung/einstellungen';
import type { BerechnungsMethode } from './EinstellungenPanel';

/** Zeitzone aller Gebetszeiten (K-08). */
const ZONE = 'Europe/Berlin';
const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** Platzhalter wie {name} in einem fertig übersetzten Text füllen. */
export function fuelle(vorlage: string, werte: Record<string, string>): string {
  return Object.entries(werte).reduce((text, [schluessel, wert]) => text.split(`{${schluessel}}`).join(wert), vorlage);
}

/** Platzhalter der Uhrzeit „HH:MM“ bis zur Hydrierung (Z-08): gleicher Aufbau wie die Zeit, zeigt keine Uhrzeit. */
export const ZEIT_PLATZHALTER = '––:––';

/**
 * Breitenmuster der Uhrzeit für `breite-nach-muster` (globals.css, Z-08): In tabellarischen Ziffern ist jede Zeit „HH:MM“
 * so breit wie dieses Muster, der Platzhalter steht damit schon im statischen HTML in der Größe der Zeit. Keine gültige
 * Uhrzeit, und es wird nie gezeigt (unsichtbar, nur als Attribut im HTML).
 */
export const ZEIT_BREITE = '88:88';

/**
 * Schlüssel des Blocks „nächstes Gebet“ (B-10, Z-08): Bis zum ersten echten Wechsel bleibt er gleich. So ersetzt der
 * erste Wert nach der Hydrierung nur die Texte der Elemente aus dem statischen HTML; ein neu eingehängtes Element wäre
 * ein später, größerer LCP-Kandidat. Erst ein echter Wechsel hängt den Block neu ein, damit die Einblendung neu startet.
 */
export function naechstesSchluessel(wechsel: string | null, gewechselt: boolean): string {
  return gewechselt && wechsel !== null ? wechsel : 'erster';
}

/** Kalendertag „JJJJ-MM-TT“ als „Di., 23. Jan. 2024“ (Format des Designs, Europe/Berlin). */
export function datumMitJahr(datum: string, sprache: Sprache): string {
  return new Intl.DateTimeFormat(LOCALE[sprache], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: ZONE,
  }).format(zeitpunkt(datum, '12:00'));
}

/** Monat „JJJJ-MM“ als ausgeschriebener Monatsname mit Jahr, z. B. „Januar 2024“. */
export function monatsname(monat: string, sprache: Sprache): string {
  return new Intl.DateTimeFormat(LOCALE[sprache], { month: 'long', year: 'numeric', timeZone: ZONE }).format(
    zeitpunkt(`${monat}-15`, '12:00'),
  );
}

/** Folgemonat „JJJJ-MM“, rechnet über den Jahreswechsel. */
export function folgemonat(monat: string): string {
  const [jahr, monatNummer] = monat.split('-').map(Number);
  const folge = new Date(Date.UTC(jahr, monatNummer, 1));
  return `${folge.getUTCFullYear()}-${String(folge.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Kalendertag „JJJJ-MM-TT“ als „01.01“ (Spalte „Datum“ im Design). */
export function tagKurz(datum: string): string {
  return `${datum.slice(8, 10)}.${datum.slice(5, 7)}`;
}

/** Kurzer Wochentag ohne Punkt, z. B. „Fr“ (Monatstafel). */
export function wochentagKurz(datum: string, sprache: Sprache): string {
  return new Intl.DateTimeFormat(LOCALE[sprache], { weekday: 'short', timeZone: ZONE }).format(zeitpunkt(datum, '12:00')).replace('.', '');
}

/** Restzeit bis zum nächsten Gebet als Text, z. B. „2 Std. 15 Min.“ oder „15 Min.“ (aufgerundet auf Minuten). */
export function restzeitText(restMs: number, vorlagen: { stunden: string; minuten: string }): string {
  const { stunden, minuten } = restzeit(restMs);
  return stunden > 0
    ? fuelle(vorlagen.stunden, { stunden: String(stunden), minuten: String(minuten) })
    : fuelle(vorlagen.minuten, { minuten: String(minuten) });
}

/** Dauer der sechs Abschnitte eines Gebetstages in Minuten (Imsak → Aufgang … Isha → Imsak), Summe 24 Stunden. */
export function abschnittsDauern(zeiten: Tageszeiten): number[] {
  const beginn = GEBETE.map((g) => minutenAus(zeiten[g]));
  return beginn.map((b, i) => (beginn[(i + 1) % beginn.length] - b + 1440) % 1440 || 1);
}

/**
 * Strichstärke nach Nähe (ADR 0055, „Größe über Gewicht“): was gleich beginnt, ist fett, was fern ist, licht. Die Ziffern der
 * Titelschrift sind in jeder Stärke gleich breit, der Wechsel verschiebt nichts.
 */
export function gewichtNachNaehe(minutenBis: number): number {
  return Math.round(Math.min(900, Math.max(400, 900 - (62 * minutenBis) / 60)));
}

/** Berechnungsmethode der Einstellung → Auswahl im Tab Einstellungen (nur die fünf Methoden des Designs). */
export const METHODEN_ANZEIGE: Partial<Record<GebetszeitenEinstellung['methode'], BerechnungsMethode>> = {
  Turkey: 'turkey',
  MuslimWorldLeague: 'mwl',
  NorthAmerica: 'isna',
  Egyptian: 'egypt',
  UmmAlQura: 'makkah',
};
