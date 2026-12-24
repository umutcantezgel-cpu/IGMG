import { describe, expect, it } from 'vitest';
import { BRIEF_HOECHSTENS } from '@/lib/formulare/mitgebracht';
import { kontaktSchema } from '@/lib/validierung/formulare/kontakt';

const anfrage = (nachricht: string) => ({ name: 'Beispiel', email: 'beispiel@example.org', nachricht, einwilligung: 'ja' });

describe('Brief aus dem Koffer oder der Führung im Kontaktformular', () => {
  // Der Browser zählt im Feld einen Umbruch als ein Zeichen und sendet zwei
  const voll = 'Zeile\n'.repeat(BRIEF_HOECHSTENS).slice(0, BRIEF_HOECHSTENS - 1) + '.';

  it('nimmt einen Brief, der das Feld ganz füllt, auch mit gesendeten Umbrüchen', () => {
    expect(voll).toHaveLength(BRIEF_HOECHSTENS);
    const e = kontaktSchema.safeParse(anfrage(voll.replaceAll('\n', '\r\n')));
    expect(e.success && e.data.nachricht).toBe(voll);
  });

  it('lehnt einen längeren und einen leeren weiter ab', () => {
    const meldung = (n: string) => kontaktSchema.safeParse(anfrage(n)).error?.issues.map((i) => i.message);
    expect(meldung(`${voll}.`)).toEqual(['zuLang']);
    expect(meldung(' \r\n ')).toEqual(['pflicht']);
  });
});
