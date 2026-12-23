/**
 * Verwaltung „Lernen und Aufnahme“ (O-L01, H-L01…L05): reine Funktionen ohne Datenbank – unit-getestet in
 * `tests/unit/lernen-verwaltung.test.ts`. Die Dienste und Actions setzen sie mit Daten zusammen.
 */
import { MIN_ERWACHSENE, MINDESTALTER_UNTERGRENZE } from '@/lib/chat/regeln';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { anzeigenameAus } from '@/lib/konto/regeln';
import { ELTERN_ROLLEN, ibanNormal, type ElternRolle } from './schueler';

export const KURSARTEN = ['elifbe', 'kuran', 'tecvid', 'ilmihal', 'hifz'] as const;
export type Kursart = (typeof KURSARTEN)[number];

/** Wochentage in der Reihenfolge der Woche (Montag zuerst); Werte wie `Date.getUTCDay` (0 = Sonntag). */
export const WOCHENTAGE_REIHE = [1, 2, 3, 4, 5, 6, 0] as const;

/** S-06: Der Chat ist höchstens von 08:00 bis 20:00 Uhr offen; die Gruppe darf das Fenster nur verkleinern. */
export const CHAT_FRUEHESTENS = '08:00';
export const CHAT_SPAETESTENS = '20:00';
/** Höchstes einstellbares Chat-Mindestalter (ab 16 entfällt die Elterneinwilligung). */
export const CHAT_MINDESTALTER_HOECHSTENS = 18;
export { MIN_ERWACHSENE, MINDESTALTER_UNTERGRENZE };

/** Löschfrist für unbestätigte Registrierungen (Tage ohne Bestätigung der Adresse). */
export const UNBESTAETIGT_TAGE = 7;

const UHRZEIT = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;

export function istUhrzeit(wert: string): boolean {
  return UHRZEIT.test(wert);
}

