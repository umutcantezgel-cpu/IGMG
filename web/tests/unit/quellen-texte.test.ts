import { describe, expect, it } from 'vitest';
import { ABSCHNITTE, BIBLIOTHEKEN } from '@/app/[locale]/(website)/quellen/verzeichnis';
import texte from '../../messages/bereiche/quellen.json';

/**
 * Quellen-Seite (/quellen): Jeder Abschnitt und jeder Eintrag des Verzeichnisses hat seine Texte in de, tr und en. Ein
 * fehlender Schlüssel fiele sonst erst beim Bau auf (MISSING_MESSAGE beim Vorrendern).
 */

type Baum = { [schluessel: string]: string | Baum };

function wert(baum: Baum, pfad: string): string | undefined {
  let knoten: string | Baum | undefined = baum;
  for (const teil of pfad.split('.')) {
    if (typeof knoten !== 'object' || knoten === null) return undefined;
    knoten = knoten[teil];
  }
  return typeof knoten === 'string' ? knoten : undefined;
}

const SPRACHEN = ['de', 'tr', 'en'] as const;

function benoetigt(): string[] {
  const schluessel = ['abschnitte.bibliotheken', 'einleitung.bibliotheken'];
  for (const a of ABSCHNITTE) {
    schluessel.push(`abschnitte.${a.id}`, `einleitung.${a.id}`);
    for (const e of a.eintraege) {
      schluessel.push(`eintraege.${e.id}.fassung`, `eintraege.${e.id}.verwendung`);
      if (!e.lizenz && !e.zustimmung) schluessel.push(`eintraege.${e.id}.lizenz`);
      if (e.aenderungen) schluessel.push(`eintraege.${e.id}.aenderungen`);
      if (e.hinweis) schluessel.push(`eintraege.${e.id}.hinweis`);
    }
  }
  return schluessel;
}

describe('Texte der Quellen-Seite', () => {
  it.each(SPRACHEN)('%s: jeder Abschnitt und jeder Eintrag hat seine Texte', (sprache) => {
    const baum = (texte as Record<string, { quellen: Baum }>)[sprache]!.quellen;
    const fehlend = benoetigt().filter((s) => !wert(baum, s)?.trim());
    expect(fehlend).toEqual([]);
  });

  it('das Verzeichnis ist nicht leer', () => {
    expect(ABSCHNITTE.length).toBeGreaterThan(0);
    expect(BIBLIOTHEKEN.length).toBeGreaterThan(0);
  });
});
