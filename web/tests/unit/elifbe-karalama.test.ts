import { afterEach, describe, expect, it, vi } from 'vitest';
import { behalte } from '../../src/components/website/werkstatt/teile';
import glyphen from '../../src/lib/elifbe/glyphen.json';
import {
  BLATT,
  glaette,
  legeAb,
  leeresBlatt,
  leseBlatt,
  type Punkt,
  rohrstrich,
  satz,
  type Uebungsblatt,
} from '../../src/lib/elifbe/karalama';

/** Karalama (Welle 25): der Rechenkern des Übungsblatts, mit den zehn Buchstaben, die sich heute nachspuren lassen. */
const SLUGS = ['elif', 'be', 'te', 'dal', 'ra', 'ze', 'lam', 'nun', 'vav', 'mim'] as const;
const BOXEN = Object.fromEntries(SLUGS.map((s) => [s, glyphen.glyphen[s].box]));
const wuerfel = () => SLUGS[Math.floor(Math.random() * SLUGS.length)]!;

/** Vorzeichen der Fläche jedes Vierecks (Schnürsenkelformel) */
function laufrichtungen(d: string): number[] {
  return d
    .split('M')
    .slice(1)
    .map((v) => {
      const p = v
        .replace('z', '')
        .split('L')
        .map((e) => e.split(' ').map(Number) as [number, number]);
      return Math.sign(
        p.reduce((s, [x, y], i) => {
          const [nx, ny] = p[(i + 1) % p.length]!;
          return s + x * ny - nx * y;
        }, 0),
      );
    });
}

describe('Übungsblatt der Elifbe', () => {
  it('alle Vierecke der Feder laufen gleich herum, auch in einer Schleife', () => {
    const kreis: Punkt[] = Array.from({ length: 90 }, (_, i) => [300 + 200 * Math.cos(i / 10), 200 * Math.sin(i / 10)]);
    const richtungen = laufrichtungen(rohrstrich(glaette(kreis)));
    expect(richtungen.length).toBeGreaterThan(40);
    expect(new Set(richtungen.filter(Boolean)).size).toBe(1);
  });

  it('glättet auf gleiche Schritte und behält Anfang und Ende', () => {
    const z = glaette([
      [0, 0],
      [3, 1],
      [400, 0],
      [400.4, 300],
    ]);
    expect(z.slice(0, 2)).toEqual([0, 0]);
    expect(z.slice(-2)).toEqual([400, 300]);
    expect(z.every(Number.isInteger)).toBe(true);
    expect(z.length).toBeLessThan(70);
  });

  it('ein neuer Buchstabe verschiebt weder abgeschlossene Zeilen noch die Nachbarn in der laufenden', () => {
    const folge = Array.from({ length: 24 }, wuerfel);
    for (let n = 2; n <= folge.length; n++) {
      const [vorher, jetzt] = [satz(folge.slice(0, n - 1), BOXEN), satz(folge.slice(0, n), BOXEN)];
      vorher.plaetze.forEach((p, i) => {
        if (p.zeile < vorher.zeile || jetzt.zeile === vorher.zeile) expect(jetzt.plaetze[i]).toEqual(p);
      });
    }
  });

  it('wird nach höchstens 40 Buchstaben voll und hat nie mehr als sechs Zeilen; alles steht im Satzspiegel', () => {
    for (let lauf = 0; lauf < 500; lauf++) {
      const folge: string[] = [];
      while (!satz(folge, BOXEN).voll) folge.push(wuerfel());
      expect(folge.length).toBeGreaterThan(14);
      expect(folge.length).toBeLessThanOrEqual(40);
      const { plaetze, zeile } = satz(folge, BOXEN, true);
      expect(zeile).toBeLessThan(BLATT.zeilen);
      plaetze.forEach((p, i) => {
        const [links = 0, , rechts = 0] = BOXEN[folge[i]!]!;
        expect(p.tx + links * BLATT.mass).toBeGreaterThan(BLATT.links - 2);
        expect(p.tx + rechts * BLATT.mass).toBeLessThan(BLATT.rechts + 2);
      });
    }
  });

  it('liest nur, was es selbst geschrieben hat', () => {
    const gut = legeAb(leeresBlatt(), 'be', [[1, 2, 3, 4]]);
    expect(leseBlatt(JSON.stringify(gut), SLUGS)).toEqual(gut);
    const mit = (zeichen: unknown) => JSON.stringify({ version: 1, zeichen });
    for (const roh of [
      null,
      '',
      '{',
      'null',
      '[]',
      '{"version":2,"zeichen":[]}',
      mit('be'),
      mit([null]),
      mit([{ b: 'fremd', z: [[1, 2]] }]),
      mit([{ b: 'be', z: [[1, null]] }]),
      mit([{ b: 'be', z: [[1, 9999]] }]),
      mit([{ b: 'be', z: [Array(401).fill(1)] }]),
      mit([{ b: 'be', z: [[1], [1], [1], [1], [1]] }]),
      mit(Array(41).fill({ b: 'be', z: [] })),
    ])
      expect(leseBlatt(roh, SLUGS), String(roh).slice(0, 60)).toEqual(leeresBlatt());
  });

  it('langes Gekritzel macht das Blatt nicht unlesbar, ein volles Blatt bleibt unter 20 kB', () => {
    let blatt: Uebungsblatt = legeAb(leeresBlatt(), 'be', [Array.from({ length: 900 }, (_, i) => i * 7)]);
    expect(leseBlatt(JSON.stringify(blatt), SLUGS).zeichen).toHaveLength(1);
    blatt = leeresBlatt();
    const zug = glaette(Array.from({ length: 120 }, (_, i) => [800 - i * 10, -300 + 120 * Math.sin(i / 20)]));
    while (
      !satz(
        blatt.zeichen.map((z) => z.b),
        BOXEN,
      ).voll
    )
      blatt = legeAb(blatt, wuerfel(), [zug]);
    expect(JSON.stringify(blatt).length).toBeLessThan(20_000);
  });
});

describe('Als Bild sichern am Telefon', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('Abbrechen im Teilen-Feld gilt nicht als gesichert, sonst wäre „Neues Blatt“ ohne Nachfrage', async () => {
    const teilen = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new DOMException('', 'AbortError')).mockResolvedValueOnce();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('navigator', { canShare: () => true, share: teilen });
    const datei = new File([], 'blatt.png');
    expect(await behalte(datei)).toBe(false);
    expect(await behalte(datei)).toBe(true);
  });
});
