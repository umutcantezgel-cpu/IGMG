import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { QuranLeser } from '@/components/website/quran/QuranLeser';
import type { LeserProps } from '@/components/website/quran/leser-typen';
import quran from '../../messages/bereiche/quran.json';

/**
 * Lesemodus im Koran-Leser: „Beide / Nur Arabisch / Nur Übersetzung“ gibt es nur mit einer sichtbaren Übersetzung. Ohne sie bliebe bei
 * „Nur Übersetzung“ eine leere Seite; der arabische Text steht dann allein da.
 */
const ausgabe = { id: 'a1', sprache: 'de', titel: '[Ausgabe]', uebersetzer: '[Übersetzer]', ausstehend: false };
const markup = (mit: boolean) =>
  renderToStaticMarkup(
    <QuranLeser
      {...({
        sprache: 'de',
        sure: 1,
        cuz: null,
        texte: quran.de.quranSeite,
        ausgaben: mit ? [ausgabe] : [],
        ausgabe: mit ? ausgabe.id : null,
        rezitationen: [],
        pfade: { woerter: '', uebersetzung: '', zeiten: '', tajwid: '/quran/tajwid' },
      } as unknown as LeserProps)}
    />,
  );
const feld = (html: string) => new RegExp(`<fieldset([^>]*)><legend[^>]*>${quran.de.quranSeite.leser.lesemodus}</legend>`).exec(html);

describe('Koran-Leser: Lesemodus', () => {
  it('mit einer Übersetzung: drei Wege zur Wahl, „Beide“ ist gewählt', () => {
    const html = markup(true);
    expect(feld(html)?.[1]).not.toContain('hidden');
    for (const name of Object.values(quran.de.quranSeite.leser.modus)) expect(html).toContain(name);
    expect(html.match(/type="radio"[^>]*checked=""/g)).toHaveLength(1);
  });

  it('ohne Übersetzung: keine Wahl', () => {
    expect(feld(markup(false))?.[1]).toContain('hidden');
  });
});
