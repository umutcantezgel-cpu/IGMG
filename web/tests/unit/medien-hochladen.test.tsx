import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { HochladenFormular } from '@/components/verwaltung/medien/MedienFormulare';
import { erkenneTyp } from '@/lib/medien/typ';
import medien from '../../messages/verwaltung/medien.json';

vi.mock('@/server/actions/medien', () => ({ hochladen: vi.fn(), aendern: vi.fn() }));

const html = renderToStaticMarkup(
  <NextIntlClientProvider locale="de" timeZone="Europe/Berlin" messages={{ verwaltung: { pflichtfeld: '(Pflichtfeld)', ...medien } }}>
    <HochladenFormular grenzeBytes={4_200_000} />
  </NextIntlClientProvider>,
);

describe('Medien hochladen', () => {
  it('K-29: sagt immer, ob Personen erkennbar sind, auch ohne Haken', () => {
    expect(html).toMatch(/<input(?=[^>]*type="hidden")(?=[^>]*name="personen")(?=[^>]*value="nein")[^>]*>/);
    expect(html).toMatch(/<input(?=[^>]*type="checkbox")(?=[^>]*name="personen")(?=[^>]*value="ja")[^>]*>/);
  });

  it('bietet genau die Arten an, die der Server annimmt', () => {
    const proben: Record<string, number[]> = {
      'image/jpeg': [0xff, 0xd8, 0xff],
      'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      'image/webp': [...Buffer.from('RIFF....WEBP')],
      'image/avif': [0, 0, 0, 0, ...Buffer.from('ftypavif')],
      'application/pdf': [...Buffer.from('%PDF-1.4')],
    };
    const arten = /accept="([^"]+)"/.exec(html)?.[1].split(',') ?? [];
    expect(arten.map((a) => erkenneTyp(Buffer.concat([Buffer.from(proben[a] ?? []), Buffer.alloc(12)])))).toEqual(arten);
    expect(arten.sort()).toEqual(Object.keys(proben).sort());
  });
});
