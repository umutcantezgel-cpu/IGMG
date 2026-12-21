import { NextIntlClientProvider } from 'next-intl';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MEHRZEILIG, SchuelerZeile as Zeile, SPALTEN_ART, vergleichsWert } from '@/components/verwaltung/lernen/SchuelerZeile';
import type { LernendeDaten } from '@/lib/lernen/verwaltung';
import {
  alterDezimal,
  alterText,
  anzahlJeReiter,
  ansichtAlsAbfrage,
  ansichtAus,
  ANSICHT_START,
  CSV_SPALTEN,
  datumDe,
  ansichtFuerExport,
  exportSpalten,
  exportWeichtAb,
  falte,
  feldAus,
  filtere,
  hatFilter,
  imReiter,
  kachelKlassen,
  kuerzel,
  naechsteSortierung,
  NICHT_IM_EXPORT,
  schuelerCsv,
  setzeElternteil,
  sichtbareSpalten,
  sortiere,
  wendeAnsichtAn,
  wirksameFilter,
  zaehleKlassen,
  zeileAus,
  type Ansicht,
  type CsvTexte,
  type SchuelerZeile,
  type Spalte,
} from '@/lib/lernen/tabelle';
import schuelertabelle from '../../messages/verwaltung/schuelertabelle.json';

/**
 * Schülertabelle (ADR 0054): Zeilenmodell, Reiter, Zähler, Filter, Sortierung, Ansicht in der Adresse und CSV-Export.
 * Nur erfundene Daten (G-04): „Muster“, „Beispiel“, „Örnek“ (türkisch „Beispiel“), Telefonnummern aus dem Bereich für
 * Film und Fernsehen, die Beispiel-IBAN der Bundesbank.
 */
const HEUTE = '2026-12-21';

function zeile(teil: Partial<SchuelerZeile> & { id: string }): SchuelerZeile {
  return {
    nr: null,
    vorname: 'Erika',
    nachname: 'Muster',
    geburtsdatum: null,
    klasse: null,
    geschlecht: null,
    eltern1: null,
    eltern2: null,
    formularZurueckAm: null,
    gesundheit: null,
    sepa: null,
    notiz: null,
    notizen: 0,
    status: 'aktiv',
    abgemeldetAm: null,
    ...teil,
  };
}

const ZEILEN: SchuelerZeile[] = [
  zeile({ id: 'a', nr: '12', vorname: 'Işık', nachname: 'Örnek', geburtsdatum: '2012-03-01', klasse: 'grundkurs', geschlecht: 'weiblich' }),
  zeile({
    id: 'b',
    nr: '3',
    vorname: 'Max',
    nachname: 'Beispiel',
    geburtsdatum: '2016-05-10',
    klasse: 'vorbereitung',
    geschlecht: 'maennlich',
  }),
  zeile({ id: 'c', vorname: 'Lena', nachname: 'Muster', geburtsdatum: '2021-01-15', klasse: 'kindergarten', geschlecht: 'weiblich' }),
  zeile({
    id: 'd',
    vorname: 'Ali',
    nachname: 'Beispiel',
    klasse: 'oo',
    geschlecht: 'maennlich',
    status: 'pausiert',
    formularZurueckAm: '2026-09-01',
  }),
  zeile({
    id: 'e',
    vorname: 'Ayşe',
    nachname: 'Örnek',
    klasse: 'grundkurs',
    geschlecht: 'weiblich',
    status: 'beendet',
    abgemeldetAm: '2026-06-30',
  }),
  zeile({
    id: 'f',
    vorname: 'Tom',
    nachname: 'Test',
    eltern1: { name: 'Hatice Örnek', telefon: '+49 30 23125 001', rolle: 'mutter' },
    notiz: { text: 'Bringt Hausaufgaben mit', am: '2026-11-02', kuerzel: 'TE' },
    notizen: 2,
    sepa: 'DE02 •••• 2051',
    gesundheit: 'Erdnussallergie (Beispiel)',
  }),
];

const ansicht = (teil: Partial<Ansicht>): Ansicht => ({ ...ANSICHT_START, ...teil });
const ids = (z: readonly SchuelerZeile[]) => z.map((x) => x.id);

