import { z } from 'zod';
import { wennGueltig } from '@/lib/formulare/wizard';
import type { ElternRolle } from '@/lib/lernen/schueler';
import { ibanGueltig } from '@/lib/spenden/girocode';
import { TELEFON } from './veranstaltungsanmeldung';

/**
 * Schüler-Voranmeldung (B05, Blatt S20, design/StudentRegistration.dc.html) und digitales Anmeldeformular (ADR 0054,
 * Papierformular „Öğrenci kayıt formu“): Kinderdaten besonders schutzwürdig (G-07) – nur die Felder von Design und
 * Papier. Fehler sind Schlüssel unter `formulare.fehler`.
 *
 * Zwei Fassungen aus einer Fabrik (`voranmeldungSchemaFuer`): ohne Schalter `anmeldung_beitrag` die bisherigen vier
 * Schritte (plus Rolle je Elternteil), mit Schalter sechs Schritte wie das Papier – Gesundheit (Art. 9 DSGVO, nur mit
 * eigener Einwilligung), Kursbeitrag per SEPA-Lastschrift und das Einverständnis zur Anmeldung.
 */
const pflicht = (max: number) => z.string('pflicht').trim().min(1, 'pflicht').max(max, 'zuLang');
const optional = (max: number) => z.string().trim().max(max, 'zuLang').default('');
const email = z.string('pflicht').trim().max(254, 'zuLang').pipe(z.email('email'));
const telefon = z.string('pflicht').trim().min(1, 'pflicht').max(30, 'zuLang').regex(TELEFON, 'telefon');

