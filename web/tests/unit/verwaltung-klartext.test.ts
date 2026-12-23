import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Die Verwaltung bedienen Ehrenamtliche. In sichtbaren Texten steht deshalb nichts aus der Werkstatt: keine Nummern von
 * Entscheidungen und offenen Punkten, keine Befehle, keine Namen von Umgebungsvariablen. „Audit-Log“ heißt „Protokoll“.
 */
const ORDNER = join(import.meta.dirname, '../../messages/verwaltung');
/** Prüfoberfläche der Sprachprüfung: `_notiz` ist ein Vermerk für die Entwicklung und wird nie gezeigt. */
const VERMERK = /^_/;
const WERKSTATT = [
  /\bADR \d/,
  /\bMN-\d/,
  /\bLM-\d/,
  /\bM-\d{3}/,
  /\bG-\d\d/,
  /\bK-\d\d/,
  /\bpnpm\b/,
  /\b[A-Z]{3,}_[A-Z_]+\b/,
  /Audit-Log/,
  /\(Slug\)/,
];

function* texte(wert: unknown, pfad: string): Generator<[string, string]> {
  if (typeof wert === 'string') yield [pfad, wert];
  else if (wert && typeof wert === 'object')
    for (const [k, v] of Object.entries(wert)) if (!VERMERK.test(k)) yield* texte(v, pfad ? `${pfad}.${k}` : k);
}

describe('Verwaltung: Klartext statt Werkstattsprache', () => {
  it('zeigt keine Kürzel, Befehle oder Variablennamen', () => {
    const treffer = readdirSync(ORDNER)
      .filter((d) => d.endsWith('.json'))
      .flatMap((d) => [...texte(JSON.parse(readFileSync(join(ORDNER, d), 'utf8')), d)])
      .filter(([, text]) => WERKSTATT.some((muster) => muster.test(text)))
      .map(([pfad, text]) => `${pfad}: ${text}`);
    expect(treffer).toEqual([]);
  });
});
