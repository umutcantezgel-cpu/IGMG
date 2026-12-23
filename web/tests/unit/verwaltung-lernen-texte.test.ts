import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BEREICHE } from '../../messages/bereiche';
import de from '../../messages/de.json';
import { VERWALTUNG } from '../../messages/verwaltung';

/**
 * Jeder fest geschriebene Text-Schlüssel der Oberfläche „Lernen“ in der Verwaltung (Schülertabelle, Import, Planer)
 * steht in den Sprachdateien. Typen und `pnpm sprachen:pruefen` sehen einen fehlenden Schlüssel nicht: Dort läse ein
 * Bildschirmleser den Schlüsselpfad vor (gefunden in der Nachprüfung vom 21.12.2026).
 */
const wurzel = join(import.meta.dirname, '..', '..');
const ORDNER = 'src/components/verwaltung/lernen';

// Zusammengesetzt wie in `src/i18n/request.ts` (Deutsch)
const texte: Record<string, unknown> = { ...de };
for (const datei of Object.values(BEREICHE)) Object.assign(texte, datei.de);
texte.verwaltung = Object.assign({}, de.verwaltung, ...Object.values(VERWALTUNG));

function gibtEs(pfad: string): boolean {
  let hier: unknown = texte;
  for (const teil of pfad.split('.')) {
    if (typeof hier !== 'object' || hier === null || !(teil in hier)) return false;
    hier = (hier as Record<string, unknown>)[teil];
  }
  return typeof hier === 'string';
}

/**
 * Alle `t('…')` mit dem Namensraum der letzten Vereinbarung desselben Namens davor (`useTranslations` und
 * `getTranslations`), auch beide Zweige von `t(bedingung ? '…' : '…')`.
 */
function schluesselIn(original: string): string[] {
  // `const [t, u] = await Promise.all([getTranslations('a'), getTranslations('b')])` wie zwei einzelne Vereinbarungen lesen
  const quelle = original.replace(
    /const \[([\w, ]+)\] = await Promise\.all\(\[((?:\s*getTranslations\('[\w.]+'\),?)+)/g,
    (_, namen: string, rufe: string) => {
      const raeume = [...rufe.matchAll(/'([\w.]+)'/g)].map((m) => m[1]);
      return namen
        .split(',')
        .map((n, i) => (raeume[i] ? `const ${n.trim()} = getTranslations('${raeume[i]}')` : ''))
        .join(';');
    },
  );
  const raum = new Map<string, string>();
  const gefunden: string[] = [];
  const muster =
    /const (\w+) = (?:await )?(?:use|get)Translations\('([\w.]+)'\)|\b(\w+)(?:\.rich)?\(\s*(?:[^()'`]*\?\s*'([\w.]+)'\s*:\s*)?'([\w.]+)'\s*[,)]/g;
  for (const m of quelle.matchAll(muster)) {
    if (m[1]) raum.set(m[1], m[2]);
    else if (raum.has(m[3])) for (const s of [m[4], m[5]]) if (s) gefunden.push(`${raum.get(m[3])}.${s}`);
  }
  return gefunden;
}

describe('Texte der Verwaltung „Lernen“', () => {
  const dateien = readdirSync(join(wurzel, ORDNER)).filter((d) => d.endsWith('.tsx'));

  it('findet Schlüssel (Gegenprobe des Prüfers)', () => {
    const in_ = (datei: string) => schluesselIn(readFileSync(join(wurzel, ORDNER, datei), 'utf8'));
    expect(in_('SchuelerZeile.tsx')).toContain('verwaltung.schuelertabelle.tabelle.mehrzeilig');
    // Zweige einer Bedingung und getTranslations
    expect(in_('LehrplanPlaner.tsx')).toEqual(
      expect.arrayContaining(['verwaltung.planer.ansage.keinFrueher', 'verwaltung.planer.ansage.keinSpaeter']),
    );
    // Jede Datei mit Übersetzungen liefert Schlüssel – sonst prüfte ihr Fall unten nichts
    for (const datei of dateien) {
      const quelle = readFileSync(join(wurzel, ORDNER, datei), 'utf8');
      if (/Translations\('/.test(quelle)) expect(schluesselIn(quelle).length, datei).toBeGreaterThan(0);
    }
    expect(gibtEs('verwaltung.schuelertabelle.tabelle.gibtEsNicht')).toBe(false);
  });

  it.each(dateien)('%s: jeder feste Schlüssel ist übersetzt', (datei) => {
    const fehlend = schluesselIn(readFileSync(join(wurzel, ORDNER, datei), 'utf8')).filter((s) => !gibtEs(s));
    expect([...new Set(fehlend)]).toEqual([]);
  });
});
