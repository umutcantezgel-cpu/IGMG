import { describe, expect, it } from 'vitest';
import { geuebteBuchstaben, kuendigtTafelAn } from '@/components/lernapp/Beispieltafel';
import { type BauEingabe, type BauEintrag, type BauUebersetzung, baueEinheit, tippBeispiele } from '@/lib/lernapp/paket/bauen';

/**
 * Bedeutungen neben den Beispielen der Grammatik-Tipps (Welle 21): nur die Übersetzung, die dasselbe Wort im Kurs schon hat, unter
 * denselben Regeln der Sichtbarkeit; bei verschiedenen Übersetzungen keine. Neutrale Testwörter.
 */
const basis = { status: 'veroeffentlicht' as const, verfasstVon: null, pruefungen: [], religionsbezug: false };
const quelle = { quelle: 'test:tipp-beispiele', lizenz: 'CC-BY-SA-4.0', namensnennung: null };
const beispiel = (nr: number, text: string, bedeutung: string, religionsbezug = false) => ({
  eintrag: {
    ...basis,
    ...quelle,
    religionsbezug,
    inhaltHash: `e${nr}`,
    art: 'lemma',
    schluessel: `tr.a1.e09.w00${nr}`,
    text,
  } as BauEintrag,
  uebersetzung: {
    ...basis,
    ...quelle,
    inhaltHash: `u${nr}`,
    bezug: `tr.a1.e09.w00${nr}`,
    text: bedeutung,
    alternativen: [],
  } as BauUebersetzung,
});
const absatz = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const inhalt = {
  type: 'doc' as const,
  content: [absatz('[Erklärung]'), { type: 'blockquote', content: ['masa', 'kalem', 'gelmek', 'defter', 'Masa'].map(absatz) }],
};

const eingabe: BauEingabe = {
  richtung: 'tr-aus-de',
  einheit: {
    ...basis,
    inhaltHash: 'einheit',
    schluessel: 'tr.a1.e01',
    stufe: 'a1',
    reihenfolge: 1,
    thema: { de: 'Probe' },
    symbol: null,
    nurFuerAusgang: null,
  },
  lektionen: [
    {
      ...basis,
      inhaltHash: 'lektion',
      schluessel: 'tr.a1.e01.l01',
      art: 'lektion',
      ziel: {},
      aufgaben: [{ ...basis, inhaltHash: 'aufgabe', schluessel: 'tr.a1.e01.l01.a01', typ: 'grammatik_tipp', daten: { tipp: 't01' } }],
    },
  ],
  eintraege: new Map(),
  uebersetzungen: new Map(),
  tipps: [{ ...basis, inhaltHash: 'tipp', schluessel: 'tr.a1.e01.de.t01', titel: '[Tipp]', inhalt }],
  beispiele: [
    beispiel(1, 'masa', 'Tisch'),
    beispiel(2, 'kalem', 'Stift', true),
    beispiel(3, 'gelmek', 'kommen'),
    beispiel(4, 'gelmek', 'ankommen'),
  ],
  audio: new Map(),
};

describe('Tipp-Beispiele', () => {
  it('Beispiele sind die Absätze der Zitatblöcke', () => {
    expect(tippBeispiele(inhalt)).toEqual(['masa', 'kalem', 'gelmek', 'defter', 'Masa']);
    expect(tippBeispiele({ type: 'doc' })).toEqual([]);
  });

  it('Bedeutung nur bei wörtlich gleichem, sichtbarem und eindeutig übersetztem Eintrag', () => {
    const a = baueEinheit(eingabe, { ungeprueftZeigen: false })!.paket.lektionen[0]!.aufgaben[0]!;
    if (a.typ !== 'grammatik_tipp') throw new Error(a.typ);
    expect(a.abschnitte.flatMap((x) => x.beispiele ?? []).map((b) => [b.ziel.text, b.uebersetzung?.text])).toEqual([
      ['masa', 'Tisch'],
      ['kalem', undefined],
      ['gelmek', undefined],
      ['defter', undefined],
      ['Masa', undefined],
    ]);
  });
});

describe('geübte Buchstaben (Tafel)', () => {
  it('einzeln genannte Buchstaben im Titel, nur im Vorkurs Türkisch', () => {
    expect(geuebteBuchstaben('tr.a1.e00-de.de.t02', 'tr', 'c ist „dsch“, ç ist „tsch“, ş ist „sch“')).toEqual(['c', 'ç', 'ş']);
    expect(geuebteBuchstaben('tr.a1.e00-de.de.t03', 'tr', 'I und İ')).toEqual(['ı', 'i']);
    expect(geuebteBuchstaben('tr.a1.e01.de.t01', 'tr', 'o heißt er, sie und es')).toEqual([]);
    expect(geuebteBuchstaben('de.a1.e00-tr.tr.t01', 'de', 'ä, ö, ü')).toEqual([]);
    expect(geuebteBuchstaben('tr.a1.e00-de.de.t04', 'tr')).toEqual([]);
  });
});

it('ein Doppelpunkt am Ende kündigt die Tafel an: Dann steht der Text vor ihr', () => {
  expect(kuendigtTafelAn('Biçim kişiye göre değişir:')).toBe(true);
  expect(kuendigtTafelAn('يتغيّر شكل الفعل مع الضمير: ')).toBe(true);
  expect(kuendigtTafelAn('ş = sch: wie im Deutschen.')).toBe(false);
  expect(kuendigtTafelAn()).toBe(false);
});
