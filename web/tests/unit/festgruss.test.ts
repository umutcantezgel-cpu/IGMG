import { describe, expect, it } from 'vitest';
import type { KalenderTag } from '@/lib/kalender/abgleich';
import { festgruss, freitagsgruss } from '@/lib/kalender/festgruss';

/** Lichtschrift der Startseite: hängt nur rund um Kandil, Ramadan und Bayram. */
describe('Festgruß der Startseite', () => {
  const tag = (schluessel: KalenderTag['schluessel'], datum: string, tage = 1): KalenderTag => ({
    id: `v-${schluessel}-${datum}`,
    art: 'kandil',
    datum,
    tage,
    schluessel,
    titel: null,
    beschreibung: null,
    vorlaeufig: true,
  });
  const jahr = [tag('ramazanBayrami', '2027-03-09', 3), tag('mirac', '2027-01-04'), tag('asure', '2027-06-15')];

  it('Kandil: zwei Tage vorher bis zum Tag, einen Tag früher schon im HTML', () => {
    expect(festgruss(jahr, '2026-12-31')).toBeNull();
    expect(festgruss(jahr, '2027-01-01')).toMatchObject({ von: '2027-01-02', bis: '2027-01-04', karte: 'kandil' });
    expect(festgruss(jahr, '2027-01-04')?.text).toBe('Kandiliniz mübarek olsun');
    expect(festgruss(jahr, '2027-01-05')).toBeNull();
  });

  it('Bayram: alle Festtage lang; Tage ohne Gruß bleiben still', () => {
    expect(festgruss(jahr, '2027-03-11')).toMatchObject({ bis: '2027-03-11', karte: 'bayram' });
    expect(festgruss(jahr, '2027-03-12')).toBeNull();
    expect(festgruss(jahr, '2027-06-15')).toBeNull();
  });

  it('Freitag: am Tag selbst und einen Tag früher im HTML, nicht neben einem Festgruß', () => {
    expect(freitagsgruss('2026-12-23', null)).toBeNull();
    expect(freitagsgruss('2026-12-24', null)).toBe('2026-12-25');
    expect(freitagsgruss('2026-12-25', null)).toBe('2026-12-25');
    expect(freitagsgruss('2026-12-26', null)).toBeNull();
    // Miraç am 4. Januar 2027: Der Festgruß hängt ab dem 2., am Freitag davor steht noch der Freitagsgruß
    expect(freitagsgruss('2027-01-01', festgruss(jahr, '2027-01-01'))).toBe('2027-01-01');
    expect(freitagsgruss('2027-03-12', { von: '2027-03-08', bis: '2027-03-12' })).toBeNull();
  });
});
