import { NextIntlClientProvider } from 'next-intl';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useGitter } from '@/components/verwaltung/lernen/Kafes';
import { SchuelerZeile as Zeile, VERTRAULICH } from '@/components/verwaltung/lernen/SchuelerZeile';
import { sichtbareSpalten, type SchuelerZeile, type Spalte } from '@/lib/lernen/tabelle';
import schuelertabelle from '../../messages/verwaltung/schuelertabelle.json';

/**
 * „Gitter zu“ in der Schülertabelle: Gesundheit, SEPA, Notiz und Telefonnummern stehen hinter dem Gitter (`gitter-davor`,
 * Inhalt mit `visibility: hidden` in verwaltung.css) und heißen für Vorlesehilfen „verdeckt“ – auch in leeren Zellen, damit
 * niemand sieht, bei wem etwas eingetragen ist. Beispieldaten fiktiv.
 */
const kind: SchuelerZeile = {
  id: 'k',
  nr: '7',
  vorname: 'Erika',
  nachname: 'Muster',
  geburtsdatum: '2015-04-02',
  klasse: null,
  geschlecht: 'weiblich',
  eltern1: { name: 'Hatice Muster', rolle: 'mutter', telefon: '030 23125 001' },
  eltern2: null,
  formularZurueckAm: null,
  gesundheit: 'Beispielangabe',
  sepa: 'DE02 •••• 2051',
  notiz: null,
  notizen: 0,
  status: 'aktiv',
  abgemeldetAm: null,
};
const spalten = sichtbareSpalten(true);

/** Zellen der Zeile nach Spalte */
function zellen(gitter: boolean): Record<Spalte, string> {
  const rahmen: ComponentProps<typeof NextIntlClientProvider> = {
    locale: 'de',
    timeZone: 'Europe/Berlin',
    messages: { verwaltung: { schuelertabelle: schuelertabelle.schuelertabelle } },
    onError: (f) => {
      throw f;
    },
    children: createElement(
      'table',
      null,
      createElement(
        'tbody',
        null,
        createElement(Zeile, {
          zeile: kind,
          zi: 0,
          spalten,
          aktivSi: null,
          bearbeitung: null,
          laufend: '',
          gespeichert: null,
          neu: false,
          heute: '2026-12-23',
          bearbeitbar: new Set(spalten),
          gitter,
          onFertig: () => undefined,
          onAbbruch: () => undefined,
        }),
      ),
    ),
  };
  const html = renderToStaticMarkup(createElement(NextIntlClientProvider, rahmen));
  const teile = html.match(/<t[dh][^>]*data-zelle[\s\S]*?<\/t[dh]>/g) ?? [];
  return Object.fromEntries(spalten.map((s, i) => [s, teile[i]])) as Record<Spalte, string>;
}

describe('Gitter zu', () => {
  it('verdeckt genau die vertraulichen Spalten, auch wenn die Zelle leer ist', () => {
    expect([...VERTRAULICH].sort()).toEqual(['gesundheit', 'notiz', 'sepa']);
    const zu = zellen(true);
    for (const s of spalten) {
      const verdeckt = /^<t[dh][^>]*class="[^"]*gitter-davor/.test(zu[s]);
      expect(verdeckt, s).toBe(VERTRAULICH.has(s));
      if (verdeckt) expect(zu[s], s).toContain('<span class="sr-only">verdeckt</span></td>');
    }
  });

  it('bei den Eltern bleibt der Name stehen, nur die Telefonnummer steht hinter dem Gitter', () => {
    const eltern = zellen(true).eltern1;
    expect(eltern).toContain('Hatice Muster');
    expect(eltern).toMatch(/<span class="gitter-davor inline-block"><span>030 23125 001<\/span>/);
  });

  it('im Server-HTML ist alles verdeckt, Knopf und Hinweis sind aus: Beim Laden blitzt nichts auf, und nichts springt', () => {
    const Stand = () => {
      const { verdeckt, an } = useGitter();
      return `${verdeckt}/${an}`;
    };
    expect(renderToStaticMarkup(createElement(Stand))).toBe('true/false');
  });

  it('offen steht nirgends ein Gitter', () => {
    expect(Object.values(zellen(false)).join('')).not.toContain('gitter-davor');
  });
});
