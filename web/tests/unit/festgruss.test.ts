import { describe, expect, it } from 'vitest';
import type { KalenderTag } from '@/lib/kalender/abgleich';
import { festgruss } from '@/lib/kalender/festgruss';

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
});
