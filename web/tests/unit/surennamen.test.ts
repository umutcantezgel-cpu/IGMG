import { describe, expect, it } from 'vitest';
import { surenFuer, surenName } from '@/lib/quran/surennamen';
import { direktZiele } from '@/lib/suche/direkt';

describe('Surennamen je Sprache', () => {
  it('nennt auf Türkisch den üblichen Namen, sonst die Umschrift der Quelle', () => {
    expect(surenName(1, 'Al-Faatiha', 'tr')).toBe('Fatiha');
    expect(surenName(114, 'An-Naas', 'tr')).toBe('Nas');
    expect(surenName(36, 'Yaseen', 'de')).toBe('Yaseen');
    expect(Array.from({ length: 114 }, (_, i) => surenName(i + 1, '', 'tr')).every((n) => n.length > 1)).toBe(true);
  });

  it('findet eine Sure unter beiden Namen', () => {
    const suren = surenFuer([{ nr: 9, nameAr: '', umschrift: 'At-Tawba' }], 'tr');
    expect(direktZiele('Tevbe', [], suren)).toHaveLength(1);
    expect(direktZiele('Tawba', [], suren)[0]).toMatchObject({ umschrift: 'Tevbe' });
  });
});
