import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import formulare from '../../messages/bereiche/formulare.json';

/**
 * Hinweis „Testversion“ der Vorführung (ADR 0052 Nr. 9, ADR 0054) über jedem öffentlichen Formular: Der ALTCHA-Rückfall
 * der Vorführung öffnet alle öffentlichen Formulare, also zeigt auch jedes den Hinweis. Gemeinsame Stelle ist die Insel
 * (`FormularInsel hinweis=…`); geprüft wird, dass jede öffentliche Seite mit Formular ihn dort mitgibt.
 */
const WEBSITE = join(import.meta.dirname, '..', '..', 'src', 'app', '[locale]', '(website)');
function dateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((n) => {
    const p = join(ordner, n);
    return statSync(p).isDirectory() ? dateien(p) : /\.tsx$/.test(n) ? [p] : [];
  });
}
/** Öffnende `<FormularInsel …>`-Tags einer Datei (bis zum ersten `>` außerhalb geschweifter Klammern). */
function inselTags(quelle: string): string[] {
  const tags: string[] = [];
  for (let i = quelle.indexOf('<FormularInsel'); i >= 0; i = quelle.indexOf('<FormularInsel', i + 1)) {
    let tiefe = 0;
    let j = i + 1;
    for (; j < quelle.length; j++) {
      const c = quelle[j];
      if (c === '{') tiefe++;
      else if (c === '}') tiefe--;
      else if (c === '>' && tiefe === 0) break;
    }
    tags.push(quelle.slice(i, j + 1));
  }
  return tags;
}

describe('Hinweis „Testversion“ an öffentlichen Formularen', () => {
  const seiten = dateien(WEBSITE)
    .map((p) => ({ name: p.slice(WEBSITE.length + 1), tags: inselTags(readFileSync(p, 'utf8')) }))
    .filter((s) => s.tags.length > 0);

  it('es gibt Seiten mit Formular (Prüfung greift)', () => {
    expect(seiten.map((s) => s.name).sort()).toEqual(
      expect.arrayContaining([
        'bildung/voranmeldung/page.tsx',
        'kontakt/page.tsx',
        'meldung/page.tsx',
        'mitglied-werden/page.tsx',
        'newsletter/page.tsx',
        'veranstaltungen/[slug]/page.tsx',
        'webseite-fuer-moscheen/page.tsx',
      ]),
    );
  });

  it('jede Insel bekommt den Hinweis (FormularTestHinweis, bei der Voranmeldung mit Beispiel-IBAN)', () => {
    for (const s of seiten)
      for (const tag of s.tags) expect(tag, s.name).toMatch(/hinweis=\{<(FormularTestHinweis|VoranmeldungTestHinweis) sprache=\{sprache\}/);
  });

  it('Text in allen drei Sprachen, allgemein (ohne IBAN)', () => {
    for (const s of ['de', 'tr', 'en'] as const) {
      const t = formulare[s].formulare.testversion;
      // Der entscheidende Satz steht zugeklappt da: Testversion und keine echten Daten
      expect(t.titel).toMatch(/<b>[^<]+:<\/b> .{15,}/);
      expect(t.titel).toMatch({ de: /keine echten/, tr: /gerçek bilgi yazmayın/, en: /no real/ }[s]);
      expect(t.text.length).toBeGreaterThan(40);
      expect(t.text).not.toMatch(/IBAN/);
    }
  });
});
