import { describe, expect, it } from 'vitest';
import {
  analysiereImport,
  dublettenSchluessel,
  erkenneDatumsReihenfolge,
  erkenneSpalte,
  IMPORT_GRENZEN,
  istAngekreuzt,
  leseDatum,
  leseGeschlecht,
  leseKlasse,
  uebernehmbar,
  zuordnungAus,
  type ImportOptionen,
} from '@/lib/lernen/import';

/**
 * Import der bisherigen Google-Tabelle (ADR 0054). Nur erfundene Daten (G-04): Namen wie „Muster“, „Beispiel“, „Örnek“,
 * Telefonnummern aus dem Bereich für Film und Fernsehen (030 23125 …), Kopfzeilen wie in der Vorlage der Gemeinde.
 */
const HEUTE = '2026-12-21';
const OPTIONEN: ImportOptionen = { geschlecht: null, klasseWennLeer: null, heute: HEUTE, mitGesundheit: true };

const KOPF =
  'Öğrenci üyelik no.,Isim,Soyisim,Dogum tarihi,Yaşı,Egitim siniflari,Anne Adi,Annesinin Tel.Nr.,Baba Adi,Babasinin Tel.Nr.,Form geri geldimi?,Kaydini sildirenler,Not,Hastalik/Alerji';

/** Wie der CSV-Download eines Reiters: oben Zähler je Klasse, dann die Kopfzeile, dazwischen leere Zeilen. */
const DATEI = [
  'Hazırlık,TE,OÖ,Toplam',
  '1,2,0,3',
  '',
  KOPF,
  '101,Erika,Muster,24/9/2011,15,TE,Hatice Örnek,030 23125 001,Mehmet Örnek,030 23125 002,X,,Bringt Hausaufgaben mit,Pollen (Beispiel)',
  ',,,,,,,,,,,,,',
  '102,Max,Beispiel,2016-05-10,10,Hazırlık,,,,,,X,,',
  '103,Işık,Örnek,31.02.2012,,OÖ,Anne Beispiel,kein Telefon,,,,,,',
  '104,Lena,Muster,01.03.2021,,Anasınıfı,,,,,ja,,,',
].join('\n');

describe('Spalten erkennen', () => {
  it('Kopfzeile der Google-Tabelle (mit und ohne türkische Zeichen) und deutsche Bezeichnungen', () => {
    expect(KOPF.split(',').map(erkenneSpalte)).toEqual([
      'nr',
      'vorname',
      'nachname',
      'geburtsdatum',
      'alter',
      'klasse',
      'mutterName',
      'mutterTelefon',
      'vaterName',
      'vaterTelefon',
      'formular',
      'abgemeldet',
      'notiz',
      'gesundheit',
    ]);
    expect(['Vorname', 'Nachname', 'Geburtsdatum', 'Klasse', 'Geschlecht', 'Cinsiyet', 'Kaydını sildirenler'].map(erkenneSpalte)).toEqual([
      'vorname',
      'nachname',
      'geburtsdatum',
      'klasse',
      'geschlecht',
      'geschlecht',
      'abgemeldet',
    ]);
    expect(erkenneSpalte('')).toBeNull();
    expect(erkenneSpalte('Spalte ohne Bedeutung')).toBeNull();
  });

  it('Zuordnung: jedes Feld höchstens einmal, „Yaşı“ nie', () => {
    expect(zuordnungAus(['Isim', 'Yaşı', 'Vorname', 'Soyisim'])).toEqual(['vorname', null, null, 'nachname']);
  });

  it('Gesundheit wird erkannt, aber nie automatisch zugeordnet (Art. 9 DSGVO, nur mit Einwilligung von Hand)', () => {
    for (const kopf of ['Hastalik/Alerji', 'Hastalık/Alerji', 'Allergien', 'Gesundheit']) expect(erkenneSpalte(kopf)).toBe('gesundheit');
    expect(zuordnungAus(KOPF.split(','))).toEqual([
      'nr',
      'vorname',
      'nachname',
      'geburtsdatum',
      null,
      'klasse',
      'mutterName',
      'mutterTelefon',
      'vaterName',
      'vaterTelefon',
      'formular',
      'abgemeldet',
      'notiz',
      null,
    ]);
    expect(zuordnungAus(['Isim', 'Soyisim', 'Hastalık/Alerji'])).toEqual(['vorname', 'nachname', null]);
  });
});

