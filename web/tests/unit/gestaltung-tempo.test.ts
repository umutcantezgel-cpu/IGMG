import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '../../src');
const DATEIEN = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((d) => d.endsWith('.css'));

/** Alle Auswahlen einer Datei mit Fundort, ohne Kommentare und Adressen. */
function auswahlen(datei: string): string[] {
  const css = readFileSync(join(SRC, datei), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/url\("[^"]*"\)/g, '');
  return [...css.matchAll(/([^{};]+)\{/g)].map((m) => `${datei}: ${m[1]!.trim().replace(/\s+/g, ' ')}`).filter((a) => !a.includes(': @'));
}

/**
 * Beim Laden hängt Next nach und nach Skripte an `<body>`, React setzt Zustände: Jedes Mal fragt der Browser, welche Regeln das
 * betrifft. Eine Regel, die er keinem Ding zuordnen kann, lässt ihn die ganze Seite neu berechnen – auf der Startseite kostete das
 * ein mittleres Telefon anderthalb Sekunden (ADR 0055 „Flüssig“ Nr. 32).
 */
describe('Tempo der Gestaltung', () => {
  const alle = DATEIEN.flatMap(auswahlen);

  it('findet die Auswahlen', () => expect(alle.length).toBeGreaterThan(2000));

  it('fragt nie mit `:has()` nach einem Nachbarn', () => {
    // Statt `footer:has(~ .leiste)` ein Datenattribut vom Server
    expect(alle.filter((a) => /:has\(\s*[~+]/.test(a))).toEqual([]);
  });

  it('nennt den Nachbarn beim Namen', () => {
    // Statt `> * + *` steht `> :not(:first-child)`
    expect(alle.filter((a) => /[~+]\s*\*(?!\s*\))/.test(a))).toEqual([]);
  });

  it('hängt `::details-content` nicht an ein `:has()` weiter oben', () => {
    expect(alle.filter((a) => /:has\([^{]*\)[^,]*\s[^,]*::details-content/.test(a))).toEqual([]);
  });
});
