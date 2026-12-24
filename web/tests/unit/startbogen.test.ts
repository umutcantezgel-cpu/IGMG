import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bogenArt, fastenZiel, leisteZaehltMit } from '@/components/website/start/bogenwahl';
import { ramadanImFenster } from '@/components/website/start/ramadan-fenster';
import { tagPlus } from '@/lib/kalender/raster';

/**
 * Startseite im Ramadan (Vorführpfad Station 1, B-20 statt B-06): Der Server rechnet die Ramadan-Tage des Fensters über
 * den Hidschri-Kalender (umalqura, vorläufig), der Browser vergleicht nur das heutige Datum. Ramadan 1448 nach umalqura:
 * 8. Februar bis 9. März 2027 (berechnet, kann von der Bekanntgabe abweichen – MN-15).
 */
const fenster = (von: string, tage = 47) => Array.from({ length: tage }, (_, i) => tagPlus(von, i));

describe('ramadanImFenster (Server, Hidschri-Logik)', () => {
  it('außerhalb des Ramadan: leer (Herbst 2026)', () => {
    expect(ramadanImFenster(fenster('2026-10-12'))).toEqual([]);
  });

  it('Fenster vor Ramadan-Beginn: genau die Tage ab dem 1. Ramadan', () => {
    const tage = ramadanImFenster(fenster('2027-01-20'));
    expect(tage[0]).toBe('2027-02-08');
    expect(tage).toContain('2027-02-20');
    expect(tage).not.toContain('2027-02-07');
    // fortlaufend, ohne Lücke
    tage.forEach((d, i) => i > 0 && expect(d).toBe(tagPlus(tage[i - 1], 1)));
  });

  it('Fenster über das Ende: der Bayram gehört nicht mehr dazu', () => {
    const tage = ramadanImFenster(fenster('2027-03-01', 20));
    expect(tage.at(-1)! >= '2027-03-08' && tage.at(-1)! <= '2027-03-09').toBe(true);
    expect(tage).not.toContain('2027-03-11');
  });
});

describe('bogenArt (Browser, ohne Kalender)', () => {
  const ramadan = ['2027-02-08', '2027-02-09', '2027-02-10'];

  it('im Ramadan: Fastentag, mit und ohne Vorschau-Schalter', () => {
    expect(bogenArt({ heute: '2027-02-09', ramadan, vorschau: false, gewaehlt: false })).toBe('fasten');
    expect(bogenArt({ heute: '2027-02-09', ramadan, vorschau: true, gewaehlt: true })).toBe('fasten');
  });

  it('außerhalb: nächstes Gebet; Vorschau nur mit Schalter UND Wahl', () => {
    expect(bogenArt({ heute: '2027-02-07', ramadan, vorschau: false, gewaehlt: false })).toBe('tag');
    expect(bogenArt({ heute: '2027-02-07', ramadan, vorschau: false, gewaehlt: true })).toBe('tag');
    expect(bogenArt({ heute: '2027-02-07', ramadan, vorschau: true, gewaehlt: false })).toBe('tag');
    expect(bogenArt({ heute: '2027-02-07', ramadan, vorschau: true, gewaehlt: true })).toBe('fasten-vorschau');
  });

  it('das Datum des Browsers entscheidet, nicht der Referenztag der statischen Seite', () => {
    // Seite am Vortag gebaut (Referenz 07.02.), im Browser ist schon der 1. Ramadan
    expect(bogenArt({ heute: '2027-02-08', ramadan, vorschau: false, gewaehlt: false })).toBe('fasten');
  });
});

describe('fastenZiel (Browser)', () => {
  const heute = { datum: '2027-02-09', imsak: '06:02', aksam: '17:36' };
  const morgen = { datum: '2027-02-10', imsak: '06:00' };
  const um = (zeit: string) => new Date(`2027-02-09T${zeit}:00+01:00`);

  it('vor Imsak bis Imsak, am Fastentag bis zum Iftar, danach bis zum nächsten Imsak', () => {
    expect(fastenZiel(heute, morgen, um('05:02'), true)).toEqual({ art: 'imsak', zeit: '06:02', restMs: 3_600_000 });
    expect(fastenZiel(heute, morgen, um('16:36'), true)).toEqual({ art: 'iftar', zeit: '17:36', restMs: 3_600_000 });
    expect(fastenZiel(heute, morgen, um('18:00'), true)).toEqual({ art: 'imsak', zeit: '06:00', restMs: 12 * 3_600_000 });
  });

  it('nach dem letzten Iftar steht wieder das nächste Gebet', () => {
    expect(fastenZiel(heute, morgen, um('18:00'), false)).toBeNull();
  });
});

describe('leisteZaehltMit (Zeile am Telefon sagt nichts doppelt)', () => {
  const zeiten = { gunes: '07:45', ogle: '12:45', ikindi: '15:10', yatsi: '19:10', quelle: 'berechnet' as const };
  const heute = { datum: '2027-02-09', imsak: '06:02', aksam: '17:36', ...zeiten };
  const morgen = { datum: '2027-02-10', imsak: '06:00', aksam: '17:38', ...zeiten };
  const um = (zeit: string, folgt: typeof morgen | null = morgen) => {
    const jetzt = new Date(`2027-02-09T${zeit}:00+01:00`);
    const ziel = fastenZiel(heute, folgt, jetzt, Boolean(folgt))!;
    return [ziel.art, leisteZaehltMit(ziel, heute, folgt, jetzt)];
  };

  it('vor Imsak und nach Yatsı zählt die Leiste selbst auf Imsak', () => {
    expect(um('05:02')).toEqual(['imsak', true]);
    expect(um('19:10')).toEqual(['imsak', true]);
    expect(um('23:30')).toEqual(['imsak', true]);
  });

  it('von Imsak bis İkindi zählt sie auf ein früheres Gebet, danach selbst auf Akşam', () => {
    expect(um('06:02')).toEqual(['iftar', false]);
    expect(um('13:00')).toEqual(['iftar', false]);
    expect(um('15:09')).toEqual(['iftar', false]);
    expect(um('15:10')).toEqual(['iftar', true]);
    expect(um('17:35')).toEqual(['iftar', true]);
  });

  it('nach dem Iftar zählt sie auf Yatsı, die Zeile schon auf Imsak', () => {
    expect(um('17:36')).toEqual(['imsak', false]);
    expect(um('19:09')).toEqual(['imsak', false]);
  });

  it('ohne den nächsten Tag vergleicht sie nur heute', () => {
    expect(um('16:00', null)).toEqual(['iftar', true]);
  });
});

describe('Bauweise der Startseite', () => {
  const quelle = (p: string) => readFileSync(join(import.meta.dirname, '..', '..', 'src', p), 'utf8');

  it('BuehneZeit und FastenZeile sind Client-Inseln ohne islamischen Kalender, Cookies oder Header', () => {
    for (const datei of ['BuehneZeit', 'FastenZeile']) {
      const s = quelle(`components/website/start/${datei}.tsx`);
      expect(s.startsWith("'use client'")).toBe(true);
      expect(s).not.toMatch(/gebetszeiten\/hijri|ramadan-fenster|next\/headers|document\.cookie/);
    }
  });

  it('Buehne (Server) liest den Schalter ramadan_vorschau und rechnet die Ramadan-Tage', () => {
    const s = quelle('components/website/start/Buehne.tsx');
    expect(s).toMatch(/funktionAn\('ramadan_vorschau'\)/);
    expect(s).toMatch(/ramadanImFenster\(/);
    expect(s).not.toMatch(/next\/headers|cookies\(|headers\(/);
  });
});
