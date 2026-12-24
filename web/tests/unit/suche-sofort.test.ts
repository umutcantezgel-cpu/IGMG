import { describe, expect, it } from 'vitest';
import { ohneFuellwoerter, SOFORT_MAX, sofortEintrag, sofortTreffer, type SofortEintrag } from '@/lib/suche/sofort';

const seite = (titel: string, text = '', stichworte = '') =>
  sofortEintrag({ art: 'seite', titel, text, href: `/${titel.toLowerCase()}`, stichworte });
const sure = (nr: number, titel: string, ar: string, auch?: string) =>
  sofortEintrag({ art: 'sure', titel, auch, text: `Sure ${nr}`, href: `/quran/${nr}`, nr, ar, verse: 83 });

const VERZEICHNIS: SofortEintrag[] = [
  seite('Kontakt', 'Kontaktinformationen und Anfahrt', 'Adresse Telefon Parken Parkplatz Cenaze'),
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

  it('springt zum Vers: Nummern, Name, Wörter dazwischen; einen Vers, den es nicht gibt, bietet sie nicht an', () => {
    const weg = (q: string) => sofortTreffer(VERZEICHNIS, q).map((e) => e.href);
    for (const q of ['36:12', '36/12', '36 12', 'Yasin 12', 'yaseen, 12', 'Sure 36, Vers 12', '36. sure 12. ayet', 'يس 12'])
      expect(weg(q), q).toEqual(['/quran/36#v12']);
    expect(titel('imran 5')).toEqual(['Âl-i İmrân 3:5']);
    expect(weg('36:84')).toEqual([]);
    expect(weg('24.12.')).toEqual([]);
    expect(weg('Tes 3')).toEqual([]);
  });

  it('mehrere Wörter in beliebiger Reihenfolge, ein fremdes Wort ergibt nichts', () => {
    expect(titel('zeiten gebets')).toEqual(['Gebetszeiten']);
    expect(titel('gebet flugzeug')).toEqual([]);
  });

  it('Füllwörter zählen nicht mit, solange etwas anderes dasteht', () => {
    for (const q of ['yasin suresi', 'Yâsîn Suresi', 'Sure Yasin', 'yasin suresi oku', 'surah yaseen', 'wo ist yasin?', 'Sure 36'])
      expect(titel(q)[0], q).toBe('Yasin');
    expect(titel('wann ist Freitagsgebet')).toEqual(['Gebetszeiten']);
    expect(titel('namaz ne zaman?')).toEqual(['Gebetszeiten']);
    expect(ohneFuellwoerter('Sure')).toBeNull();
    expect(ohneFuellwoerter('wann ist')).toBeNull();
    expect(ohneFuellwoerter('yasin')).toBeNull();
    // „Sure“ allein findet, was es vorher fand
    expect(titel('Sure')).toEqual(['Al-Faatiha', 'Âl-i İmrân', 'Yasin']);
  });

  it('beim Tippen des Füllworts bleibt der Treffer stehen', () => {
    for (const q of ['yasin s', 'yasin su', 'yasin sures', 'namaz ne z']) expect(titel(q), q).toHaveLength(1);
    expect(titel('yasin flug')).toEqual([]);
  });

  describe('nachsichtig, wenn es sonst keinen Treffer gibt (Welle 21)', () => {
    it('ab fünf Zeichen eine Abweichung: fehlend, zu viel, vertauscht, falsch – auch schon beim Tippen', () => {
      for (const q of ['gebetszeten', 'gebetszeitten', 'gebetsziet', 'gebetszeuten', 'gebtszeiten'])
        expect(titel(q), q).toEqual(['Gebetszeiten']);
      for (const q of ['kontackt', 'kotnakt', 'telefno', 'kontakr']) expect(titel(q), q).toEqual(['Kontakt']);
      expect(titel('yassin')).toEqual(['Yasin']);
    });

    it('ein bekanntes Wort ab vier Zeichen am Anfang genügt (Zusammensetzung, türkische Endung)', () => {
      expect(titel('Parken')).toEqual(['Kontakt']);
      expect(titel('Parkplätze')).toEqual(['Kontakt']);
      expect(titel('cenazesi')).toEqual(['Kontakt']);
      expect(titel('namazda')).toEqual(['Gebetszeiten']);
      expect(titel('wo ist der parkplatzz?')).toEqual(['Kontakt']);
    });

    it('zwei Abweichungen, kurze oder fremde Wörter ergeben nichts', () => {
      for (const q of ['gebtszeten', 'namx', 'nmaz', 'xqzwv', 'flugzeug', 'gebetszeten flugzeug']) expect(titel(q), q).toEqual([]);
    });

    it('was es genau gibt, bleibt unter sich und in seiner Reihenfolge', () => {
      const mit = [...VERZEICHNIS, seite('Kontakte', 'Liste'), seite('Kontrakt')];
      expect(sofortTreffer(mit, 'kontakt').map((e) => e.titel)).toEqual(['Kontakt', 'Kontakte']);
    });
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
