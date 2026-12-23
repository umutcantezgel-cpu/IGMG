import { describe, expect, it } from 'vitest';
import { SOFORT_MAX, sofortEintrag, sofortTreffer, type SofortEintrag } from '@/lib/suche/sofort';

const seite = (titel: string, text = '', stichworte = '') =>
  sofortEintrag({ art: 'seite', titel, text, href: `/${titel.toLowerCase()}`, stichworte });
const sure = (nr: number, titel: string, ar: string, auch?: string) =>
  sofortEintrag({ art: 'sure', titel, auch, text: `Sure ${nr}`, href: `/quran/${nr}`, nr, ar });

const VERZEICHNIS: SofortEintrag[] = [
  seite('Kontakt', 'Kontaktinformationen und Anfahrt', 'Adresse Telefon'),
  seite('Gebetszeiten', 'Tägliche Gebetszeiten', 'Namaz Freitagsgebet'),
  seite('Tesbih', 'Eine Gebetskette zum Antippen'),
  sure(1, 'Al-Faatiha', 'الفاتحة'),
  sure(3, 'Âl-i İmrân', 'آل عمران', 'Aal-i-Imraan'),
  sure(36, 'Yasin', 'يس', 'Yaseen'),
];
const titel = (q: string) => sofortTreffer(VERZEICHNIS, q).map((e) => e.titel);

describe('Sofortsuche: Vorschläge beim Tippen', () => {
  it('Titel zuerst, dann Beschreibung und Stichworte', () => {
    expect(titel('gebet')).toEqual(['Gebetszeiten', 'Tesbih']);
    expect(titel('telefon')).toEqual(['Kontakt']);
    expect(titel('namaz')).toEqual(['Gebetszeiten']);
  });

  it('Suren über Nummer, türkischen Namen, Umschrift der Quelle und arabischen Namen', () => {
    expect(titel('36')).toEqual(['Yasin']);
    expect(titel('1')).toEqual(['Al-Faatiha']);
    expect(titel('yaseen')).toEqual(['Yasin']);
    expect(titel('fatiha')).toEqual(['Al-Faatiha']);
    expect(titel('imran')).toEqual(['Âl-i İmrân']);
    expect(titel('يس')).toEqual(['Yasin']);
  });

  it('mehrere Wörter in beliebiger Reihenfolge, ein fremdes Wort ergibt nichts', () => {
    expect(titel('zeiten gebets')).toEqual(['Gebetszeiten']);
    expect(titel('gebet flugzeug')).toEqual([]);
  });

  it('unter zwei Zeichen nichts, sonst höchstens sechs', () => {
    expect(titel('g')).toEqual([]);
    expect(titel('  ')).toEqual([]);
    expect(
      sofortTreffer(
        Array.from({ length: 20 }, (_, i) => seite(`Seite ${i}`)),
        'seite',
      ),
    ).toHaveLength(SOFORT_MAX);
  });
});
