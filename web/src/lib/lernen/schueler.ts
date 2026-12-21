/**
 * Gemeinsame Regeln für Anmeldung, Schülertabelle und Beitrag (ADR 0054) – rein, ohne Datenbank, ohne `server-only`.
 */
import { ibanImSepaRaum, KLASSEN, SEPA_LAENDER } from '@/lib/validierung/formulare/voranmeldung';

/**
 * `SEPA_LAENDER` (Länderkennungen der IBAN im SEPA-Raum, Quelle EPC) und `ibanImSepaRaum` stehen wie `KLASSEN` im Schema
 * der Anmeldung, das sie prüft (ein Import von dort hierher wäre ein Zyklus) – hier mit ausgegeben, damit die Regeln zu
 * Anmeldung und Beitrag an einer Stelle zu finden sind.
 */
export { ibanImSepaRaum, KLASSEN, SEPA_LAENDER };
export type Klasse = (typeof KLASSEN)[number];

/**
 * Klassen der Verwaltung: die drei Klassen des Papierformulars und „OÖ“ aus der bisherigen Tabelle der Gemeinde. Was „OÖ“
 * ausgeschrieben heißt und ab wann es gilt, ist offen (M-126); öffentlich wird es deshalb nicht angeboten.
 */
export const KLASSEN_VERWALTUNG = [...KLASSEN, 'oo'] as const;
export type KlasseVerwaltung = (typeof KLASSEN_VERWALTUNG)[number];

/**
 * Monatlicher Kursbeitrag in Cent je Klasse. Quelle: Papier-Anmeldeformular der Gemeinde („Öğrenci kayıt formu“, vom
 * Nutzer geliefert am 21.12.2026): Anasınıfı 25 €, Hazırlık sınıfı 20 €, Temel Eğitim sınıfı 20 € monatlich.
 * Bestätigung durch den Vorstand offen (M-125); „OÖ“ hat keinen Betrag auf dem Formular.
 */
export const KURSBEITRAG_CENT: Readonly<Record<Klasse, number>> = {
  kindergarten: 2500,
  vorbereitung: 2000,
  grundkurs: 2000,
};

/** Betrag in Euro ohne Nachkommastellen, wenn glatt („25“), sonst mit Komma („12,50“). */
export function euro(cent: number): string {
  return cent % 100 === 0 ? String(cent / 100) : (cent / 100).toFixed(2).replace('.', ',');
}

export const ELTERN_ROLLEN = ['mutter', 'vater', 'sorgeberechtigt'] as const;
export type ElternRolle = (typeof ELTERN_ROLLEN)[number];

/**
 * Beispiel-IBAN aus der Dokumentation der Deutschen Bundesbank (gültige Prüfziffer, auch in `tests/unit/girocode.test.ts`).
 * In der Vorführung (öffentliche Testadresse, ADR 0052) nimmt das Formular nur sie an – echte Bankverbindungen gehören
 * dort nicht hin.
 */
export const BEISPIEL_IBANS: readonly string[] = ['DE02120300000000202051'];

/** IBAN ohne Leerzeichen, in Großbuchstaben. */
export function ibanNormal(roh: string): string {
  return roh.replace(/\s+/g, '').toUpperCase();
}

/** Maskierte IBAN für Listen und Tabellen: Land + Prüfziffer und die letzten vier Stellen („DE02 •••• 2051“). */
export function ibanMaskiert(roh: string | null | undefined): string {
  const iban = ibanNormal(roh ?? '');
  if (iban.length < 8) return iban ? '••••' : '';
  return `${iban.slice(0, 4)} •••• ${iban.slice(-4)}`;
}

/** Alter in ganzen Jahren am Stichtag (JJJJ-MM-TT); null ohne gültiges Geburtsdatum. */
export function alterAm(geburtsdatum: string | null | undefined, stichtag: string): number | null {
  if (!geburtsdatum || !/^\d{4}-\d{2}-\d{2}$/.test(geburtsdatum) || !/^\d{4}-\d{2}-\d{2}$/.test(stichtag)) return null;
  const [gj, gm, gt] = geburtsdatum.split('-').map(Number);
  const [sj, sm, st] = stichtag.split('-').map(Number);
  let alter = sj - gj;
  if (sm < gm || (sm === gm && st < gt)) alter -= 1;
  return alter >= 0 ? alter : null;
}