describe('Werte lesen', () => {
  it('Datumsformate der Tabelle', () => {
    expect(leseDatum('24/9/2011', HEUTE)).toBe('2011-09-24');
    expect(leseDatum('24.09.2011', HEUTE)).toBe('2011-09-24');
    expect(leseDatum('2011-09-24', HEUTE)).toBe('2011-09-24');
    expect(leseDatum('24.09.2011 00:00:00', HEUTE)).toBe('2011-09-24');
    // amerikanische Einstellung: Monat vorn, nur so ein gültiges Datum
    expect(leseDatum('9/24/2011', HEUTE)).toBe('2011-09-24');
    // zweistelliges Jahr: bis zum laufenden Jahr 20xx, sonst 19xx
    expect(leseDatum('24.09.11', HEUTE)).toBe('2011-09-24');
    expect(leseDatum('24.09.88', HEUTE)).toBe('1988-09-24');
    expect(leseDatum('', HEUTE)).toBeNull();
    expect(leseDatum('31.02.2012', HEUTE)).toBe('ungueltig');
    expect(leseDatum('01.01.2030', HEUTE)).toBe('ungueltig');
    expect(leseDatum('irgendwann', HEUTE)).toBe('ungueltig');
  });

  it('Reihenfolge von Tag und Monat: entscheidet die ganze Datei, nicht die einzelne Zelle', () => {
    // Eine Zelle allein: mehrdeutig → Tag/Monat (wie bisher); eindeutig → die einzige gültige Lesart
    expect(leseDatum('3/4/2012', HEUTE)).toBe('2012-04-03');
    expect(leseDatum('3/4/2012', HEUTE, 'mt')).toBe('2012-03-04');
    expect(leseDatum('3/4/2012', HEUTE, 'gemischt')).toBe('ungueltig');
    // Gleicher Tag und Monat ist nie mehrdeutig; ISO-Daten auch nicht
    expect(leseDatum('5/5/2012', HEUTE, 'gemischt')).toBe('2012-05-05');
    expect(leseDatum('2012-04-03', HEUTE, 'mt')).toBe('2012-04-03');
    expect(leseDatum('24/9/2011', HEUTE, 'mt')).toBe('2011-09-24');
    expect(leseDatum('9/24/2011', HEUTE, 'tm')).toBe('2011-09-24');
    // Punkt und Bindestrich: immer Tag/Monat, auch wenn für Schrägstrich-Daten Monat/Tag gilt
    expect(leseDatum('03.04.2012', HEUTE, 'mt')).toBe('2012-04-03');
    expect(leseDatum('03-04-2012', HEUTE, 'mt')).toBe('2012-04-03');
    expect(leseDatum('03.04.2012', HEUTE, 'gemischt')).toBe('2012-04-03');
    // Eine Lesart in der Zukunft zählt nicht: nur die andere bleibt
    expect(leseDatum('12/1/2026', '2026-06-30', 'mt')).toBe('2026-01-12');

    expect(erkenneDatumsReihenfolge(['9/24/2011', '3/4/2012', '', '2016-05-10'], HEUTE)).toBe('mt');
    expect(erkenneDatumsReihenfolge(['24/9/2011', '3/4/2012'], HEUTE)).toBe('tm');
    expect(erkenneDatumsReihenfolge(['24/9/2011', '9/24/2011', '3/4/2012'], HEUTE)).toBe('gemischt');
    // Nur mehrdeutige Schrägstrich-Daten: unklar (Punkt-Daten verraten nichts über die Schrägstrich-Daten)
    expect(erkenneDatumsReihenfolge(['3/4/2012', '05.06.2013', '31.02.2012', 'irgendwann'], HEUTE)).toBe('unklar');
    expect(erkenneDatumsReihenfolge(['3/4/2012', '6/5/2013'], HEUTE)).toBe('unklar');
    // Schrägstrich-Daten ohne Mehrdeutigkeit (Tag = Monat): Tag/Monat genügt
    expect(erkenneDatumsReihenfolge(['5/5/2012', '7/7/2013'], HEUTE)).toBe('tm');
    // Keine Schrägstrich-Daten: nichts zu wählen
    expect(erkenneDatumsReihenfolge(['24.09.2011', '2012-04-03', '03-04-2012', ''], HEUTE)).toBe('keine');
    expect(erkenneDatumsReihenfolge([], HEUTE)).toBe('keine');
  });

  it('Klassen der Auswahlliste', () => {
    expect(['Hazırlık', 'hazirlik', 'TE', 'OÖ', 'Anasınıfı', 'Grundkurs', ''].map(leseKlasse)).toEqual([
      'vorbereitung',
      'vorbereitung',
      'grundkurs',
      'oo',
      'kindergarten',
      'grundkurs',
      null,
    ]);
    expect(leseKlasse('Abitur')).toBe('ungueltig');
  });

  it('Geschlecht', () => {
    expect(['Erkek', 'Kız', 'männlich', 'w', ''].map(leseGeschlecht)).toEqual(['maennlich', 'weiblich', 'maennlich', 'weiblich', null]);
    expect(leseGeschlecht('divers')).toBe('ungueltig');
  });

  it('Kreuzchen', () => {
    expect(['X', 'x', 'ja', 'evet', 'TRUE', '01.09.2026'].every(istAngekreuzt)).toBe(true);
    expect(['', ' ', 'nein', 'Hayır', 'FALSE', '0'].some(istAngekreuzt)).toBe(false);
  });
});