describe('Text, Datum, Alter, Kürzel', () => {
  it('falte: ohne Akzente, türkisches ı wie i, ß wie ss', () => {
    expect(falte('Işık Örnek')).toBe('isik ornek');
    expect(falte('Ayşe  ÇAĞLAR')).toBe('ayse caglar');
    expect(falte('Straße')).toBe('strasse');
  });

  it('datumDe: TT.MM.JJJJ, sonst leer', () => {
    expect(datumDe('2011-09-24')).toBe('24.09.2011');
    expect(datumDe(null)).toBe('');
    expect(datumDe('24.09.2011')).toBe('');
  });

  it('Alter mit einer Nachkommastelle, abgerundet – nie schon das nächste Jahr vor dem Geburtstag', () => {
    expect(alterDezimal('2012-03-01', '2026-12-21')).toBe(14.8);
    expect(alterText('2012-03-01', '2026-12-21')).toBe('14,8');
    expect(alterDezimal('2016-12-22', '2026-12-21')).toBe(9.9);
    expect(alterDezimal('2016-12-21', '2026-12-21')).toBe(10);
    expect(alterText('2016-12-21', '2026-12-21')).toBe('10,0');
    expect(alterDezimal('2016-02-29', '2026-02-28')).toBe(9.9);
    expect(alterDezimal('2016-02-29', '2026-03-01')).toBe(10);
    expect(alterDezimal(null, HEUTE)).toBeNull();
    expect(alterDezimal('2030-01-01', HEUTE)).toBeNull();
    expect(alterText('kein Datum', HEUTE)).toBe('');
  });

  it('Kürzel aus Vor- und Nachname', () => {
    expect(kuerzel('Testperson Eins')).toBe('TE');
    expect(kuerzel('Örnek')).toBe('Ö');
    expect(kuerzel('Erika Maria Muster')).toBe('EM');
    expect(kuerzel(null)).toBe('–');
  });
});

describe('Zeile aus dem entschlüsselten Datensatz', () => {
  const daten: LernendeDaten = {
    vorname: 'Erika',
    nachname: 'Muster',
    geburtsdatum: '2014-02-03',
    geschlecht: 'weiblich',
    klasse: 'grundkurs',
    strasse: 'Beispielweg 1',
    eltern: [
      { name: 'Hatice Örnek', telefon: '+49 30 23125 001', email: 'eltern@example.test', rolle: 'mutter' },
      { name: 'Mehmet Örnek', telefon: null, email: null, rolle: 'unbekannt' },
    ],
    gesundheit: ' Pollenallergie (Beispiel) ',
    sepa: { kontoinhaber: 'Hatice Örnek', bank: 'Beispielbank', iban: 'DE02120300000000202051', erteiltAm: null },
  };
  const roh = { id: 'x', status: 'aktiv' as const, mitgliedsnummer: '7', formularZurueckAm: null, abgemeldetAm: null };

  it('mit Schalter: Gesundheit getrimmt, IBAN nur maskiert; keine Anschrift, keine E-Mail', () => {
    const z = zeileAus(roh, daten, { letzte: null, anzahl: 0 }, true);
    expect(z.gesundheit).toBe('Pollenallergie (Beispiel)');
    expect(z.sepa).toBe('DE02 •••• 2051');
    expect(z.eltern1).toEqual({ name: 'Hatice Örnek', telefon: '+49 30 23125 001', rolle: 'mutter' });
    // Unbekanntes Etikett zeigt leer
    expect(z.eltern2).toEqual({ name: 'Mehmet Örnek', telefon: null, rolle: null });
    const text = JSON.stringify(z);
    expect(text).not.toContain('example.test');
    expect(text).not.toContain('Beispielweg');
    expect(text).not.toContain('202051');
  });

  it('ohne Schalter: weder Gesundheit noch SEPA', () => {
    const z = zeileAus(roh, daten, { letzte: null, anzahl: 0 }, false);
    expect(z.gesundheit).toBeNull();
    expect(z.sepa).toBeNull();
  });

  it('Altbestand: unbekannte Klasse, Geschlecht und Datumsform zeigen leer', () => {
    const z = zeileAus(
      roh,
      { ...daten, klasse: 'irgendwas', geschlecht: 'divers', geburtsdatum: '3.2.2014' },
      { letzte: null, anzahl: 0 },
      true,
    );
    expect([z.klasse, z.geschlecht, z.geburtsdatum]).toEqual([null, null, null]);
  });
});

