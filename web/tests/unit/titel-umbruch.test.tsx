import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { mitStrich } from '@/components/website/umbruch';

const html = (titel: string) => renderToStaticMarkup(<>{mitStrich(titel)}</>);
const text = (titel: string) => html(titel).replace(/<[^>]+>/g, '');

describe('mitStrich: gute Umbrüche in Titeln', () => {
  it('der Gedankenstrich bleibt am Wort davor', () => {
    expect(html('Frauenkreis - Islamische Erziehung')).toBe('Frauenkreis\u00a0- Islamische Erziehung');
    expect(html('Fertig – für alle')).toBe('Fertig\u00a0– für alle');
  });

  it('kurze Wörter mit Bindestrich bleiben ganz, lange dürfen trennen', () => {
    expect(html('Neue Fatih-Moschee ist eröffnet')).toBe('Neue <span class="inline-block">Fatih-Moschee</span> ist eröffnet');
    expect(html('Grundsteinlegungs-Zeremonie')).toBe('Grundsteinlegungs-Zeremonie');
  });

  it('der Wortlaut bleibt gleich', () => {
    for (const titel of [
      'Ramadan 2024: Programm und Zeiten',
      'Neue Fatih-Moschee ist eröffnet',
      '15.-22. Juli',
      'Frauenkreis - Islamische Erziehung',
    ])
      expect(text(titel).replace(/\u00a0/g, ' ')).toBe(titel);
  });
});
