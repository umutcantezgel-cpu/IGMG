import { describe, expect, it } from 'vitest';
import { mitRandrosen, secdeVerse } from '@/components/website/quran/randrosen';
import { type SatzVers, teileMitVersatz, versListeHtml } from '@/lib/quran/satz';

/**
 * Randrosen des Lesers (ADR 0055, Musterkatalog Nr. 16): Marken für Cüz und Secde neben dem Text. Der Vers selbst bleibt
 * Zeichen für Zeichen unverändert (Koran-Regeln); jede Marke trägt ein Wort, Adressen und Texte sind maskiert.
 */
const vers = (nr: number, text: string): SatzVers => ({ nr, teile: teileMitVersatz(text), tajwid: [], uebersetzung: null });
// Neutrale Testwörter, kein Koran-Text (G-06)
const VERSE = [vers(1, 'كلمة أولى'), vers(2, 'كلمة ثانية ۩'), vers(12, 'كلمة أخيرة')];

describe('Randrosen', () => {
  it('Secde nur dort, wo die Quelle das Zeichen trägt', () => {
    expect(secdeVerse(VERSE)).toEqual([2]);
  });

  it('setzt die Marke an den genannten Vers; ohne die Marken ist die Versliste unverändert', () => {
    const html = versListeHtml(1, VERSE, false);
    const mit = mitRandrosen(
      html,
      [
        { vers: 1, nr: 2, text: '2. Cüz', ziel: '/quran/cuz/2' },
        { vers: 2, text: 'Secde' },
      ],
      'de',
    );
    expect(mit.match(/class=randrose/g)).toHaveLength(2);
    expect(mit).toContain('<a href="/quran/cuz/2">2. Cüz</a>');
    expect(mit).toContain('<span>Secde</span>');
    expect(mit.replace(/<p class=randrose.*?<\/p>/g, '')).toBe(html);
  });

  it('maskiert Text und Adresse', () => {
    const mit = mitRandrosen(versListeHtml(1, VERSE, false), [{ vers: 1, text: 'a<b&c', ziel: '/x"y' }], 'de');
    expect(mit).toContain('a&lt;b&amp;c');
    expect(mit).toContain('href="/x&quot;y"');
  });
});
