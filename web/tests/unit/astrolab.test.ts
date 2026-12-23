import { describe, expect, it } from 'vitest';
import {
  hoeheBeiSchatten,
  sonne,
  stand,
  stundenwinkelBei,
  stundenwinkelDerSonne,
  uhrzeitBei,
  uhrzeitInRichtung,
  zeitpunkt,
  zonenMinuten,
} from '@/lib/astrolab/himmel';
import { EKLIPTIK, hoehenkreis, netzPunkt, PLATTE, punkt, radius, richtungskreis } from '@/lib/astrolab/scheibe';
import { STERNE } from '@/lib/astrolab/sterne';
import { naeherungRoh, qiblaRichtung } from '@/lib/gebetszeiten/berechnung';
import { STANDARD_EINSTELLUNGEN } from '@/lib/gebetszeiten/typen';

/** Astrolabium (ADR 0055, Welle 6): Himmelsrechnung gegen die Bibliothek der Gebetszeiten, Zeichnung gegen die Rechnung. */
const { breite, laenge } = STANDARD_EINSTELLUNGEN;

describe('Himmel über Wetzlar', () => {
  it.each(['2026-01-15', '2026-03-20', '2026-09-01', '2026-12-23'])('%s: Sonnenstände stimmen auf zwei Minuten', (datum) => {
    const v = zonenMinuten(datum);
    const roh = naeherungRoh(datum, breite, laenge);
    const dekl = sonne(zeitpunkt(datum, 720, v)).deklination;
    const bei = (hoehe: number, seite: 1 | -1) =>
      zeitpunkt(datum, uhrzeitBei(seite * (stundenwinkelBei(hoehe, dekl, breite) ?? NaN), datum, laenge, v), v);
    const abweichung = (a: number, b: number) => Math.abs(a - b) / 60_000;
    expect(abweichung(bei(-18, -1), roh.imsak)).toBeLessThan(2);
    expect(abweichung(bei(-0.833, -1), roh.gunes)).toBeLessThan(2);
    expect(abweichung(zeitpunkt(datum, uhrzeitBei(0, datum, laenge, v), v), roh.ogle)).toBeLessThan(2);
    expect(abweichung(bei(hoeheBeiSchatten(dekl, breite), 1), roh.ikindi)).toBeLessThan(2);
    expect(abweichung(bei(-0.833, 1), roh.aksam)).toBeLessThan(2);
  });

  it('um den 21. Juni wird es nie Nacht, am 21. Dezember schon', () => {
    const dekl = (d: string) => sonne(Date.parse(`${d}T12:00:00Z`)).deklination;
    expect(stundenwinkelBei(-18, dekl('2026-06-21'), breite)).toBeNull();
    expect(stundenwinkelBei(-18, dekl('2026-12-21'), breite)).not.toBeNull();
  });

  it('die Sonne steht zur gemeldeten Uhrzeit in Richtung Mekka; kurz vor Weihnachten nie', () => {
    const qibla = qiblaRichtung();
    const v = zonenMinuten('2026-06-21');
    const m = uhrzeitInRichtung(qibla, '2026-06-21', breite, laenge, v)!;
    const ms = zeitpunkt('2026-06-21', m, v);
    expect(stand(stundenwinkelDerSonne(ms, laenge), sonne(ms).deklination, breite).richtung).toBeCloseTo(qibla, 1);
    expect(uhrzeitInRichtung(qibla, '2026-12-23', breite, laenge, 60)).toBeNull();
  });
});

describe('Scheibe', () => {
  it('Höhenkreis und Richtungskreis gehen durch denselben Punkt wie Stundenwinkel und Deklination', () => {
    for (const [h, d] of [
      [-40, 10],
      [75, 20],
      [20, -15],
    ]) {
      const p = punkt(h, d);
      const s = stand(h, d, breite);
      for (const k of [hoehenkreis(s.hoehe, breite), richtungskreis(s.richtung, breite)])
        expect(Math.hypot(p.x - k.x, p.y - k.y)).toBeCloseTo(k.r, 6);
    }
  });

  it('die Sonne liegt das ganze Jahr auf dem Ring, alle Sterne liegen auf der Platte', () => {
    for (let i = 0; i < 12; i++) {
      const s = sonne(Date.UTC(2026, i, 9));
      const p = netzPunkt(s.rektaszension, s.deklination);
      expect(Math.hypot(p.x - EKLIPTIK.x, p.y)).toBeCloseTo(EKLIPTIK.r, 6);
    }
    for (const s of STERNE) expect(radius(s.dekl)).toBeLessThan(PLATTE);
  });
});