describe('Elternteil in der Zelle ändern', () => {
  it('E-Mail und Herkunft bleiben, Name/Telefon/Rolle ändern sich', () => {
    const neu = setzeElternteil([{ name: 'Alt', telefon: null, email: 'eltern@example.test', rolle: null, quelle: 'voranmeldung' }], 0, {
      name: ' Hatice Örnek ',
      telefon: '+49 30 23125 001',
      rolle: 'mutter',
    });
    expect(neu).toEqual([
      { name: 'Hatice Örnek', telefon: '+49 30 23125 001', email: 'eltern@example.test', rolle: 'mutter', quelle: 'voranmeldung' },
    ]);
  });

  it('Elternteil 2 ohne Elternteil 1: neuer Eintrag mit Herkunft „verwaltung“', () => {
    const neu = setzeElternteil([], 1, { name: 'Mehmet Örnek', telefon: null, rolle: 'vater' });
    expect(neu).toHaveLength(2);
    expect(neu[1]).toMatchObject({ name: 'Mehmet Örnek', quelle: 'verwaltung', email: null });
  });

  it('leerer Eintrag am Ende fällt weg', () => {
    const neu = setzeElternteil(
      [
        { name: 'A', telefon: null },
        { name: 'B', telefon: '0301' },
      ],
      1,
      { name: '', telefon: null, rolle: null },
    );
    expect(neu).toHaveLength(1);
  });
});

describe('Reiter und Zähler wie in der Google-Tabelle', () => {
  it('Alle, Kindergarten, Jungen, Mädchen ohne Abgemeldete; Jungen/Mädchen ohne Kindergarten', () => {
    expect(ZEILEN.filter((z) => imReiter(z, 'alle')).map((z) => z.id)).toEqual(['a', 'b', 'c', 'd', 'f']);
    expect(ZEILEN.filter((z) => imReiter(z, 'kindergarten')).map((z) => z.id)).toEqual(['c']);
    expect(ZEILEN.filter((z) => imReiter(z, 'jungen')).map((z) => z.id)).toEqual(['b', 'd']);
    expect(ZEILEN.filter((z) => imReiter(z, 'maedchen')).map((z) => z.id)).toEqual(['a']);
    expect(ZEILEN.filter((z) => imReiter(z, 'abgemeldet')).map((z) => z.id)).toEqual(['e']);
    expect(ZEILEN.some((z) => imReiter(z, 'lehrkraefte'))).toBe(false);
    expect(anzahlJeReiter(ZEILEN)).toEqual({ alle: 5, kindergarten: 1, jungen: 2, maedchen: 1, abgemeldet: 1 });
  });

  it('Kacheln je Reiter und Zähler je Klasse', () => {
    expect(kachelKlassen('alle')).toEqual(['vorbereitung', 'grundkurs', 'oo', 'kindergarten']);
    expect(kachelKlassen('jungen')).toEqual(['vorbereitung', 'grundkurs', 'oo']);
    expect(kachelKlassen('kindergarten')).toEqual([]);
    expect(zaehleKlassen(ZEILEN.filter((z) => imReiter(z, 'alle')))).toEqual({
      kindergarten: 1,
      vorbereitung: 1,
      grundkurs: 1,
      oo: 1,
      ohne: 1,
      gesamt: 5,
    });
  });
});

