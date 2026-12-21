import { z } from 'zod';
import { ELTERN_ROLLEN, KLASSEN_VERWALTUNG } from '@/lib/lernen/schueler';
import { GESCHLECHTER_TABELLE } from '@/lib/lernen/tabelle';
import { istDatum } from '@/lib/lernen/verwaltung';
import { TELEFON } from './formulare/veranstaltungsanmeldung';

/**
 * Schülertabelle der Verwaltung (ADR 0054): Eingaben der Zellen, „Schüler/in hinzufügen“, Notiz, Abmeldung und Import.
 * Ein Schema für Client und Server (ADR 0005); Fehler sind Schlüssel unter `verwaltung.schuelertabelle.fehler`.
 */
export const NOTIZ_MAX = 1000;
export const GESUNDHEIT_MAX = 1000;
export const NR_MAX = 30;
export const NAME_MAX = 100;

const id = z.uuid('ungueltig');
const name = z.string('pflicht').trim().min(1, 'pflicht').max(NAME_MAX, 'zuLang');
/** Ein Wert der Liste oder leer; sonst „ungueltig“ (die Fehlermeldung der Vereinigung, nicht die allgemeine von Zod). */
const leerOder = <T extends readonly [string, ...string[]]>(werte: T) => z.union([z.enum(werte), z.literal('')], 'ungueltig');

/** Kalendertag „JJJJ-MM-TT“: echtes Datum, nicht in der Zukunft, nicht vor 1900; leer erlaubt. */
const geburtsdatum = z
  .string()
  .trim()
  .refine((s) => s === '' || (istDatum(s) && s >= '1900-01-01' && s <= new Date().toISOString().slice(0, 10)), 'datum');

const telefon = z
  .string()
  .trim()
  .max(30, 'zuLang')
  .refine((t) => t === '' || TELEFON.test(t), 'telefon');

const elternWert = z.object({
  name: z.string().trim().max(NAME_MAX, 'zuLang'),
  telefon,
  rolle: leerOder(ELTERN_ROLLEN),
});

/** Eine Zelle speichern: Feld und neuer Wert (E-Mail-Adressen nie – Vier-Augen-Regel in der Detailansicht). */
export const zellenEingabe = z.discriminatedUnion('feld', [
  z.object({ id, feld: z.literal('vorname'), wert: name }),
  z.object({ id, feld: z.literal('nachname'), wert: name }),
  z.object({ id, feld: z.literal('geburtsdatum'), wert: geburtsdatum }),
  z.object({ id, feld: z.literal('klasse'), wert: leerOder(KLASSEN_VERWALTUNG) }),
  z.object({ id, feld: z.literal('geschlecht'), wert: leerOder(GESCHLECHTER_TABELLE) }),
  z.object({ id, feld: z.literal('nr'), wert: z.string().trim().max(NR_MAX, 'zuLang') }),
  z.object({ id, feld: z.literal('formular'), wert: z.boolean('ungueltig') }),
  z.object({ id, feld: z.literal('gesundheit'), wert: z.string().trim().max(GESUNDHEIT_MAX, 'zuLang') }),
  z.object({ id, feld: z.literal('eltern1'), wert: elternWert }),
  z.object({ id, feld: z.literal('eltern2'), wert: elternWert }),
]);
export type ZellenEingabe = z.infer<typeof zellenEingabe>;
export type ZellenFeld = ZellenEingabe['feld'];

/** „Schüler/in hinzufügen“ (Papierformular abtippen): nur das Nötigste, der Rest direkt in der Tabelle. */
export const neueZeileSchema = z.object({
  vorname: name,
  nachname: name,
  klasse: leerOder(KLASSEN_VERWALTUNG),
  geschlecht: leerOder(GESCHLECHTER_TABELLE),
  geburtsdatum,
});
export type NeueZeile = z.infer<typeof neueZeileSchema>;

export const notizSchema = z.object({ id, text: z.string('pflicht').trim().min(1, 'pflicht').max(NOTIZ_MAX, 'zuLang') });
export const abmeldungSchema = z.object({ id, abmelden: z.boolean('ungueltig') });
export const idSchema = z.object({ id });

/** Optionen des Imports (Geschlecht für alle Zeilen, Klasse bei leerer Zelle). */
export const importOptionenSchema = z.object({
  geschlecht: leerOder(GESCHLECHTER_TABELLE).catch(''),
  klasseWennLeer: leerOder(KLASSEN_VERWALTUNG).catch(''),
});
