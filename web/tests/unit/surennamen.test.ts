import { describe, expect, it } from 'vitest';
import { passt, surenSchluessel } from '@/lib/quran/suche';
import { surenFuer, surenName } from '@/lib/quran/surennamen';
import { direktZiele } from '@/lib/suche/direkt';
import { sofortEintrag, sofortTreffer } from '@/lib/suche/sofort';

describe('Surennamen je Sprache', () => {
  it('nennt auf Türkisch den üblichen Namen, sonst die Umschrift der Quelle', () => {
    expect(surenName(1, 'Al-Faatiha', 'tr')).toBe('Fatiha');
    expect(surenName(114, 'An-Naas', 'tr')).toBe('Nas');
    expect(surenName(36, 'Yaseen', 'de')).toBe('Yaseen');
    expect(Array.from({ length: 114 }, (_, i) => surenName(i + 1, '', 'tr')).every((n) => n.length > 1)).toBe(true);
  });

  it('findet eine Sure unter beiden Namen', () => {
    const verzeichnis = surenFuer([{ nr: 9, nameAr: '', umschrift: 'At-Tawba' }], 'tr').map((s) =>
      sofortEintrag({ art: 'sure', titel: s.umschrift, auch: s.quellname, text: 'Sure 9', href: '/tr/kuran/9', nr: s.nr }),
    );
    expect(direktZiele(verzeichnis, 'Tevbe')).toHaveLength(1);
    expect(direktZiele(verzeichnis, 'Tawba')[0]).toMatchObject({ titel: 'Tevbe' });
  });

  // Namen, unter denen Kinder die kurzen Suren lernen; auf der deutschen Seite steht die Umschrift der Quelle
  it.each([
    [112, 'Al-Ikhlaas', 'ihlas', 'İhlas'],
    [113, 'Al-Falaq', 'felak', 'Felak'],
    [108, 'Al-Kawthar', 'kevser', 'KEVSER'],
    [18, 'Al-Kahf', 'kehf', 'Kehf'],
    [111, 'Al-Masad', 'tebbet', 'Tebbet'],
    [106, 'Quraish', 'kureyş', 'kureys'],
    [93, 'Ad-Dhuhaa', 'duha', 'Duhâ'],
    [94, 'Ash-Sharh', 'inşirah', 'insirah'],
    [97, 'Al-Qadr', 'kadir', 'Kadir'],
  ])('Sure %i (%s) findet man in jeder Sprache mit „%s“ und „%s“', (nr, umschrift, ...eingaben) => {
    const tuerkisch = surenName(nr, '', 'tr');
    for (const sprache of ['de', 'tr', 'en']) {
      const titel = surenName(nr, umschrift, sprache);
      const eintrag = sofortEintrag({ art: 'sure', titel, auch: [umschrift, tuerkisch], text: `Sure ${nr}`, href: `/quran/${nr}`, nr });
      for (const eingabe of eingaben) {
        expect(passt(eingabe, nr, surenSchluessel(titel, umschrift, tuerkisch, '')), `${sprache} ${eingabe}`).toBe(true);
        expect(sofortTreffer([eintrag], eingabe), `${sprache} ${eingabe}`).toHaveLength(1);
      }
    }
  });
});
