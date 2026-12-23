import { describe, expect, it } from 'vitest';
import { kalenderblatt, ortstag, rundentage } from '@/components/lernapp/rundentage';

/** Zeitpunkt in der Ortszeit des Rechners, damit der Test in jeder Zeitzone dasselbe prüft */
const ort = (tag: string, uhr: string) => new Date(`${tag}T${uhr}`).toISOString();

describe('Wann wieder etwas zu wiederholen ist', () => {
  it('zählt die Karten je Kalendertag am Ort, den frühesten Tag zuerst', () => {
    const karten = [
      { faellig: ort('2027-01-19', '18:30:00') },
      { faellig: ort('2027-01-04', '23:59:00') },
      { faellig: ort('2027-01-19', '07:15:00') },
    ];
    expect(rundentage(karten)).toEqual([
      { tag: '2027-01-04', anzahl: 1, ab: karten[1]!.faellig },
      { tag: '2027-01-19', anzahl: 2, ab: karten[2]!.faellig },
    ]);
    expect(rundentage([])).toEqual([]);
  });

  it('nennt den Tag am Ort, auch kurz nach Mitternacht', () => {
    expect(ortstag(new Date(ort('2026-12-24', '00:05:00')))).toBe('2026-12-24');
  });

  it('zeigt volle Wochen ab Montag bis zum nächsten Rundentag, drei bis fünf', () => {
    const nah = kalenderblatt('2026-12-23', '2026-12-25')!;
    expect(nah).toHaveLength(21);
    expect(nah[0]).toBe('2026-12-21');
    const fern = kalenderblatt('2026-12-23', '2027-01-19')!;
    expect(fern).toHaveLength(35);
    expect(fern.at(-1)).toBe('2027-01-24');
    // Sonntag gehört noch zur laufenden Woche; der Montag danach beginnt die nächste
    expect(kalenderblatt('2026-12-27', '2026-12-28')![0]).toBe('2026-12-21');
    expect(kalenderblatt('2026-12-23', '2027-01-24')).toHaveLength(35);
    expect(kalenderblatt('2026-12-23', '2027-01-25')).toBeNull();
  });
});
