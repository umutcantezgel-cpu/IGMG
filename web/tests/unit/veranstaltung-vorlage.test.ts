import { describe, expect, it } from 'vitest';
import { alsVorlage, formularWerte } from '@/lib/veranstaltung/formularwerte';

type Zeile = Parameters<typeof alsVorlage>[0];

/** Ein wiederkehrender, öffentlicher Termin mit allem, was nicht in den nächsten gehört */
const zeile = {
  id: '6f0c3a52-0000-4000-8000-000000000001',
  slug: 'gemeinsames-essen',
  titel: { de: 'Gemeinsames Essen 2026', tr: 'Ortak yemek' },
  kurztext: { de: 'Alle sind willkommen.' },
  beschreibung: null,
  kategorie: 'gemeinde',
  organisation: 'at',
  zielgruppe: null,
  ort: { de: 'Gemeindesaal' },
  beginn: new Date('2026-05-12T16:30:00Z'),
  ende: new Date('2026-05-12T19:00:00Z'),
  ganztaegig: false,
  wiederholung: 'FREQ=WEEKLY;BYDAY=TU',
  ausnahmen: ['2026-05-19'],
  anmeldungAktiv: true,
  plaetze: 40,
  kosten: 'kostenlos',
  empfohlen: true,
  programm: [],
  hinweise: [],
  schlagwoerter: [],
  veranstalter: null,
  kontakt: null,
  bildId: null,
  status: 'veroeffentlicht',
} as unknown as Zeile;

describe('„Noch einmal“: ein Termin als Vorlage', () => {
  const { werte, pruefen, datum } = alsVorlage(zeile);

  it('behält, was gleich bleibt, und lässt den Tag offen', () => {
    const alt = formularWerte(zeile);
    for (const k of ['titelDe', 'titelTr', 'kurztextDe', 'ortDe', 'organisation', 'beginnZeit', 'endeZeit', 'plaetze', 'anmeldungAktiv'])
      expect(werte[k], k).toEqual(alt[k]);
    expect(werte.datum).toBe('');
    expect(datum).toBe('2026-05-12');
  });

  it('ist ein neuer Entwurf ohne Kennung, Adresse, Wiederholung und Ausfälle', () => {
    expect(werte).toMatchObject({ id: '', slug: '', status: 'entwurf', whArt: 'einmalig', whTage: [], ausnahmen: [], empfohlen: false });
  });

  it('fragt nach, wo Zahlen stehen; leere Felder kommen nicht vor', () => {
    expect(pruefen).toEqual({ titelDe: true, kurztextDe: false, beginnZeit: true, endeZeit: true, ortDe: false });
  });
});
