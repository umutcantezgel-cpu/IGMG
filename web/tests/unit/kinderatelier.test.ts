import { describe, expect, it } from 'vitest';
import { beschneide, BLATT, buchstabenblatt, freierPunkt, malblatt, MOTIVE, palette, STRICH, STUFEN } from '@/lib/ornament/ausmalbuch';
import { buendle } from '@/lib/ornament/buendel';
import { GERAETE, gruende, hintergrund, hintergrundSvg, MASSE } from '@/lib/ornament/hintergrund';
import { netzFuer, uebertrage, zellen } from '@/lib/ornament/raster';
import type { Punkt } from '@/lib/ornament/stern';
import { alsText, ANZAHL, ausText, FORM, GLASUREN, musterAus, RASTER, WAND, ZACKEN } from '@/lib/ornament/werkstatt';

/** Kinderatelier der Fliesenwerkstatt: weitere Raster, Hintergrundbild und Ausmalbuch. */
/** Ecken eines Pfads aus `pfad()`: je Vieleck ein absoluter Anfang, danach relative Schritte */
const eckenIn = (d: string): Punkt[] =>
  d.split('M').flatMap((vieleck) => {
    const z = (vieleck.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    let [x, y] = [0, 0];
    return Array.from({ length: z.length / 2 }, (_, i): Punkt => [(x += z[2 * i]!), (y += z[2 * i + 1]!)]);
  });
const WOERTER = ['Wetzlar', 'Fatih', 'çini', '7'];
const quadrat: Punkt[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

describe('Raster', () => {
  it('kennt nur Sterne mit acht, zehn und zwölf Zacken, nie mit sechs', () => {
    expect(Object.values(ZACKEN)).toEqual([8, 10, 12]);
    for (const raster of RASTER)
      for (const z of zellen(raster, FORM.start)) if (z.art === 'stern') expect(z.p.length).toBe(2 * ZACKEN[raster]);
  });

  it('zählt in jeder Zackenform dieselben Flächen', () => {
    for (const raster of RASTER) {
      const netz = netzFuer(raster);
      expect(netz.orte.length).toBe(ANZAHL[raster]);
      expect(netz.folge.toSorted((a, b) => a - b)).toEqual(netz.orte.map((_, nr) => nr));
      const arten = zellen(raster, FORM.start).map((z) => `${z.art} ${z.p.length}`);
      for (const innen of [FORM.von, 0.6, 0.68, 0.82, FORM.bis]) {
        expect(netz.teile(innen).length).toBe(ANZAHL[raster]);
        expect(zellen(raster, innen).map((z) => `${z.art} ${z.p.length}`)).toEqual(arten);
      }
    }
  });

  it('spiegelt in sich, und jede Fläche der Wand ist mit den Pfeiltasten erreichbar', () => {
    for (const raster of RASTER) {
      const { gespiegelt, orte, reihen, kernIn } = netzFuer(raster);
      gespiegelt.forEach((gruppe, nr) => {
        expect(gruppe).toContain(nr);
        for (const g of gruppe) {
          expect(orte[g]?.art).toBe(orte[nr]?.art);
          expect(gespiegelt[g]?.toSorted((a, b) => a - b)).toEqual(gruppe.toSorted((a, b) => a - b));
        }
      });
      const erreichbar = new Set([...reihen.flat(), ...kernIn.values()]);
      orte.forEach((o, nr) => {
        if (o.x >= 0 && o.x <= WAND && o.y >= 0 && o.y <= WAND) expect(erreichbar.has(nr)).toBe(true);
      });
    }
  });

  it('nimmt die Farben spiegelgleich in ein anderes Raster mit', () => {
    for (const wort of WOERTER) {
      const wand = musterAus(wort);
      expect(uebertrage(wand, 'acht', 'acht')).toEqual(wand);
      for (const raster of ['zehn', 'zwoelf'] as const) {
        const neu = uebertrage(wand, 'acht', raster);
        expect(neu.length).toBe(ANZAHL[raster]);
        expect(neu.every((f) => wand.includes(f))).toBe(true);
        netzFuer(raster).gespiegelt.forEach((gruppe, nr) => {
          for (const g of gruppe) expect(neu[g]).toBe(neu[nr]);
        });
      }
    }
  });

  it('Zwölfstern: Der Vierzack zwischen den Sternen trägt den Grund, sonst läse er sich als Kreuz', () => {
    const kerne = zellen('zwoelf', FORM.start).filter((z) => z.art === 'kern');
    expect(kerne.every((z) => z.p.length === 24)).toBe(true);
  });

  it('geteilter Link trägt das Raster, frühere Links bleiben Achtsterne', () => {
    for (const raster of RASTER) {
      const farben = Array.from({ length: ANZAHL[raster] }, (_, i) => (i * 3) % 8);
      const text = alsText(farben, 0.62, raster);
      expect(ausText(text)).toEqual({ raster, farben, innen: 0.62 });
      expect(ausText(`${text}A`)).toBeNull();
    }
    expect(alsText(musterAus('x'), 0.7)).toMatch(/^70\./);
    expect(ausText(`z70.${'A'.repeat(ANZAHL.acht / 2)}`)).toBeNull();
  });
});

describe('Hintergrundbild', () => {
  it('bleibt oben leer für Uhr und Datum und reicht unten bis an den Rand', () => {
    for (const raster of RASTER)
      for (const geraet of GERAETE) {
        const mass = MASSE[geraet];
        const farben = uebertrage(musterAus('Wetzlar'), 'acht', raster);
        const bild = hintergrund(raster, FORM.start, farben, gruende(raster, farben)[0]!, mass);
        expect(bild.breite / bild.hoehe).toBeCloseTo(mass.b / mass.h, 2);
        const ys = bild.teile.flatMap((t) => eckenIn(t.d).map((q) => q[1]));
        expect(Math.min(...ys)).toBeGreaterThan(bild.hoehe * (1 - mass.leer) - 60);
        expect(Math.max(...ys)).toBeGreaterThan(bild.hoehe * 0.95);
      }
  });

  it('bietet zwei bis vier Farben der eigenen Wand als Grund, zuerst die der Zwischenfelder', () => {
    for (const wort of WOERTER) {
      const wand = musterAus(wort);
      const wahl = gruende('acht', wand);
      expect(wahl.length).toBeGreaterThanOrEqual(2);
      expect(wahl.length).toBeLessThanOrEqual(4);
      expect(new Set(wahl).size).toBe(wahl.length);
      expect(wahl.every((f) => wand.includes(f))).toBe(true);
    }
  });

  it('wird ein eigenständiges Bild in Bildpunkten des Geräts', () => {
    const wand = musterAus('Fatih');
    const svg = hintergrundSvg(hintergrund('acht', 0.7, wand, 3, MASSE.telefon), MASSE.telefon, (g) => `farbe-${g}`);
    expect(svg).toContain('width="1290" height="2796"');
    expect(svg).toContain('fill="farbe-kobalt"');
    expect(svg).not.toContain('var(');
  });
});

describe('Ausmalbuch', () => {
  it('jedes Blatt hat in jeder Stufe Flächen und bleibt auf A4', () => {
    for (const raster of RASTER) {
      const wand = { raster, innen: FORM.start, farben: uebertrage(musterAus('Wetzlar'), 'acht', raster) };
      for (const stufe of STUFEN)
        for (const blatt of [...MOTIVE.map((m) => malblatt(m, wand, stufe)), buchstabenblatt(wand, stufe)]) {
          expect(blatt.flaechen.length).toBeGreaterThan(3);
          for (const { d, farbe } of blatt.flaechen) {
            expect(GLASUREN[farbe]).toBeDefined();
            const [xs, ys] = [eckenIn(d).map((q) => q[0]), eckenIn(d).map((q) => q[1])];
            expect(Math.min(...xs, ...ys)).toBeGreaterThanOrEqual(5);
            expect(Math.max(...xs)).toBeLessThanOrEqual(BLATT.b - 5);
            expect(Math.max(...ys)).toBeLessThanOrEqual(BLATT.h - 5);
          }
        }
    }
  });

  it('feinere Stufe: dünnere Linie, mehr Flächen', () => {
    expect(STRICH.grob).toBeGreaterThan(STRICH.mittel);
    expect(STRICH.mittel).toBeGreaterThan(STRICH.fein);
    const wand = { raster: 'acht', innen: FORM.start, farben: musterAus('Wetzlar') } as const;
    for (const motiv of MOTIVE) {
      const menge = STUFEN.map((s) => malblatt(motiv, wand, s).flaechen.reduce((n, f) => n + (f.d.match(/M/g)?.length ?? 0), 0));
      expect(menge).toEqual(menge.toSorted((a, b) => a - b));
      expect(new Set(menge).size).toBe(3);
    }
  });

  it('Malen nach Zahlen: Jede Zahl steht in der Legende und jede Farbe der Legende auf dem Blatt', () => {
    for (const wort of WOERTER)
      for (const stufe of STUFEN) {
        const { zahlen, legende } = malblatt('zahlen', { raster: 'acht', innen: 0.68, farben: musterAus(wort) }, stufe);
        expect(zahlen.length).toBeGreaterThan(10);
        expect([...new Set(zahlen.map((z) => z.farbe))].toSorted((a, b) => a - b)).toEqual(legende);
      }
  });

  it('nennt immer fünf verschiedene Farben, auch bei einfarbiger Wand', () => {
    const farben = Array.from({ length: ANZAHL.acht }, () => 0);
    expect(new Set(palette({ raster: 'acht', innen: 0.7, farben })).size).toBe(5);
  });

  it('beschneidet an einem Vieleck', () => {
    const rund = (p: readonly Punkt[]) => p.map(([x, y]) => `${x} ${y}`).toSorted();
    const verschoben = quadrat.map(([x, y]): Punkt => [x + 5, y + 5]);
    expect(rund(beschneide(verschoben, quadrat))).toEqual(['10 10', '10 5', '5 10', '5 5']);
    expect(beschneide(quadrat, quadrat)).toHaveLength(4);
    expect(
      beschneide(
        quadrat.map(([x, y]): Punkt => [x + 20, y]),
        quadrat,
      ),
    ).toEqual([]);
  });

  it('findet den Platz für die Zahl, auch neben einem Loch', () => {
    const frei = freierPunkt(quadrat);
    expect(frei.x).toBeCloseTo(5, 0);
    expect(frei.y).toBeCloseTo(5, 0);
    expect(frei.r).toBeCloseTo(5, 0);
    const loch = quadrat.map(([x, y]): Punkt => [x * 0.6, y]);
    const daneben = freierPunkt(quadrat, loch);
    expect(daneben.x).toBeGreaterThan(6);
    expect(daneben.r).toBeCloseTo(2, 0);
  });

  it('fasst gleiche Farben einer Lage zu einem Pfad zusammen, tiefe Lagen zuerst', () => {
    const pfade = buendle([
      { p: quadrat, farbe: 1, lage: 2 },
      { p: quadrat, farbe: 3, lage: 0 },
      { p: quadrat, farbe: 1, lage: 2 },
      { p: quadrat.slice(0, 2), farbe: 5 },
    ]);
    expect(pfade.map((b) => [b.lage, b.farbe])).toEqual([
      [0, 3],
      [2, 1],
    ]);
    expect(pfade[1]?.d.match(/M/g)?.length).toBe(2);
  });
});