describe('Datei prüfen', () => {
  it('findet die Kopfzeile unter den Zählern, überspringt leere Zeilen, ordnet Eltern, Kreuzchen und Notiz zu – Gesundheit nicht', () => {
    const a = analysiereImport(`\uFEFF${DATEI}`, OPTIONEN);
    if (!a.ok) throw new Error(a.fehler);
    expect(a.kopfZeile).toBe(4);
    expect(a.leer).toBe(1);
    expect(a.zeilen.map((z) => z.zeile)).toEqual([5, 7, 8, 9]);
    const [erika, max, isik, lena] = a.zeilen;
    expect(erika.daten).toEqual({
      vorname: 'Erika',
      nachname: 'Muster',
      geburtsdatum: '2011-09-24',
      klasse: 'grundkurs',
      geschlecht: null,
      eltern: [
        { name: 'Hatice Örnek', telefon: '030 23125 001', rolle: 'mutter' },
        { name: 'Mehmet Örnek', telefon: '030 23125 002', rolle: 'vater' },
      ],
      formular: true,
      abgemeldet: false,
      notiz: 'Bringt Hausaufgaben mit',
      // Automatisch nie zugeordnet: keine Gesundheitsangabe ohne bewusste Zuordnung von Hand
      gesundheit: null,
      nr: '101',
    });
    expect(a.zuordnung[13]).toBeNull();
    expect(uebernehmbar(erika)).toBe(true);
    expect(max.daten).toMatchObject({ klasse: 'vorbereitung', abgemeldet: true, formular: false, eltern: [] });
    expect(isik.fehler).toEqual([
      { feld: 'geburtsdatum', art: 'datum' },
      { feld: 'mutterTelefon', art: 'telefon' },
    ]);
    expect(uebernehmbar(isik)).toBe(false);
    expect(lena.daten).toMatchObject({ klasse: 'kindergarten', geburtsdatum: '2021-03-01', formular: true });

    // Von Hand auf „Gesundheit“ gestellt: gelesen (die Action verlangt dann die Bestätigung der Einwilligung)
    const vonHand = analysiereImport(DATEI, { ...OPTIONEN, zuordnung: [...a.zuordnung.slice(0, 13), 'gesundheit'] });
    if (!vonHand.ok) throw new Error(vonHand.fehler);
    expect(vonHand.zeilen.map((z) => z.daten.gesundheit)).toEqual(['Pollen (Beispiel)', null, null, null]);
  });

  it('Optionen: Geschlecht für alle Zeilen, Klasse wenn leer; Gesundheit nur mit Schalter und von Hand', () => {
    const datei = ['Isim;Soyisim;Egitim siniflari;Hastalik/Alerji', 'Erika;Muster;;Pollen (Beispiel)', 'Lena;Muster;TE;'].join('\r\n');
    const a = analysiereImport(datei, { ...OPTIONEN, geschlecht: 'weiblich', klasseWennLeer: 'kindergarten', mitGesundheit: false });
    if (!a.ok) throw new Error(a.fehler);
    expect(a.zeilen.map((z) => [z.daten.geschlecht, z.daten.klasse, z.daten.gesundheit])).toEqual([
      ['weiblich', 'kindergarten', null],
      ['weiblich', 'grundkurs', null],
    ]);
    const vonHand = ['vorname', 'nachname', 'klasse', 'gesundheit'] as const;
    // Schalter an, aber nicht zugeordnet: nichts
    const auto = analysiereImport(datei, OPTIONEN);
    if (!auto.ok) throw new Error(auto.fehler);
    expect(auto.zuordnung).toEqual(['vorname', 'nachname', 'klasse', null]);
    expect(auto.zeilen.map((z) => z.daten.gesundheit)).toEqual([null, null]);
    // Schalter aus, von Hand zugeordnet: trotzdem nichts
    const aus = analysiereImport(datei, { ...OPTIONEN, zuordnung: [...vonHand], mitGesundheit: false });
    if (!aus.ok) throw new Error(aus.fehler);
    expect(aus.zeilen.map((z) => z.daten.gesundheit)).toEqual([null, null]);
    // Schalter an und von Hand zugeordnet: gelesen
    const an = analysiereImport(datei, { ...OPTIONEN, zuordnung: [...vonHand] });
    if (!an.ok) throw new Error(an.fehler);
    expect(an.zeilen.map((z) => z.daten.gesundheit)).toEqual(['Pollen (Beispiel)', null]);
  });

  it('Dubletten: in der Datei und im Bestand; Mitgliedsnummern doppelt oder vergeben', () => {
    const datei = [
      'Nr,Isim,Soyisim,Dogum tarihi',
      '1,Erika,Muster,24.09.2011',
      '2,erika,MUSTER,2011-09-24',
      '3,Max,Beispiel,10.05.2016',
      '3,Tom,Test,',
      '9,Lena,Muster,',
    ].join('\n');
    const a = analysiereImport(datei, {
      ...OPTIONEN,
      vorhanden: new Set([dublettenSchluessel('Max', 'Beispiel', '2016-05-10')]),
      nummern: new Set(['9']),
    });
    if (!a.ok) throw new Error(a.fehler);
    expect(a.zeilen.map((z) => z.dublette)).toEqual([false, true, true, false, false]);
    expect(a.zeilen[3].fehler).toEqual([{ feld: 'nr', art: 'nrDoppelt' }]);
    expect(a.zeilen[4].fehler).toEqual([{ feld: 'nr', art: 'nrVergeben' }]);
    expect(a.zeilen.filter(uebernehmbar).map((z) => z.daten.vorname)).toEqual(['Erika']);
  });

  it('Namen fehlen oder sind zu lang', () => {
    const a = analysiereImport(['Isim,Soyisim', 'Erika,', `,Muster`, `${'x'.repeat(IMPORT_GRENZEN.name + 1)},Muster`].join('\n'), OPTIONEN);
    if (!a.ok) throw new Error(a.fehler);
    expect(a.zeilen.map((z) => z.fehler)).toEqual([
      [{ feld: 'nachname', art: 'nameFehlt' }],
      [{ feld: 'vorname', art: 'nameFehlt' }],
      [{ feld: 'vorname', art: 'zuLang' }],
    ]);
  });

  it('eigene Zuordnung aus der Vorschau; ungültige fällt auf die automatische zurück', () => {
    const datei = ['A,B,C', 'Muster,Erika,X', 'Beispiel,Max,'].join('\n');
    // Ohne erkennbare Köpfe keine Kopfzeile
    expect(analysiereImport(datei, OPTIONEN)).toEqual({ ok: false, fehler: 'kopf' });
    const mitKopf = ['Soyisim,Isim,Formular', 'Muster,Erika,X'].join('\n');
    const eigen = analysiereImport(mitKopf, { ...OPTIONEN, zuordnung: ['nachname', 'vorname', 'abgemeldet'] });
    if (!eigen.ok) throw new Error(eigen.fehler);
    expect(eigen.zeilen[0].daten).toMatchObject({ vorname: 'Erika', nachname: 'Muster', abgemeldet: true, formular: false });
    const doppelt = analysiereImport(mitKopf, { ...OPTIONEN, zuordnung: ['vorname', 'vorname', null] });
    if (!doppelt.ok) throw new Error(doppelt.fehler);
    expect(doppelt.zuordnung).toEqual(['nachname', 'vorname', 'formular']);
  });

  it('amerikanische Datei (Monat vorn): alle Zeilen Monat/Tag, auch Tage bis 12', () => {
    const datei = ['Isim,Soyisim,Dogum tarihi', 'Erika,Muster,9/24/2011', 'Max,Beispiel,3/4/2012', 'Lena,Muster,'].join('\n');
    const a = analysiereImport(datei, OPTIONEN);
    if (!a.ok) throw new Error(a.fehler);
    expect([a.datumsErkennung, a.datumsReihenfolge]).toEqual(['mt', 'mt']);
    expect(a.zeilen.map((z) => [z.daten.geburtsdatum, z.fehler])).toEqual([
      ['2011-09-24', []],
      ['2012-03-04', []],
      [null, []],
    ]);
    // Gegen die Erkennung Tag/Monat erzwungen: mehrdeutige Zellen folgen der Wahl, eindeutige bleiben bei ihrer Lesart
    const erzwungen = analysiereImport(datei, { ...OPTIONEN, datumsReihenfolge: 'tm' });
    if (!erzwungen.ok) throw new Error(erzwungen.fehler);
    expect([erzwungen.datumsErkennung, erzwungen.datumsReihenfolge]).toEqual(['mt', 'tm']);
    expect(erzwungen.zeilen.map((z) => z.daten.geburtsdatum)).toEqual(['2011-09-24', '2012-04-03', null]);
  });

  it('unklare Datei (alle Schrägstrich-Daten passen zu beiden): Tag/Monat vorgewählt, die Wahl Monat/Tag gilt für alle', () => {
    const datei = [
      'Isim,Soyisim,Dogum tarihi',
      'Erika,Muster,3/4/2012',
      'Max,Beispiel,6/5/2013',
      'Lena,Muster,5/5/2014',
      'Tom,Örnek,01.02.2015',
      'Ada,Örnek,2016-07-08',
    ].join('\n');
    const a = analysiereImport(datei, OPTIONEN);
    if (!a.ok) throw new Error(a.fehler);
    expect([a.datumsErkennung, a.datumsReihenfolge]).toEqual(['unklar', 'tm']);
    expect(a.zeilen.map((z) => z.daten.geburtsdatum)).toEqual(['2012-04-03', '2013-05-06', '2014-05-05', '2015-02-01', '2016-07-08']);
    expect(a.zeilen.every((z) => z.fehler.length === 0)).toBe(true);
    const mt = analysiereImport(datei, { ...OPTIONEN, datumsReihenfolge: 'mt' });
    if (!mt.ok) throw new Error(mt.fehler);
    // Die Erkennung bleibt „unklar“; Punkt- und ISO-Daten ändern sich nicht
    expect([mt.datumsErkennung, mt.datumsReihenfolge]).toEqual(['unklar', 'mt']);
    expect(mt.zeilen.map((z) => z.daten.geburtsdatum)).toEqual(['2012-03-04', '2013-06-05', '2014-05-05', '2015-02-01', '2016-07-08']);
    // Ohne Schrägstrich-Daten: keine Wahl nötig, die Wahl ändert nichts
    const punkt = analysiereImport(['Isim,Soyisim,Dogum tarihi', 'Erika,Muster,03.04.2012'].join('\n'), {
      ...OPTIONEN,
      datumsReihenfolge: 'mt',
    });
    if (!punkt.ok) throw new Error(punkt.fehler);
    expect(punkt.datumsErkennung).toBe('keine');
    expect(punkt.zeilen[0].daten.geburtsdatum).toBe('2012-04-03');
  });

  it('gemischte Datei: mehrdeutige Daten sind Fehler, eindeutige bleiben', () => {
    const datei = [
      'Isim,Soyisim,Dogum tarihi',
      'Erika,Muster,24/9/2011',
      'Max,Beispiel,9/24/2011',
      'Lena,Muster,3/4/2012',
      'Tom,Örnek,5/5/2012',
      'Ada,Örnek,2012-04-03',
    ].join('\n');
    const a = analysiereImport(datei, OPTIONEN);
    if (!a.ok) throw new Error(a.fehler);
    expect(a.datumsErkennung).toBe('gemischt');
    expect(a.zeilen.map((z) => z.daten.geburtsdatum)).toEqual(['2011-09-24', '2011-09-24', null, '2012-05-05', '2012-04-03']);
    expect(a.zeilen.map((z) => z.fehler)).toEqual([[], [], [{ feld: 'geburtsdatum', art: 'datum' }], [], []]);
    expect(uebernehmbar(a.zeilen[2])).toBe(false);
    // Eine Wahl ändert daran nichts: mehrdeutige Zellen bleiben Fehler
    for (const datumsReihenfolge of ['tm', 'mt'] as const) {
      const gewaehlt = analysiereImport(datei, { ...OPTIONEN, datumsReihenfolge });
      if (!gewaehlt.ok) throw new Error(gewaehlt.fehler);
      expect(gewaehlt.datumsErkennung).toBe('gemischt');
      expect(gewaehlt.zeilen[2].fehler).toEqual([{ feld: 'geburtsdatum', art: 'datum' }]);
    }
  });

  it('deutsche/türkische Datei (Tag vorn) bleibt unverändert, auch mit mehrdeutigen Tagen', () => {
    const datei = ['Isim,Soyisim,Dogum tarihi', 'Erika,Muster,24/9/2011', 'Max,Beispiel,3/4/2012', 'Lena,Muster,01.03.2021'].join('\n');
    const a = analysiereImport(datei, OPTIONEN);
    if (!a.ok) throw new Error(a.fehler);
    expect([a.datumsErkennung, a.datumsReihenfolge]).toEqual(['tm', 'tm']);
    expect(a.zeilen.map((z) => [z.daten.geburtsdatum, z.fehler])).toEqual([
      ['2011-09-24', []],
      ['2012-04-03', []],
      ['2021-03-01', []],
    ]);
  });

  it('leere Datei, nur Kopfzeile, zu viele Zeilen', () => {
    expect(analysiereImport('', OPTIONEN)).toEqual({ ok: false, fehler: 'leer' });
    expect(analysiereImport(`${KOPF}\n,,,\n`, OPTIONEN)).toEqual({ ok: false, fehler: 'leer' });
    const viele = ['Isim,Soyisim', ...Array.from({ length: IMPORT_GRENZEN.zeilen + 1 }, (_, i) => `Kind${i},Muster`)].join('\n');
    expect(analysiereImport(viele, OPTIONEN)).toEqual({ ok: false, fehler: 'zuViele' });
  });
});