/** Gültiger Kalendertag „JJJJ-MM-TT“ (kein 31. Februar). */
export function istDatum(wert: string): boolean {
  if (!DATUM.test(wert)) return false;
  const d = new Date(`${wert}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === wert;
}

/** S-06: Chatfenster gültig? Beginn vor Ende, beides innerhalb 08:00–20:00. */
export function chatFensterGueltig(von: string, bis: string): boolean {
  if (!istUhrzeit(von) || !istUhrzeit(bis)) return false;
  return von >= CHAT_FRUEHESTENS && bis <= CHAT_SPAETESTENS && von < bis;
}

/**
 * Tag des 16. Geburtstags aus dem Geburtsdatum (für die Einwilligungslogik, Art. 8 DSGVO). Wer am 29. Februar geboren
 * ist, wird in einem Nicht-Schaltjahr am 1. März 16 (der Tag nach dem 28. Februar). null bei ungültigem Datum.
 */
export function sechzehnAus(geburtsdatum: string): string | null {
  if (!istDatum(geburtsdatum)) return null;
  const [j, m, t] = geburtsdatum.split('-').map(Number);
  const ziel = new Date(Date.UTC(j + 16, m - 1, t, 12));
  // Überlauf (29.02. → 01.03.) ergibt sich aus Date.UTC von selbst
  return ziel.toISOString().slice(0, 10);
}

export type ChatLage = 'aus' | 'zuWenigeErwachsene' | 'bereit';

/** S-02: Lage des Gruppenchats für die Anzeige (erzwungen wird sie im Chat-Dienst). */
export function chatLage(chatModus: 'aus' | 'nur_lehrkraft' | 'offen', erwachsene: number): { lage: ChatLage; fehlen: number } {
  const fehlen = Math.max(0, MIN_ERWACHSENE - erwachsene);
  if (chatModus === 'aus') return { lage: 'aus', fehlen };
  return { lage: fehlen > 0 ? 'zuWenigeErwachsene' : 'bereit', fehlen };
}

/** Zeitraum für eine Terminserie: höchstens ein Jahr (Schutz vor versehentlich riesigen Serien). */
export const TERMINE_HOECHSTENS_TAGE = 366;

export function tageZwischen(von: string, bis: string): number {
  return Math.round((Date.parse(`${bis}T12:00:00Z`) - Date.parse(`${von}T12:00:00Z`)) / 86_400_000);
}

/**
 * Sortieren im Lehrplan: Stufe `id` an die Stelle `nach` setzen (0 = oben), die übrigen rücken nach. Die Werte der Reihenfolge
 * bleiben dieselben, nur neu verteilt. Ergebnis: die Stufen, deren Wert sich ändert; leer bei unbekannter ID, Stelle außerhalb
 * der Liste oder ohne Änderung. `stufen` ist nach Reihenfolge sortiert.
 */
export function umgeordnet(
  stufen: readonly { id: string; reihenfolge: number }[],
  id: string,
  nach: number,
): { id: string; reihenfolge: number }[] {
  const von = stufen.findIndex((s) => s.id === id);
  if (von < 0 || nach < 0 || nach >= stufen.length) return [];
  const neu = stufen.toSpliced(von, 1).toSpliced(nach, 0, stufen[von]);
  return neu.flatMap((s, i) => (s.id === stufen[i].id ? [] : [{ id: s.id, reihenfolge: stufen[i].reihenfolge }]));
}

/** Nächste freie Reihenfolge am Ende einer Kursart. */
export function naechsteReihenfolge(stufen: readonly { reihenfolge: number }[]): number {
  return stufen.reduce((max, s) => Math.max(max, s.reihenfolge), 0) + 1;
}

/** Personendaten einer/eines Lernenden – nur verschlüsselt gespeichert (G-07). */
export type LernendeDaten = {
  vorname: string;
  nachname: string;
  geburtsdatum: string | null;
  geschlecht?: string | null;
  strasse?: string | null;
  plz?: string | null;
  ort?: string | null;
  /** Klasse (kindergarten, vorbereitung, grundkurs; in der Verwaltung zusätzlich `oo`, siehe `lib/lernen/schueler.ts`). */
  klasse?: string | null;
  geschwister?: string | null;
  /**
   * Eltern laut Anmeldung. `rolle`: Mutter, Vater oder andere sorgeberechtigte Person (Papierformular „Anne/Baba“).
   * `quelle`: woher die Angabe stammt – nur Adressen aus der Voranmeldung (fehlend = Altbestand = Voranmeldung) sparen
   * die Freigabe durch eine zweite Person (N4, `lib/konto/eltern-freigabe.ts`); in der Verwaltung erfasste nie.
   */
  eltern?: {
    name: string;
    telefon?: string | null;
    email?: string | null;
    rolle?: string | null;
    quelle?: 'voranmeldung' | 'verwaltung' | null;
  }[];
  /** Allergien/chronische Erkrankungen (Art. 9 DSGVO): nur mit ausdrücklicher Einwilligung, nur verschlüsselt (ADR 0054). */
  gesundheit?: string | null;
  /** SEPA-Lastschriftmandat für den Kursbeitrag (ADR 0054). Volle IBAN nur mit `lernende.bankdaten.lesen` und Audit. */
  sepa?: { kontoinhaber: string; bank: string; iban: string; erteiltAm: string | null } | null;
  /**
   * Einwilligungen aus der Anmeldung (Schlüssel → Nachweis), damit der Nachweis die Löschung des Eingangs (Kaskade auf
   * `einwilligung`) überdauert. Lesen nur über {@link leseEinwilligungen} (Altbestand tolerant).
   */
  einwilligungen?: Record<string, EinwilligungNachweis> | null;
};

/** Herkunft eines Einwilligungsnachweises: Online-Formular (Voranmeldung) oder unterschriebenes Papierformular. */
export type EinwilligungQuelle = 'formular' | 'papier';

/**
 * Nachweis einer Einwilligung (Art. 7 Abs. 1 DSGVO). Aus der Voranmeldung im Internet (`quelle` 'formular' oder ohne
 * `quelle` = Altbestand): dieselben Angaben wie die Zeile der Tabelle `einwilligung` des Eingangs – Zeitpunkt (ISO),
 * Textversion (SHA-256 genau des angezeigten Wortlauts) und Sprache. Vom Papierformular (`quelle: 'papier'`, beim Import
 * der Google-Tabelle von der Verwaltung bestätigt): Zeitpunkt der Übernahme, ohne Textversion und Sprache – der Nachweis
 * ist das unterschriebene Papier.
 */
export type EinwilligungNachweis =
  | { erteiltAm: string; textVersion: string; sprache: string; quelle?: 'formular' }
  | { erteiltAm: string; textVersion: null; sprache: null; quelle: 'papier' };

/** Gelesener Nachweis: Altbestand (nur Zeitpunkt) ohne Textversion und Sprache; `quelle` nur, wenn gespeichert. */
export type EinwilligungGelesen = {
  erteiltAm: string;
  textVersion: string | null;
  sprache: string | null;
  quelle?: EinwilligungQuelle;
};

/**
 * Einwilligungen eines Datensatzes tolerant lesen: Objektform ({@link EinwilligungNachweis}) wie gespeichert; Altbestand
 * als bloßer Zeitpunkt (Schlüssel → ISO-Text) mit `textVersion`/`sprache` null; eine unbekannte `quelle` fällt weg (der
 * Nachweis bleibt), alles andere ohne Zeitpunkt fällt weg.
 */
export function leseEinwilligungen(wert: unknown): Record<string, EinwilligungGelesen> {
  if (!wert || typeof wert !== 'object' || Array.isArray(wert)) return {};
  const aus: Record<string, EinwilligungGelesen> = {};
  for (const [schluessel, v] of Object.entries(wert as Record<string, unknown>)) {
    if (typeof v === 'string') {
      if (v) aus[schluessel] = { erteiltAm: v, textVersion: null, sprache: null };
      continue;
    }
    if (!v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    if (typeof o.erteiltAm !== 'string' || !o.erteiltAm) continue;
    aus[schluessel] = {
      erteiltAm: o.erteiltAm,
      textVersion: typeof o.textVersion === 'string' ? o.textVersion : null,
      sprache: typeof o.sprache === 'string' ? o.sprache : null,
      ...(o.quelle === 'formular' || o.quelle === 'papier' ? { quelle: o.quelle } : {}),
    };
  }
  return aus;
}

/**
 * Kalendertag „JJJJ-MM-TT“ in Berliner Zeit für einen gespeicherten Zeitpunkt (ISO, z. B. `sepa.erteiltAm` aus der
 * Anmeldung) – nicht der UTC-Tag: „2026-12-20T23:30:00.000Z“ ist in Berlin schon der 21. Dezember. Ein bloßer
 * Kalendertag (Altbestand) bleibt, wie er ist. null, wenn sich kein Tag lesen lässt.
 */
export function kalendertagBerlin(wert: string | null | undefined): string | null {
  if (!wert) return null;
  if (istDatum(wert)) return wert;
  if (!/^\d{4}-\d{2}-\d{2}T/.test(wert)) return null;
  const ms = Date.parse(wert);
  return Number.isNaN(ms) ? null : berlinerDatum(new Date(ms));
}

export type ElternKontakt = { name: string; email: string };

const text = (w: unknown): string => (typeof w === 'string' ? w.trim() : '');

/**
 * Lernende aus einer Voranmeldung (O-L01): Personendaten für das Chiffrat, Anzeigename (Vorname + Initial, S-14),
 * Tag des 16. Geburtstags und die Eltern mit E-Mail-Adresse (für die Einladung). null, wenn Vor- oder Nachname fehlt.
 * Anmeldung mit Beitrag (ADR 0054): Rolle je Elternteil (Quelle „voranmeldung“), Gesundheitsangaben nur mit ihrer
 * Einwilligung, SEPA-Mandat nur mit IBAN und erteiltem Mandat (IBAN normalisiert). `einwilligungen` (Schlüssel →
 * Zeitpunkt, Textversion und Sprache aus der Tabelle `einwilligung` des Eingangs) wandern mit, damit der Nachweis die
 * Löschung des Eingangs überdauert; der Zeitpunkt des Mandats ist `sepa.erteiltAm`.
 */
export function lernendeAusVoranmeldung(
  daten: Record<string, unknown>,
  einwilligungen: Record<string, EinwilligungNachweis> = {},
): {
  daten: LernendeDaten;
  anzeigename: string;
  sechzehnAm: string | null;
  eltern: ElternKontakt[];
} | null {
  const vorname = text(daten.vorname);
  const nachname = text(daten.nachname);
  if (!vorname || !nachname) return null;
  const geburtsdatum = istDatum(text(daten.geburtsdatum)) ? text(daten.geburtsdatum) : null;
  const rolle = (w: unknown): ElternRolle | null => ELTERN_ROLLEN.find((r) => r === text(w)) ?? null;
  const elternListe = [1, 2]
    .map((n) => ({
      name: text(daten[`eltern${n}Name`]),
      telefon: text(daten[`eltern${n}Telefon`]) || null,
      email: text(daten[`eltern${n}Email`]).toLowerCase() || null,
      rolle: rolle(daten[`eltern${n}Rolle`]),
      quelle: 'voranmeldung' as const,
    }))
    .filter((e) => e.name);
  const gesundheit = daten.einwilligungGesundheit === 'ja' ? text(daten.gesundheit) : '';
  const iban = daten.einwilligungSepa === 'ja' ? ibanNormal(text(daten.iban)) : '';
  return {
    daten: {
      vorname,
      nachname,
      geburtsdatum,
      geschlecht: text(daten.geschlecht) || null,
      strasse: text(daten.strasse) || null,
      plz: text(daten.plz) || null,
      ort: text(daten.ort) || null,
      klasse: text(daten.klasse) || null,
      geschwister: text(daten.geschwister) || null,
      eltern: elternListe,
      ...(gesundheit ? { gesundheit } : {}),
      ...(iban
        ? {
            sepa: {
              kontoinhaber: text(daten.kontoinhaber),
              bank: text(daten.bank),
              iban,
              erteiltAm: einwilligungen['voranmeldung.einwilligung.sepa']?.erteiltAm ?? null,
            },
          }
        : {}),
      ...(Object.keys(einwilligungen).length ? { einwilligungen } : {}),
    },
    anzeigename: anzeigenameAus(`${vorname} ${nachname}`),
    sechzehnAm: geburtsdatum ? sechzehnAus(geburtsdatum) : null,
    eltern: elternListe.filter((e): e is typeof e & { email: string } => Boolean(e.email)).map((e) => ({ name: e.name, email: e.email })),
  };
}

/**
 * Vorbelegte Gruppe bei der Aufnahme einer Voranmeldung mit gewünschtem Kurs (F-44): die erste aktive Gruppe dieses Kurses
 * in der Reihenfolge der Auswahlliste; ohne Kurs oder ohne passende Gruppe keine („später zuordnen“).
 */
export function gruppeFuerKurs(
  gruppen: readonly { id: string; kursId: string | null }[],
  kursId: string | null | undefined,
): string | null {
  if (!kursId) return null;
  return gruppen.find((g) => g.kursId === kursId)?.id ?? null;
}

/** Ist die Person am Stichtag mindestens 16? (Tag des 16. Geburtstags liegt nicht nach heute.) */
export function istMindestens16(sechzehnAm: string | null, heute: string): boolean {
  return sechzehnAm !== null && sechzehnAm <= heute;
}

export const GEMEINDE_ROLLEN = ['gemeinde', 'eltern', 'lehrkraft', 'schueler'] as const;
export type GemeindeRolleArt = (typeof GEMEINDE_ROLLEN)[number];

/**
 * Welche Gemeinde-Rollen darf ein Konto tragen? Kinderkonten (< 16, ohne E-Mail) nur `schueler`; Lehrkraft und Eltern
 * sind Erwachsenen vorbehalten. Ergebnis: bereinigte, eindeutige Liste in fester Reihenfolge oder ein Fehlerschlüssel.
 */
export function pruefeGemeindeRollen(
  rollen: readonly string[],
  istKind: boolean,
): { ok: true; rollen: GemeindeRolleArt[] } | { ok: false; fehler: 'kindRollen' | 'unbekannt' } {
  if (rollen.some((r) => !(GEMEINDE_ROLLEN as readonly string[]).includes(r))) return { ok: false, fehler: 'unbekannt' };
  const eindeutig = GEMEINDE_ROLLEN.filter((r) => rollen.includes(r));
  if (istKind && eindeutig.some((r) => r !== 'schueler')) return { ok: false, fehler: 'kindRollen' };
  return { ok: true, rollen: eindeutig };
}

/** Zustand eines Löschantrags: Frist läuft noch oder ist abgelaufen (dann darf „jetzt löschen“). */
export function loeschZustand(loeschenAb: Date | null, jetzt: Date): 'kein' | 'laeuft' | 'faellig' {
  if (!loeschenAb) return 'kein';
  return loeschenAb.getTime() <= jetzt.getTime() ? 'faellig' : 'laeuft';
}
