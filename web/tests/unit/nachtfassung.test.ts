import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { nachtSkript, NACHT_SPEICHER } from '@/lib/gestaltung/nachtskript';

/** Nachtfassung (ADR 0056): das Skript vor dem ersten Zeichnen und die Regeln der Farbtokens. */

type Klick = (e: { target: unknown }) => void;

/** Führt das Skript mit einem nachgebauten Dokument aus. */
function starte(wahl: string | null, licht = 'ogle') {
  const speicher = new Map<string, string>(wahl === null ? [] : [[NACHT_SPEICHER, wahl]]);
  const dataset: Record<string, string> = { licht };
  let klick: Klick = () => {};
  let beobachtet: () => void = () => {};
  class Element {
    constructor(private wahl: string) {}
    closest() {
      return { dataset: { nachtwahl: this.wahl } };
    }
  }
  vm.runInNewContext(nachtSkript(), {
    localStorage: { getItem: (k: string) => speicher.get(k) ?? null, setItem: (k: string, v: string) => speicher.set(k, v) },
    document: {
      documentElement: { dataset },
      visibilityState: 'visible',
      addEventListener: (_: string, f: Klick) => (klick = f),
    },
    addEventListener: () => {},
    matchMedia: () => ({ matches: false }),
    Element,
    MutationObserver: class {
      constructor(f: () => void) {
        beobachtet = f;
      }
      observe() {}
    },
  });
  return {
    dataset,
    speicher,
    tippe: (w: string) => klick({ target: new Element(w) }),
    himmel: (l: string) => ((dataset.licht = l), beobachtet()),
  };
}

describe('Nachtfassung', () => {
  it('ohne Wahl und mit unbekanntem Wert gilt der Tag', () => {
    for (const w of [null, 'aus', 'quatsch']) {
      const { dataset } = starte(w, 'yatsi');
      expect(dataset.nacht).toBeUndefined();
      expect(dataset.nachtwahl).toBe('aus');
    }
  });

  it('gewählte Nacht gilt sofort, umschalten merkt sich das Gerät', () => {
    const s = starte('an');
    expect(s.dataset.nacht).toBe('');
    s.tippe('um');
    expect(s.dataset.nacht).toBeUndefined();
    expect(s.speicher.get(NACHT_SPEICHER)).toBe('aus');
    s.tippe('um');
    expect(s.dataset.nacht).toBe('');
    expect(s.speicher.get(NACHT_SPEICHER)).toBe('an');
  });

  it('„Nacht ab Isha“ folgt der Gebetszeit', () => {
    const s = starte('himmel', 'aksam');
    expect(s.dataset.nacht).toBeUndefined();
    s.himmel('yatsi');
    expect(s.dataset.nacht).toBe('');
    s.himmel('imsak');
    expect(s.dataset.nacht).toBeUndefined();
    expect(s.dataset.nachtwahl).toBe('himmel');
  });

  it('Flächen und Schriften nutzen im CSS die Namen, die nachts wechseln', () => {
    const app = join(import.meta.dirname, '..', '..', 'src', 'app');
    const dateien = [
      join(app, 'globals.css'),
      ...readdirSync(join(app, 'gestaltung'))
        .filter((n) => !['nacht.css', 'druckwerkstatt.css'].includes(n))
        .map((n) => join(app, 'gestaltung', n)),
    ];
    const funde = dateien.flatMap((d) =>
      readFileSync(d, 'utf8')
        .split('\n')
        .flatMap((z, i) =>
          /background(?:-color)?: var\(--color-(?:weiss|tinte|gruen-50|gruen-100)\);/.test(z) ||
          /(?<![-\w])color: var\(--color-(?:kobalt|tuerkis|koralle|gruen-700|gruen-800|gruen-950|gold-tief)\);/.test(z)
            ? [`${d.split('/').at(-1)}:${i + 1} ${z.trim()}`]
            : [],
        ),
    );
    expect(funde).toEqual([]);
  });
});
