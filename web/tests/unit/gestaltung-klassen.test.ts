import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const APP = join(__dirname, '../../src/app');
const DATEIEN = ['globals.css', ...readdirSync(join(APP, 'gestaltung')).map((d) => `gestaltung/${d}`)].filter((d) => d.endsWith('.css'));

/** Klassen, die eine Datei selbst anlegt: `.name {` und `@utility name`. Zusammengesetzte Auswahlen zählen nicht. */
function klassenIn(datei: string): Set<string> {
  const css = readFileSync(join(APP, datei), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/url\("[^"]*"\)/g, '');
  const gefunden = new Set([...css.matchAll(/@utility ([\w-]+)/g)].map((m) => m[1]!));
  for (const [, auswahl] of css.matchAll(/([^{};]+)\{/g))
    for (const teil of auswahl!.split(',')) {
      const name = /^\s*\.([a-z][\w-]*)\s*$/.exec(teil)?.[1];
      if (name) gefunden.add(name);
    }
  return gefunden;
}

describe('Klassen der Gestaltung', () => {
  // Alle Bereichsdateien liegen in einem Bündel: Ein zweites `.arkade` in der Verwaltung hat einmal „Über uns“ geleert.
  it('jeder Klassenname gehört genau einer Datei', () => {
    const wo = new Map<string, string[]>();
    for (const datei of DATEIEN) for (const k of klassenIn(datei)) wo.set(k, [...(wo.get(k) ?? []), datei]);
    expect(wo.size).toBeGreaterThan(300);
    expect([...wo].filter(([, dateien]) => dateien.length > 1)).toEqual([]);
  });
});
