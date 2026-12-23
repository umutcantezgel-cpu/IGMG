import { describe, expect, it } from 'vitest';
import { mitPausen } from '@/components/website/quran/pausen';

const ohneMarken = (html: string) => html.replace(/<[^>]+>/g, '');
/** U+06DA, eines der Pausenzeichen */
const PAUSE = String.fromCodePoint(0x06da);

/** Der Korantext bleibt Zeichen für Zeichen gleich; nur Pausenzeichen und ihr Leerzeichen bekommen eine Hülle. */
describe('Pausenzeichen im fortlaufenden Satz', () => {
  it('fasst Leerzeichen und Zeichen hinter einem Wort zusammen', () => {
    const html = `<p><span class="wort">w1</span> ${PAUSE} <span class="wort">w2</span></p>`;
    const neu = mitPausen(html);
    expect(neu).toBe(`<p><span class="wort">w1</span><i> ${PAUSE}</i> <span class="wort">w2</span></p>`);
    expect(ohneMarken(neu)).toBe(ohneMarken(html));
  });

  it('auch am Ende des Verses; Text ohne Pausenzeichen bleibt, wie er ist', () => {
    const ende = `<span>w1</span> ${PAUSE}`;
    expect(mitPausen(ende)).toBe(`<span>w1</span><i> ${PAUSE}</i>`);
    const ohne = '<span>w1</span> <span>w2</span>';
    expect(mitPausen(ohne)).toBe(ohne);
  });
});
