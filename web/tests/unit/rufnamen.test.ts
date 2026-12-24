import { expect, it } from 'vitest';
import { rufnamen, trennbar } from '@/lib/lernen/rufnamen';

it('Rufnamen: der Vorname genügt, gleiche Vornamen bekommen den Anfang des Nachnamens', () => {
  expect(rufnamen(['Emre Beispiel', 'Zeynep Beispiel'])).toEqual(['Emre', 'Zeynep']);
  expect(rufnamen(['Emre Beispiel', 'Emre Can ilk', 'Zeynep Beispiel'])).toEqual(['Emre B.', 'Emre İ.', 'Zeynep']);
  // Gleicher Vorname, gleicher Anfang: der ganze Name; ein einzelner Name bleibt
  expect(rufnamen(['Emre Beispiel', 'Emre Bertan', 'Emre'])).toEqual(['Emre Beispiel', 'Emre Bertan', 'Emre']);
  expect(rufnamen([' Ali  Test ', 'Ayşe'])).toEqual(['Ali', 'Ayşe']);
  expect(rufnamen([])).toEqual([]);
});

it('Lange Vornamen trennen sich nach der Silbe, nie bleibt ein einzelner Buchstabe', () => {
  const stellen = (n: string) => trennbar(n).replaceAll('\u00AD', '·');
  expect(stellen('Abdurrahman')).toBe('Abdur·rah·man');
  expect(stellen('Muhammed')).toBe('Muham·med');
  expect(stellen('Sümeyye K.')).toBe('Sümeyye K.');
  expect(stellen('Ali')).toBe('Ali');
});
