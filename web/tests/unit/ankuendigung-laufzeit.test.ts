import { describe, expect, it } from 'vitest';
import { inWorten, laufzeit } from '@/components/verwaltung/ankuendigungen/laufzeit';

const JETZT = new Date('2026-12-23T10:00:00Z');

describe('Laufzeit einer Ankündigung in Worten', () => {
  it('leere Felder: ab sofort, ohne Ende', () => {
    expect(laufzeit({}, JETZT)).toEqual({ von: null, bis: null, lage: 'offen' });
  });

  it('ohne Uhrzeit steht nur der Tag da, mit Uhrzeit beides', () => {
    const l = laufzeit({ sichtbarAbDatum: '2026-12-26', sichtbarAbZeit: '18:00', laeuftAbDatum: '2026-12-30' }, JETZT);
    expect(l.von).toContain('18:00 Uhr');
    expect(l.bis).toContain('30. Dezember 2026');
    expect(l.bis).not.toContain('Uhr');
    expect(l.lage).toBe('bald');
  });

  it('meldet ein Ende vor dem Beginn und ein vergangenes Ende', () => {
    expect(laufzeit({ sichtbarAbDatum: '2027-01-05', laeuftAbDatum: '2027-01-04' }, JETZT).lage).toBe('verkehrt');
    expect(laufzeit({ laeuftAbDatum: '2026-12-22' }, JETZT).lage).toBe('vorbei');
    // Heute endet erst am Abend
    expect(laufzeit({ laeuftAbDatum: '2026-12-23' }, JETZT).lage).toBe('offen');
  });

  it('halb getippte Daten zählen als leer', () => {
    expect(laufzeit({ sichtbarAbDatum: '2026-1', laeuftAbDatum: '' }, JETZT).von).toBeNull();
  });

  it('Tagesgrenzen gelten in Ortszeit, auch im Sommer', () => {
    expect(inWorten(new Date('2026-07-10T21:59:00Z'), 'bis')).not.toContain('Uhr');
    expect(inWorten(new Date('2026-07-09T22:00:00Z'), 'von')).not.toContain('Uhr');
  });
});
