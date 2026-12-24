import { z } from 'zod';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { ABSTAENDE } from '@/lib/ehrenamt/reihe';
import { SYMBOLE } from '@/lib/ehrenamt/symbole';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { bereinige } from '@/lib/i18n/inhalt';

/**
 * Formular „Dienst“ der Verwaltung (Ehrenamt). Titel deutsch Pflicht, Übersetzungen freiwillig. Endet ein Dienst vor seinem Beginn,
 * meint das den nächsten Tag (`lib/ehrenamt/reihe.ts`); nur gleiche Zeiten sind ein Fehler. Fehler sind Schlüssel unter
 * `verwaltung.ehrenamt.fehler`.
 */
const echterTag = (d: string) => {
  const t = new Date(`${d}T12:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
};
const datum = z
  .string('datum')
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'datum')
  .refine(echterTag, 'datum');
const zeit = z
  .string('uhrzeit')
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'uhrzeit');
const titel = z.string().trim().max(80, 'zuLang').default('');
const beschreibung = z.string().trim().max(300, 'zuLang').default('');
const zahl = (von: number, bis: number, fehler: string) =>
  z
    .string(fehler)
    .trim()
    .regex(/^\d{1,3}$/, fehler)
    .transform(Number)
    .refine((n) => n >= von && n <= bis, fehler);

export const dienstSchema = z
  .object({
    titelDe: z.string('pflicht').trim().min(1, 'pflicht').max(80, 'zuLang'),
    titelTr: titel,
    titelEn: titel,
    beschreibungDe: beschreibung,
    beschreibungTr: beschreibung,
    beschreibungEn: beschreibung,
    symbol: z.enum(SYMBOLE, 'symbol'),
    datum,
    von: zeit,
    bis: zeit,
    plaetze: zahl(1, 30, 'plaetze'),
    ohneKonto: z.preprocess((w) => (w === '' || w == null ? '0' : w), zahl(0, 30, 'zahl')),
    veranstaltungId: z.union([z.literal(''), z.uuid('ungueltig')], 'ungueltig').default(''),
    abstand: z.enum(ABSTAENDE, 'ungueltig').default('einmal'),
    letzter: z.union([z.literal(''), datum], 'datum').default(''),
    sichtbar: z.enum(['zeigen', 'entwurf'], 'ungueltig').default('zeigen'),
    umfang: z.enum(['einer', 'folgende'], 'ungueltig').default('einer'),
  })
  .superRefine((w, ctx) => {
    if (w.von === w.bis) ctx.addIssue({ code: 'custom', path: ['bis'], message: 'gleicheZeit' });
    if (w.ohneKonto > w.plaetze) ctx.addIssue({ code: 'custom', path: ['ohneKonto'], message: 'mehrAlsPlaetze' });
    if (w.abstand !== 'einmal' && !w.letzter) ctx.addIssue({ code: 'custom', path: ['letzter'], message: 'letzterFehlt' });
    if (w.abstand !== 'einmal' && w.letzter && w.letzter < w.datum)
      ctx.addIssue({ code: 'custom', path: ['letzter'], message: 'letzterVorDatum' });
    if (!w.beschreibungDe && (w.beschreibungTr || w.beschreibungEn))
      ctx.addIssue({ code: 'custom', path: ['beschreibungDe'], message: 'pflicht' });
  });
export type DienstEingabe = z.infer<typeof dienstSchema>;

export const DIENST_FELDER = [
  'titelDe',
  'titelTr',
  'titelEn',
  'beschreibungDe',
  'beschreibungTr',
  'beschreibungEn',
  'symbol',
  'datum',
  'von',
  'bis',
  'plaetze',
  'ohneKonto',
  'veranstaltungId',
  'abstand',
  'letzter',
  'sichtbar',
  'umfang',
] as const;

/** Geprüfte Eingabe → was ein Dienst an jedem Tag gleich trägt */
export function dienstDaten(w: DienstEingabe) {
  return {
    titel: bereinige({ de: w.titelDe, tr: w.titelTr, en: w.titelEn }),
    beschreibung: w.beschreibungDe ? bereinige({ de: w.beschreibungDe, tr: w.beschreibungTr, en: w.beschreibungEn }) : null,
    symbol: w.symbol,
    status: w.sichtbar === 'zeigen' ? ('veroeffentlicht' as const) : ('entwurf' as const),
    plaetze: w.plaetze,
    ohneKonto: w.ohneKonto,
    veranstaltungId: w.veranstaltungId || null,
  };
}

/** Startwerte des Formulars aus einem gespeicherten Dienst */
export function dienstWerte(d: {
  titel: Mehrsprachig;
  beschreibung: Mehrsprachig | null;
  symbol: string;
  beginn: Date;
  ende: Date;
  plaetze: number;
  ohneKonto: number;
  veranstaltungId: string | null;
  status: 'entwurf' | 'veroeffentlicht';
}): Record<string, string> {
  return {
    titelDe: d.titel.de,
    titelTr: d.titel.tr ?? '',
    titelEn: d.titel.en ?? '',
    beschreibungDe: d.beschreibung?.de ?? '',
    beschreibungTr: d.beschreibung?.tr ?? '',
    beschreibungEn: d.beschreibung?.en ?? '',
    symbol: d.symbol,
    datum: berlinerDatum(d.beginn),
    von: uhrzeitBerlin(d.beginn),
    bis: uhrzeitBerlin(d.ende),
    plaetze: String(d.plaetze),
    ohneKonto: String(d.ohneKonto),
    veranstaltungId: d.veranstaltungId ?? '',
    sichtbar: d.status === 'veroeffentlicht' ? 'zeigen' : 'entwurf',
    umfang: 'einer',
  };
}
