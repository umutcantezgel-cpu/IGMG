import { describe, expect, it } from 'vitest';
import { haengeAuf, lampen, lesbar, lichtschrift } from '@/lib/ornament/lichtschrift';

/** Lichtschrift (Mahya): nur lesbare Zeichen, türkische Großschreibung, nichts ragt aus dem Kasten. */
describe('Lichtschrift', () => {
  it('schreibt groß in der Sprache des Grußes und lässt unbekannte Zeichen weg', () => {
    expect(lesbar('Hayırlı Cumalar', 'tr')).toBe('HAYIRLI CUMALAR');
    expect(lesbar('Kandiliniz mübarek olsun', 'tr')).toBe('KANDİLİNİZ MÜBAREK OLSUN');
    expect(lesbar('Schützenhilfe', 'de')).toBe('SCHÜTZENHILFE');
    expect(lesbar('Straße  <b>🙂 „Ağa’nın“', 'de')).toBe("STRASSE B AĞA'NIN");
    expect(lesbar('🙂')).toBe('');
  });

  it('Punkte stehen über, Cedillen unter dem Buchstaben', () => {
    expect(lampen('İ').punkte.map(([, z]) => z)).toContain(-2);
    expect(lampen('I').punkte.map(([, z]) => z)).not.toContain(-2);
    expect(Math.max(...lampen('Ş').punkte.map(([, z]) => z))).toBe(8);
  });

  it('bricht so um, dass die Lampen am größten werden', () => {
    expect(haengeAuf('KANDİLİNİZ MÜBAREK OLSUN', 1600, 300).zeilen).toHaveLength(1);
    expect(haengeAuf('KANDİLİNİZ MÜBAREK OLSUN', 500, 900).zeilen).toHaveLength(3);
    expect(haengeAuf('A B C D E F G H I J', 500, 900).zeilen).toHaveLength(10);
  });

  it('alle Lampen bleiben im Kasten', () => {
    for (const text of ['HAYIRLI CUMALAR', 'KANDİLİNİZ MÜBAREK OLSUN', 'OK', 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW']) {
      const kasten = { x: 90, y: 60, breite: 900, hoehe: 430 };
      const alle = lichtschrift(text, kasten).zeilen.flatMap((z) => z.lampen);
      expect(alle.length).toBeGreaterThan(20);
      expect(Math.min(...alle.map((l) => l.x))).toBeGreaterThanOrEqual(kasten.x);
      expect(Math.max(...alle.map((l) => l.x))).toBeLessThanOrEqual(kasten.x + kasten.breite);
      expect(Math.min(...alle.map((l) => l.y))).toBeGreaterThanOrEqual(kasten.y);
      expect(Math.max(...alle.map((l) => l.y))).toBeLessThanOrEqual(kasten.y + kasten.hoehe);
    }
  });
});
