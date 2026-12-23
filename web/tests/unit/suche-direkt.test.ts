import { describe, expect, it } from 'vitest';
import { DIREKT_MAX, direktZiele } from '@/lib/suche/direkt';

const seiten = [
  { schluessel: 'ramadan', titel: 'Ramadan', text: 'Imsakiye, Teravih und Fastenzeiten', href: '/ramadan', bereich: 'islam' },
  { schluessel: 'spenden', titel: 'Spenden', text: 'Bankverbindung und GiroCode', href: '/spenden', bereich: 'moschee' },
  { schluessel: 'quran', titel: 'Quran', text: 'Koran lesen und studieren', href: '/quran', bereich: 'islam' },
];
const suren = [
  { nr: 1, nameAr: 'الفاتحة', umschrift: 'Al-Faatiha' },
  { nr: 36, nameAr: 'يس', umschrift: 'Yaseen' },
  { nr: 55, nameAr: 'الرحمن', umschrift: 'Ar-Rahmaan' },
];
const namen = (q: string) => direktZiele(q, seiten, suren).map((z) => (z.art === 'seite' ? z.href : z.nr));

describe('direkte Ziele der Suche', () => {
  it('springt zu einem Vers, den es gibt', () => {
    const mit = suren.map((s) => ({ ...s, verseAnzahl: 83 }));
    expect(direktZiele('36:12', seiten, mit)).toEqual([{ art: 'sure', nr: 36, nameAr: 'يس', umschrift: 'Yaseen', vers: 12 }]);
    expect(direktZiele('fatiha 5', seiten, mit)).toMatchObject([{ nr: 1, vers: 5 }]);
    expect(direktZiele('36:99', seiten, mit)).toEqual([]);
  });

  it('findet Seiten über Titel und Beschreibung, Suren über Umschrift und arabischen Namen', () => {
    expect(namen('ramadan')).toEqual(['/ramadan']);
    expect(namen('Teravih')).toEqual(['/ramadan']);
    expect(namen('Koran lesen')).toEqual(['/quran']);
    expect(namen('Fatiha')).toEqual([1]);
    expect(namen('Yasin')).toEqual([36]);
    expect(namen('الرحمن')).toEqual([55]);
  });

  it('bleibt bei kurzen und fremden Begriffen leer und zeigt höchstens sechs', () => {
    expect(namen('al')).toEqual([]);
    expect(namen('xyzunbekannt')).toEqual([]);
    const viele = Array.from({ length: 20 }, (_, i) => ({ nr: i + 1, nameAr: '', umschrift: `Test ${i}` }));
    expect(direktZiele('test', [], viele)).toHaveLength(DIREKT_MAX);
  });
});
