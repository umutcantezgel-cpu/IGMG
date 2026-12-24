import { describe, expect, it } from 'vitest';
import { gleichesWort } from '@/components/website/titelwort';

describe('Angetipptes Wort → Überschrift', () => {
  it('erkennt dasselbe Wort trotz Trennstellen und geschützter Leerzeichen', () => {
    expect(gleichesWort('Islam\u00ADunterricht', 'Islamunterricht', 'de')).toBe(true);
    expect(gleichesWort('Über\u00A0uns', ' Über uns ', 'de')).toBe(true);
    expect(gleichesWort('ÜBER UNS', 'Über uns', 'de')).toBe(true);
    expect(gleichesWort('İletişim', 'iletişim', 'tr')).toBe(true);
  });

  it('lässt verschiedene Wörter verschieden', () => {
    expect(gleichesWort('Vorstand', 'Unser Vorstand', 'de')).toBe(false);
    expect(gleichesWort('Kurse', 'Kürse', 'de')).toBe(false);
  });
});
