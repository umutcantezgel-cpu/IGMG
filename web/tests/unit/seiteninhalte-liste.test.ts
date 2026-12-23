import { describe, expect, it } from 'vitest';
import {
  benenne,
  ersteReihe,
  naechsteReihe,
  nummeriert,
  spracheAus,
  sprachstand,
  stelleIn,
  versetze,
} from '@/components/verwaltung/seiteninhalte/hilfen';

/** Aufklappbare Einträge der Seiteninhalte: Name, Übersetzungsstand, Reihenfolge und Schlüssel (Welle 15, Punkt D2). */
describe('Name eines Eintrags', () => {
  it('nimmt das treffendste ausgefüllte Feld, sonst eine andere Sprache', () => {
    expect(benenne({ text: { de: 'Text' }, titel: { de: ' Titel ' } })).toBe('Titel');
    expect(benenne({ titel: { de: '', tr: 'Başlık' } })).toBe('Başlık');
    expect(benenne({ punkte: [{ de: '' }, { de: 'Zweiter' }] })).toBe('Zweiter');
    expect(benenne({ titel: { de: '  ' } })).toBe('');
  });
});

describe('Übersetzungsstand', () => {
  it('misst jede Sprache an den vorhandenen Texten', () => {
    const wert = { titel: { de: 'A', tr: 'A', en: '' }, punkte: [{ de: 'B' }, { de: '' }] };
    expect(sprachstand(wert)).toEqual({ de: 'voll', tr: 'teils', en: 'leer' });
  });
  it('übergeht Adressen je Sprache und meldet ohne Sprachfelder nichts', () => {
    expect(sprachstand({ url: { de: 'https://example.test' } })).toBeNull();
    expect(sprachstand({ titel: { de: 'A', tr: 'A', en: 'A' }, link: { de: 'x' } })).toEqual({ de: 'voll', tr: 'voll', en: 'voll' });
  });
});

describe('Feldpfade', () => {
  it('führen zu Eintrag und Sprache', () => {
    expect(stelleIn('werte', 'werte.2.titel.de')).toBe(2);
    expect(stelleIn('werte', 'werte')).toBe(-1);
    expect(stelleIn('werte', 'werte2.0.titel')).toBe(-1);
    expect(spracheAus('werte.2.titel.tr')).toBe('tr');
    expect(spracheAus('vorstand.0.name')).toBeUndefined();
  });
});

describe('Reihenfolge und Schlüssel', () => {
  const liste = ['a', 'b', 'c', 'd'].map((name, reihenfolge) => ({ name, reihenfolge }));
  const schluessel = (von: ReturnType<typeof ersteReihe<(typeof liste)[number]>>) =>
    Object.fromEntries(von.eintraege.map((e, i) => [e.name, von.schluessel[i]]));

  it('versetzt nach vorn und hinten, ohne etwas zu verlieren', () => {
    expect(versetze(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(versetze(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });
  it('behält beim Verschieben den Schlüssel am Eintrag', () => {
    const alt = ersteReihe(liste);
    expect(schluessel(naechsteReihe(alt, nummeriert(versetze(liste, 0, 2))))).toEqual(schluessel(alt));
  });
  it('behält ihn beim Bearbeiten und Löschen und vergibt keinen zweimal', () => {
    const alt = ersteReihe(liste);
    const bearbeitet = naechsteReihe(
      alt,
      liste.map((e, i) => (i === 1 ? { ...e, name: 'B' } : e)),
    );
    expect(bearbeitet.schluessel).toEqual(alt.schluessel);
    const kuerzer = naechsteReihe(alt, nummeriert(liste.filter((_, i) => i !== 1)));
    expect(kuerzer.schluessel).toEqual(['e0', 'e2', 'e3']);
    const laenger = naechsteReihe(kuerzer, nummeriert([...kuerzer.eintraege, { name: 'neu', reihenfolge: 3 }]));
    expect(laenger.schluessel).toEqual(['e0', 'e2', 'e3', 'e4']);
  });
  it('hält zwei gleiche Einträge auseinander', () => {
    const gleich = [{ name: '' }, { name: '' }];
    const reihe = naechsteReihe(ersteReihe(gleich), [...gleich, { name: '' }]);
    expect(new Set(reihe.schluessel).size).toBe(3);
  });
});