/** Geburtsdatum als JJJJ-MM-TT: echtes Datum, nicht in der Zukunft, höchstens 18 Jahre zurück (Kinder und Jugendliche). */
const geburtsdatum = z
  .string('pflicht')
  .trim()
  .min(1, 'pflicht')
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'datum')
  .refine((s) => {
    const d = new Date(`${s}T12:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) return false;
    const heute = new Date();
    const grenze = new Date(Date.UTC(heute.getUTCFullYear() - 18, heute.getUTCMonth(), heute.getUTCDate()));
    return d <= heute && d >= grenze;
  }, 'datum');

export const KLASSEN = ['kindergarten', 'vorbereitung', 'grundkurs'] as const;
export const GESCHLECHTER = ['maennlich', 'weiblich'] as const;
/**
 * Rolle je Elternteil (Papier: „Anne“ / „Baba“) – dieselben Werte wie `ELTERN_ROLLEN` in `lib/lernen/schueler.ts`. Hier
 * nur über den Typ verbunden: `schueler.ts` liest `KLASSEN` aus dieser Datei, ein Laufzeit-Import zurück wäre ein Zyklus
 * (Gleichheit prüft `tests/unit/anmeldung-schema.test.ts`).
 */
export const ROLLEN = ['mutter', 'vater', 'sorgeberechtigt'] as const satisfies readonly ElternRolle[];
/** Vorbelegung wie auf dem Papier: erste Person Mutter, zweite Vater – frei änderbar. */
export const ROLLE_VORBELEGT = { 1: 'mutter', 2: 'vater' } as const satisfies Record<1 | 2, ElternRolle>;

/**
 * Länderkennungen der IBAN im SEPA-Raum – nur von dort kann der Verein per SEPA-Lastschrift einziehen. Quelle: European
 * Payments Council, „EPC list of countries and territories of the SEPA schemes“ (EPC409-09, Fassung 8.0 vom 24.12.2025):
 * die 27 EU-Staaten, die EWR-Staaten Island, Liechtenstein und Norwegen sowie Albanien, Andorra, Moldau, Monaco, Montenegro,
 * Nordmazedonien, San Marino, Schweiz, Serbien, Vereinigtes Königreich und Vatikanstadt. Die Gebiete der Liste führen
 * IBANs ihres Staates (französische Überseegebiete FR; Åland FI; Azoren, Madeira PT; Kanaren ES; Guernsey, Jersey, Isle of
 * Man GB) – außer Gibraltar mit eigener Kennung GI. Bei Änderungen der EPC-Liste hier nachziehen.
 *
 * Fachlich gehört die Liste zu `lib/lernen/schueler.ts` und wird dort mit ausgegeben; sie steht hier aus demselben Grund
 * wie `KLASSEN`: `schueler.ts` liest diese Datei zur Laufzeit, ein Import zurück wäre ein Zyklus.
 */
export const SEPA_LAENDER: readonly string[] = [
  /* EU */ 'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK',
  /* EWR außerhalb der EU */ 'IS LI NO',
  /* weitere Teilnehmer der SEPA-Verfahren */ 'AD AL CH GB GI MC MD ME MK RS SM VA',
]
  .join(' ')
  .split(' ');

/** Ob eine (normalisierte) IBAN aus dem SEPA-Raum stammt – geprüft wird nur die Länderkennung. */
export function ibanImSepaRaum(iban: string): boolean {
  return SEPA_LAENDER.includes(iban.slice(0, 2).toUpperCase());
}

const grundFelder = {
  sprache: z.enum(['de', 'tr', 'en'], 'ungueltig'),
  // Schritt 1: Kind
  klasse: z.enum(KLASSEN, 'pflicht'),
  geschlecht: z.enum(GESCHLECHTER, 'pflicht'),
  vorname: pflicht(100),
  nachname: pflicht(100),
  geburtsdatum,
  // Schritt 2: Adresse
  strasse: pflicht(120),
  plz: z
    .string('pflicht')
    .trim()
    .min(1, 'pflicht')
    .regex(/^\d{5}$/, 'plz'),
  ort: pflicht(80),
  // Schritt 3: Eltern (Elternteil 2 freiwillig; E-Mail nur geprüft, wenn angegeben). Die Rolle ist vorbelegt; fehlt sie
  // (Seite aus der Zeit vor dem Feld), gilt die Vorbelegung.
  eltern1Rolle: z.enum(ROLLEN, 'ungueltig').default(ROLLE_VORBELEGT[1]),
  eltern1Name: pflicht(100),
  eltern1Telefon: telefon,
  eltern1Email: email,
  eltern2Rolle: z.enum(ROLLEN, 'ungueltig').default(ROLLE_VORBELEGT[2]),
  eltern2Name: optional(100),
  eltern2Telefon: optional(30).refine((t) => t === '' || TELEFON.test(t), 'telefon'),
  eltern2Email: optional(254).refine((t) => t === '' || z.email().safeParse(t).success, 'email'),
  // Letzter Schritt: Zusatz und Einwilligungen
  geschwister: optional(500),
  ausgefuelltVon: pflicht(100),
  einwilligungKontakt: z.literal('ja', 'einwilligung'),
  einwilligungDatenschutz: z.literal('ja', 'einwilligung'),
};

/**
 * Felder des Papierformulars mit Schalter `anmeldung_beitrag`. Die IBAN braucht eine gültige Prüfziffer und eine
 * Länderkennung aus dem SEPA-Raum (`SEPA_LAENDER`). `nurIbans`: in der Vorführung (ADR 0052) nur diese IBANs (Beispiel der
 * Bundesbank) – echte Bankverbindungen gehören nicht auf die Testadresse. Gespeichert wird die IBAN normalisiert (ohne
 * Leerzeichen, Großbuchstaben).
 */
function beitragFelder(nurIbans?: readonly string[]) {
  return {
    // Gesundheit (Art. 9 DSGVO): freiwillig; die Einwilligung ist nur Pflicht, wenn etwas eingetragen ist (Regel unten)
    gesundheit: optional(500),
    einwilligungGesundheit: z.literal('ja', 'ungueltig').optional(),
    // Beitrag: SEPA-Lastschrift
    kontoinhaber: pflicht(100),
    bank: pflicht(100),
    iban: z
      .string('pflicht')
      .trim()
      .min(1, 'pflicht')
      .max(50, 'zuLang')
      .refine((s) => ibanGueltig(s) !== null, 'iban')
      .transform((s) => ibanGueltig(s) ?? s)
      // Vorführung zuerst: Dort hilft der Hinweis auf die Beispiel-IBAN mehr als der auf den SEPA-Raum
      .refine((s) => !nurIbans || nurIbans.includes(s), 'nurBeispielIban')
      // Gültige Prüfziffer reicht nicht: Lastschrift nur aus dem SEPA-Raum (z. B. keine TR-IBAN)
      .refine(ibanImSepaRaum, 'ibanSepa'),
    einwilligungSepa: z.literal('ja', 'einwilligung'),
    // Letzter Schritt: Einverständnis zur Anmeldung (Papier: „… bin mit der Anmeldung meines Kindes einverstanden“)
    einwilligungAnmeldung: z.literal('ja', 'einwilligung'),
  };
}

/** Ohne zweite Person keine Rolle für sie (die Vorbelegung „Vater“ allein ist keine Angabe). */
function ohneLeereRolle<T extends { eltern2Name: string; eltern2Rolle: ElternRolle }>(d: T) {
  return { ...d, eltern2Rolle: d.eltern2Name ? d.eltern2Rolle : undefined };
}

/** Bisherige Voranmeldung (Schalter aus) – auch der Export für bestehende Aufrufer. */
export const voranmeldungSchema = z.object(grundFelder).transform(ohneLeereRolle);
export type Voranmeldung = z.output<typeof voranmeldungSchema>;

function mitBeitrag(nurIbans?: readonly string[]) {
  return (
    z
      .object({ ...grundFelder, ...beitragFelder(nurIbans) })
      // Feldübergreifend (MUSTER 6b): Wer etwas zur Gesundheit einträgt, willigt eigens ein – oder lässt das Feld leer
      .refine((d) => d.gesundheit === '' || d.einwilligungGesundheit === 'ja', {
        path: ['einwilligungGesundheit'],
        message: 'gesundheitEinwilligung',
        when: wennGueltig('gesundheit', 'einwilligungGesundheit'),
      })
      // Nur gespeichert, was eingewilligt ist; eine Einwilligung ohne Angabe ist keine (nichts zu speichern, nichts zu belegen)
      .transform((d) => {
        const gesundheit = d.einwilligungGesundheit === 'ja' ? d.gesundheit : '';
        return { ...ohneLeereRolle(d), gesundheit, einwilligungGesundheit: gesundheit ? ('ja' as const) : undefined };
      })
  );
}
export type VoranmeldungMitBeitrag = z.output<ReturnType<typeof mitBeitrag>>;

/** Daten einer Einsendung: ohne Schalter die Grundfelder, mit Schalter zusätzlich Gesundheit, Beitrag und Anmeldung. */
export type VoranmeldungDaten = Voranmeldung & Partial<Omit<VoranmeldungMitBeitrag, keyof Voranmeldung>>;

/** Schema je Fassung – Seite (beim Bau) und Action (je Anfrage) fragen denselben Schalter. */
export function voranmeldungSchemaFuer(o: { beitrag: boolean; nurIbans?: readonly string[] }): z.ZodType<VoranmeldungDaten> {
  return o.beitrag ? mitBeitrag(o.nurIbans) : voranmeldungSchema;
}

const KIND = ['klasse', 'geschlecht', 'vorname', 'nachname', 'geburtsdatum'] as const;
const ADRESSE = ['strasse', 'plz', 'ort'] as const;
const ELTERN = [
  'eltern1Rolle',
  'eltern1Name',
  'eltern1Telefon',
  'eltern1Email',
  'eltern2Rolle',
  'eltern2Name',
  'eltern2Telefon',
  'eltern2Email',
] as const;
const ABSCHLUSS = ['geschwister', 'ausgefuelltVon', 'einwilligungKontakt', 'einwilligungDatenschutz'] as const;

/** Felder je Schritt (Reihenfolge wie im Design) – Grundlage für `wizardSchritt`. */
export const VORANMELDUNG_SCHRITTE = [KIND, ADRESSE, ELTERN, ABSCHLUSS] as const satisfies readonly (readonly (keyof Voranmeldung)[])[];

/** Mit Schalter `anmeldung_beitrag`: sechs Schritte in der Reihenfolge des Papiers. */
export const VORANMELDUNG_SCHRITTE_BEITRAG = [
  KIND,
  ADRESSE,
  ELTERN,
  ['gesundheit', 'einwilligungGesundheit'],
  ['kontoinhaber', 'bank', 'iban', 'einwilligungSepa'],
  [...ABSCHLUSS, 'einwilligungAnmeldung'],
] as const satisfies readonly (readonly (keyof VoranmeldungMitBeitrag)[])[];

export function voranmeldungSchritte(beitrag: boolean): readonly (readonly (keyof VoranmeldungMitBeitrag)[])[] {
  return beitrag ? VORANMELDUNG_SCHRITTE_BEITRAG : VORANMELDUNG_SCHRITTE;
}
