import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VereinbarungFormular } from '@/components/verwaltung/rezitationen/FreigabeFormulare';
import rezitationen from '../../messages/verwaltung/rezitationen.json';

const rendere = (klappe?: string) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="de" timeZone="Europe/Berlin" messages={{ verwaltung: { ...rezitationen } }}>
      <VereinbarungFormular aktion={async () => ({})} id="testrezitation" auswahl={[]} darfHochladen klappe={klappe} />
    </NextIntlClientProvider>,
  );

describe('Vereinbarung einer Rezitation', () => {
  it('Formular und Meldung stehen mit und ohne Klappe an derselben Stelle; nur die Felder wandern hinein', () => {
    const anfang = /^<form[^>]*><input type="hidden"[^>]*name="id"[^>]*\/><div tabindex="-1"[^>]*><\/div>/;
    expect(rendere()).toMatch(anfang);
    expect(rendere()).not.toContain('<details');
    const html = rendere('Andere Vereinbarung');
    expect(html).toMatch(anfang);
    expect(html).toMatch(/<details[^>]*>.*Andere Vereinbarung.*<input[^>]*type="file".*<\/details><\/form>/);
  });
});