describe('Suche und Filter', () => {
  it('Suche über alles, auch ohne türkische Tastatur (Isik findet Işık, Telefon und Notiz)', () => {
    expect(ids(filtere(ZEILEN, ansicht({ suche: 'isik' }), HEUTE))).toEqual(['a']);
    expect(ids(filtere(ZEILEN, ansicht({ suche: '23125' }), HEUTE))).toEqual(['f']);
    expect(ids(filtere(ZEILEN, ansicht({ suche: 'hausaufgaben' }), HEUTE))).toEqual(['f']);
    expect(ids(filtere(ZEILEN, ansicht({ reiter: 'abgemeldet', suche: 'ayse' }), HEUTE))).toEqual(['e']);
  });

  it('Auswahlfilter: Klasse (auch „ohne“), Geschlecht, Formular, SEPA, Status', () => {
    expect(ids(filtere(ZEILEN, ansicht({ filter: { klasse: 'grundkurs' } }), HEUTE))).toEqual(['a']);
    expect(ids(filtere(ZEILEN, ansicht({ filter: { klasse: 'ohne' } }), HEUTE))).toEqual(['f']);
    expect(ids(filtere(ZEILEN, ansicht({ filter: { geschlecht: 'ohne' } }), HEUTE))).toEqual(['f']);
    expect(ids(filtere(ZEILEN, ansicht({ filter: { formular: 'ja' } }), HEUTE))).toEqual(['d']);
    expect(ids(filtere(ZEILEN, ansicht({ filter: { sepa: 'ja' } }), HEUTE))).toEqual(['f']);
    expect(ids(filtere(ZEILEN, ansicht({ filter: { status: 'pausiert' } }), HEUTE))).toEqual(['d']);
  });

  it('Altersfilter: „14“ und „8-10“', () => {
    expect(ids(filtere(ZEILEN, ansicht({ filter: { alter: '14' } }), HEUTE))).toEqual(['a']);
    expect(ids(filtere(ZEILEN, ansicht({ filter: { alter: '5-10' } }), HEUTE))).toEqual(['b', 'c']);
  });

  it('Filter auf ausgeblendeten Spalten (ohne Schalter) wirken nicht – auch nicht im Export', () => {
    const ohne = sichtbareSpalten(false);
    expect(ohne).not.toContain('gesundheit');
    expect(ohne).not.toContain('sepa');
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ filter: { gesundheit: 'erdnuss' } }), HEUTE, ohne))).toHaveLength(5);
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ filter: { gesundheit: 'erdnuss' } }), HEUTE, sichtbareSpalten(true)))).toEqual(['f']);
    // Suche findet Gesundheitsangaben nur, wenn die Spalte sichtbar ist
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ suche: 'erdnuss' }), HEUTE, ohne))).toEqual([]);
  });

  it('Export: Suche, Filter und Sortierung nur über Spalten, die auch in der Datei stehen (nie Gesundheit oder Notiz)', () => {
    for (const mitBeitrag of [true, false]) {
      const spalten = exportSpalten(mitBeitrag);
      expect(spalten).not.toContain('gesundheit');
      expect(spalten).not.toContain('notiz');
      expect(spalten).toEqual(sichtbareSpalten(mitBeitrag).filter((s) => !NICHT_IM_EXPORT.includes(s)));
    }
    expect(exportSpalten(true)).toContain('sepa');
    expect(exportSpalten(false)).not.toContain('sepa');
    const spalten = exportSpalten(true);
    // Filter auf Gesundheit oder Notiz wählt keine Zeilen aus (sonst wäre die Datei „alle mit Erdnussallergie“)
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ filter: { gesundheit: 'erdnuss' } }), HEUTE, spalten))).toHaveLength(5);
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ filter: { notiz: 'hausaufgaben' } }), HEUTE, spalten))).toHaveLength(5);
    // Suche nur über Spalten der Datei: ein Wort aus Gesundheit oder Notiz findet nichts, ein Name weiter
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ suche: 'erdnuss' }), HEUTE, spalten))).toEqual([]);
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ suche: 'hausaufgaben' }), HEUTE, spalten))).toEqual([]);
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ suche: '23125' }), HEUTE, spalten))).toEqual(['f']);
    // Sortierung nach Gesundheit fällt weg (Grundordnung), nach SEPA bleibt
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ sortierung: { spalte: 'gesundheit', absteigend: false } }), HEUTE, spalten))).toEqual(
      ids(sortiere(filtere(ZEILEN, ANSICHT_START, HEUTE), null)),
    );
    expect(ids(wendeAnsichtAn(ZEILEN, ansicht({ sortierung: { spalte: 'sepa', absteigend: false } }), HEUTE, spalten))[0]).toBe('f');
    // Für das Audit: nur wirksame Filterspalten (Namen), in Spaltenreihenfolge
    const a = ansicht({ filter: { status: 'aktiv', gesundheit: 'erdnuss', klasse: 'grundkurs', notiz: 'x', nr: ' ' } });
    expect(wirksameFilter(a, spalten).map(([s]) => s)).toEqual(['klasse', 'status']);
    expect(wirksameFilter(a).map(([s]) => s)).toEqual(['klasse', 'gesundheit', 'notiz', 'status']);
  });

  it('Export-Hinweis: Zahl der Zeilen in der Datei nur, wenn sie von der Tabelle abweicht; Link ohne Gesundheitsfilter', () => {
    const weicht = (teil: Partial<Ansicht>, mitBeitrag = true) => exportWeichtAb(ZEILEN, ansicht(teil), HEUTE, mitBeitrag);
    expect(weicht({})).toBeNull();
    expect(weicht({ filter: { klasse: 'grundkurs' } })).toBeNull();
    expect(weicht({ suche: '23125' })).toBeNull();
    expect(weicht({ filter: { gesundheit: 'erdnuss' } })).toBe(5);
    expect(weicht({ filter: { notiz: 'hausaufgaben' } })).toBe(5);
    expect(weicht({ suche: 'erdnuss' })).toBe(0);
    // Ohne Schalter gibt es die Spalte Gesundheit nicht: Filter wirkt nirgends, also kein Unterschied
    expect(weicht({ filter: { gesundheit: 'erdnuss' } }, false)).toBeNull();
    // Der Export-Link trägt die Erkrankung nicht in der Adresse (Server-Protokolle); andere Filter bleiben
    const a = ansicht({ suche: 'x', filter: { gesundheit: 'erdnuss', notiz: 'y', klasse: 'grundkurs' } });
    expect(ansichtAlsAbfrage(ansichtFuerExport(a)).toString()).toBe('q=x&f-klasse=grundkurs');
    expect(a.filter.gesundheit).toBe('erdnuss');
  });
});

