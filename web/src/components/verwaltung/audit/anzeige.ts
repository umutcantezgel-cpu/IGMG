import { datumLang, uhrzeit } from '@/lib/i18n/format';

/**
 * Anzeige-Hilfen des Audit-Logs (C13). Rein und ohne Datenbank: Texte kommen als Zeichenketten herein, damit die
 * Funktionen ohne Sprachkontext prüfbar sind.
 */

/** Die ersten acht Zeichen einer ID mit Auslassungszeichen (Ziel-Spalte, „gekürzte ID“). */
export function kurzeId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

/** Zeitpunkt in Europe/Berlin, z. B. „Di., 28. Juli 2026, 18:30 Uhr“ (K-05, Formatierer aus lib/i18n/format). */
export function zeitpunktText(zeitpunkt: Date): string {
  return `${datumLang(zeitpunkt, 'de')}, ${uhrzeit(zeitpunkt, 'de')}`;
}

/** Benutzer: „System/Besucher“ ohne Konto, sonst Name und E-Mail; „Konto nicht mehr vorhanden“, wenn das Konto fehlt. */
export function benutzerAnzeige(
  eintrag: { benutzerId: string | null; benutzerName: string | null; benutzerEmail: string | null },
  texte: { system: string; kontoFehlt: string },
): { haupt: string; zweit: string | null } {
  if (eintrag.benutzerId === null) return { haupt: texte.system, zweit: null };
  if (eintrag.benutzerName === null) return { haupt: texte.kontoFehlt, zweit: null };
  return { haupt: eintrag.benutzerName, zweit: eintrag.benutzerEmail };
}

/** Ziel: Typ (übersetzt, sonst wie gespeichert) und gekürzte ID; `null`, wenn der Eintrag kein Ziel hat. */
export function zielAnzeige(
  zielTyp: string | null,
  zielId: string | null,
  typNamen: Readonly<Record<string, string>>,
  keinWert: string,
): { typ: string; kurz: string | null } | null {
  if (zielTyp === null && zielId === null) return null;
  let typ = keinWert;
  if (zielTyp !== null) typ = Object.hasOwn(typNamen, zielTyp) ? typNamen[zielTyp] : zielTyp;
  return { typ, kurz: zielId === null ? null : kurzeId(zielId) };
}

/** Gespeicherte Details als „Schlüssel=Wert“ in gespeicherter Reihenfolge; leer, wenn keine gespeichert sind. */
export function detailZeilen(details: Readonly<Record<string, string | number | boolean | null>> | null): string[] {
  if (details === null) return [];
  return Object.entries(details).map(([schluessel, wert]) => `${schluessel}=${String(wert)}`);
}

/** Vier Arten von Vorgängen für das Zeichen am Telefon: angesehen, Zugang, entfernt, geändert. */
export type AktionsArt = 'einsicht' | 'zugang' | 'entfernt' | 'aenderung';

export function aktionsArt(aktion: string): AktionsArt {
  if (/(gelesen|exportiert)$/.test(aktion)) return 'einsicht';
  if (/(geloescht|entfernt|papierkorb|widerrufen|gesperrt|verworfen|loeschantrag|entzogen)$/.test(aktion)) return 'entfernt';
  if (
    /^(anmeldung|abmeldung|zwei_faktor|einladung|konto\.(passwort|ersatzcodes|passkey|sitzungen|zwei_faktor|registriert|bestaetigt))/.test(
      aktion,
    )
  )
    return 'zugang';
  return 'aenderung';
}

type Buendelbar = { tag: string; aktion: string; benutzer: { haupt: string; zweit: string | null } };

/**
 * Protokoll am Telefon: nach Tagen, und am selben Tag stehen gleiche Vorgänge derselben Person zusammen. Die Reihenfolge
 * bleibt „neueste zuerst“ (ein Bündel steht dort, wo sein jüngster Eintrag steht); kein Eintrag geht verloren.
 */
export function nachTagen<Z extends Buendelbar>(zeilen: readonly Z[]): { tag: string; anzahl: number; buendel: Z[][] }[] {
  const tage = new Map<string, Map<string, Z[]>>();
  for (const z of zeilen) {
    const tag = tage.get(z.tag) ?? new Map<string, Z[]>();
    tage.set(z.tag, tag);
    const schluessel = JSON.stringify([z.aktion, z.benutzer.haupt, z.benutzer.zweit]);
    const buendel = tag.get(schluessel);
    if (buendel) buendel.push(z);
    else tag.set(schluessel, [z]);
  }
  return [...tage].map(([tag, gruppen]) => {
    const buendel = [...gruppen.values()];
    return { tag, anzahl: buendel.reduce((n, b) => n + b.length, 0), buendel };
  });
}

/** Montag der Woche eines Kalendertags „JJJJ-MM-TT“. */
export function wochenbeginn(tag: string): string {
  const d = new Date(`${tag}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