describe('Sortierung', () => {
  it('ohne Wahl: Nachname, dann Vorname', () => {
    expect(ids(sortiere(ZEILEN, null))).toEqual(['d', 'b', 'c', 'e', 'a', 'f']);
  });

  it('Nummern numerisch, leere immer zuletzt – auf- wie absteigend', () => {
    expect(ids(sortiere(ZEILEN, { spalte: 'nr', absteigend: false })).slice(0, 2)).toEqual(['b', 'a']);
    expect(ids(sortiere(ZEILEN, { spalte: 'nr', absteigend: true })).slice(0, 2)).toEqual(['a', 'b']);
    // Ohne Geburtsdatum am Ende, dort in der Grundordnung
    expect(ids(sortiere(ZEILEN, { spalte: 'geburtsdatum', absteigend: true }))).toEqual(['c', 'b', 'a', 'd', 'e', 'f']);
    expect(ids(sortiere(ZEILEN, { spalte: 'geburtsdatum', absteigend: false }))).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('Alter aufsteigend = jüngste zuerst', () => {
    expect(ids(sortiere(ZEILEN, { spalte: 'alter', absteigend: false })).slice(0, 3)).toEqual(['c', 'b', 'a']);
  });

  it('Klick auf den Spaltenkopf: auf → ab → keine', () => {
    const a = naechsteSortierung(null, 'vorname');
    expect(a).toEqual({ spalte: 'vorname', absteigend: false });
    const b = naechsteSortierung(a, 'vorname');
    expect(b).toEqual({ spalte: 'vorname', absteigend: true });
    expect(naechsteSortierung(b, 'vorname')).toBeNull();
    expect(naechsteSortierung(b, 'nachname')).toEqual({ spalte: 'nachname', absteigend: false });
  });
});

describe('Ansicht in der Adresse', () => {
  it('hin und zurück; Standardwerte fehlen in der Adresse', () => {
    const a = ansicht({
      reiter: 'maedchen',
      suche: 'örnek',
      sortierung: { spalte: 'alter', absteigend: true },
      filter: { klasse: 'grundkurs', notiz: 'haus' },
    });
    const q = ansichtAlsAbfrage(a);
    expect(q.toString()).toBe('reiter=maedchen&q=%C3%B6rnek&sort=-alter&f-klasse=grundkurs&f-notiz=haus');
    expect(ansichtAus(q)).toEqual(a);
    expect(ansichtAlsAbfrage(ANSICHT_START).toString()).toBe('');
    expect(hatFilter(a)).toBe(true);
    expect(hatFilter(ansicht({ sortierung: { spalte: 'nr', absteigend: false } }))).toBe(false);
  });

  it('Unbekanntes fällt still weg (auch aus searchParams der Seite)', () => {
    expect(
      ansichtAus({ reiter: 'geheim', sort: 'passwort', 'f-klasse': 'x', 'f-status': ['beendet', 'aktiv'], q: 'a'.repeat(300) }),
    ).toEqual({
      reiter: 'alle',
      suche: 'a'.repeat(100),
      sortierung: null,
      filter: { status: 'beendet' },
    });
  });
});

describe('feldAus: nur das gespeicherte Feld übernehmen oder zurücksetzen', () => {
  it('liefert die passenden Werte je Spalte', () => {
    const z = ZEILEN[5];
    expect(feldAus(z, 'notiz')).toEqual({ notiz: z.notiz, notizen: 2 });
    expect(feldAus(ZEILEN[4], 'status')).toEqual({ status: 'beendet', abgemeldetAm: '2026-06-30' });
    expect(feldAus(ZEILEN[3], 'formular')).toEqual({ formularZurueckAm: '2026-09-01' });
    expect(feldAus(z, 'eltern1')).toEqual({ eltern1: z.eltern1 });
  });
});

describe('CSV-Export', () => {
  const texte: CsvTexte = {
    kopf: Object.fromEntries(CSV_SPALTEN.map((s) => [s, `K-${s}`])) as CsvTexte['kopf'],
    klasse: { kindergarten: 'Kindergarten', vorbereitung: 'Vorbereitung', grundkurs: 'Grundkurs', oo: 'OÖ' },
    geschlecht: { maennlich: 'männlich', weiblich: 'weiblich' },
    rolle: { mutter: 'Mutter', vater: 'Vater', sorgeberechtigt: 'sorgeberechtigt' },
    status: { aktiv: 'Aktiv', pausiert: 'Pausiert', beendet: 'Abgemeldet' },
    ja: 'ja',
    nein: 'nein',
  };

  it('BOM, Semikolon, CRLF, deutsche Köpfe; ohne Gesundheit, Notiz und IBAN', () => {
    const csv = schuelerCsv([ZEILEN[5], ZEILEN[0]], texte, HEUTE);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const zeilen = csv.slice(1).split('\r\n');
    expect(zeilen[0]).toBe(CSV_SPALTEN.map((s) => `K-${s}`).join(';'));
    expect(zeilen).toHaveLength(4);
    expect(zeilen[3]).toBe('');
    expect(csv).not.toContain('Erdnuss');
    expect(csv).not.toContain('Hausaufgaben');
    expect(csv).not.toContain('2051');
    expect(zeilen[2]).toContain('12;Işık;Örnek;01.03.2012;14,8;Grundkurs;weiblich');
    // Telefon beginnt mit + → Schutz vor Formel-Injektion
    expect(zeilen[1]).toContain(";Hatice Örnek;Mutter;'+49 30 23125 001;");
    expect(zeilen[1]).toContain(';ja;Aktiv;');
  });

  it('Formel-Injektion und Trennzeichen werden entschärft', () => {
    const csv = schuelerCsv([zeile({ id: 'z', vorname: '=HYPERLINK("x")', nachname: 'A;B' })], texte, HEUTE);
    expect(csv).toContain(`"'=HYPERLINK(""x"")";"A;B"`);
  });

  it('ohne Schalter fehlt die SEPA-Spalte', () => {
    const csv = schuelerCsv([ZEILEN[0]], texte, HEUTE, false);
    expect(csv).not.toContain('K-sepa');
    expect(csv.split('\r\n')[0].split(';')).toHaveLength(CSV_SPALTEN.length - 1);
  });
});

describe('Editor in der Zelle', () => {
  /** Statisch gerendert wie auf dem Server (Interaktion prüft der Browser); fehlende Texte stören hier nicht. */
  function editor(z: SchuelerZeile, spalte: Spalte, anfang?: string): string {
    const spalten = sichtbareSpalten(true);
    const zeileHtml = createElement(Zeile, {
      zeile: z,
      zi: 0,
      spalten,
      aktivSi: spalten.indexOf(spalte),
      bearbeitung: { spalte, anfang },
      laufend: '',
      gespeichert: null,
      neu: false,
      heute: HEUTE,
      bearbeitbar: new Set(spalten),
      onFertig: () => undefined,
      onAbbruch: () => undefined,
    });
    const rahmen: ComponentProps<typeof NextIntlClientProvider> = {
      locale: 'de',
      timeZone: 'Europe/Berlin',
      messages: { verwaltung: { schuelertabelle: schuelertabelle.schuelertabelle } },
      // Ein fehlender Text (MISSING_MESSAGE) lässt den Test scheitern – typen und sprachen:pruefen sehen ihn nicht
      onError: (f) => {
        throw f;
      },
      children: createElement('table', null, createElement('tbody', null, zeileHtml)),
    };
    return renderToStaticMarkup(createElement(NextIntlClientProvider, rahmen));
  }

  it('Gesundheit (mehrzeilig) bekommt einen Textbereich mit allen Zeilen und einem Hinweis zu Umschalt+Enter', () => {
    expect([...MEHRZEILIG]).toEqual(['gesundheit']);
    for (const s of MEHRZEILIG) expect(SPALTEN_ART[s]).toBe('text');
    const html = editor(zeile({ id: 'g', gesundheit: 'Erdnuss [Beispiel]\nkeine Medikamente' }), 'gesundheit');
    const feld = /<textarea[^>]*>([^<]*)<\/textarea>/.exec(html);
    expect(feld, html).not.toBeNull();
    expect(feld![0]).toContain('rows="3"');
    // Keine Rechtschreibprüfung: Manche Browser senden den Text dafür an ihren Anbieter (Art. 9 DSGVO)
    expect(feld![0]).toContain('spellCheck="false"');
    // Zeilenumbruch bleibt erhalten (ein Textfeld vom Typ „text“ würde ihn verwerfen)
    expect(feld![1]).toBe('Erdnuss [Beispiel]\nkeine Medikamente');
    const hinweis = /aria-describedby="([^"]+)"/.exec(feld![0])?.[1];
    expect(hinweis).toBeTruthy();
    expect(html).toContain(`id="${hinweis}"`);
    expect(html).not.toContain('type="text"');
    // Die Zelle unter dem Editor ist kein zweiter Tab-Stopp (er verdeckt sie, WCAG 2.5.8)
    expect(/<td[^>]*>(?=<textarea)/.exec(html)?.[0]).toContain('tabindex="-1"');
  });

  it('Geburtsdatum bleibt ein Datumsfeld, Namen ein einzeiliges Textfeld; ohne Fehler kein aria-invalid', () => {
    const z = zeile({ id: 'd', geburtsdatum: '2015-04-02' });
    const datum = editor(z, 'geburtsdatum');
    expect(datum).toContain('type="date"');
    expect(datum).toContain('value="2015-04-02"');
    expect(datum).not.toContain('aria-invalid="');
    expect(datum).not.toContain('role="alert"');
    expect(editor(z, 'vorname')).toContain('type="text"');
    expect(editor(z, 'vorname')).not.toContain('<textarea');
    // Entf auf der Zelle: Editor leer – der ausdrückliche Weg zum Löschen
    expect(editor(z, 'geburtsdatum', '')).toContain('value=""');
  });

  it('vergleichsWert: Original und Eingabe gleich normalisiert – Öffnen und Enter ohne Änderung speichert nicht', () => {
    // Mehrzeilig: \r\n aus einem Formular gleich \n aus dem Textbereich, Rand-Leerraum zählt nicht, Zeilen bleiben
    expect(vergleichsWert('gesundheit', ' Erdnuss\r\nkeine Medikamente\n')).toBe(
      vergleichsWert('gesundheit', 'Erdnuss\nkeine Medikamente'),
    );
    expect(vergleichsWert('gesundheit', 'a\rb')).toBe('a\nb');
    expect(vergleichsWert('gesundheit', 'Erdnuss\nkeine')).not.toBe(vergleichsWert('gesundheit', 'Erdnuss keine'));
    // Einzeilig: Zeilenumbrüche entfernt wie im Textfeld des Browsers
    expect(vergleichsWert('vorname', ' Erika\n')).toBe('Erika');
    expect(vergleichsWert('nachname', 'Mus\r\nter')).toBe('Muster');
    // Datum und Auswahl: nur Rand-Leerraum
    expect(vergleichsWert('geburtsdatum', ' 2015-04-02 ')).toBe('2015-04-02');
    expect(vergleichsWert('klasse', 'grundkurs')).toBe('grundkurs');
    expect(vergleichsWert('geburtsdatum', '')).toBe('');
  });
});
