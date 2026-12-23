import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ANLAESSE, Urkundenblatt } from '@/components/website/urkunde/Urkundenblatt';

const TEXTE = { titel: 'Urkunde', glueckwunsch: 'Glückwunsch', datum: 'Datum', lehrkraft: 'Lehrkraft', marke: 'IGMG Wetzlar' };
const blatt = (name: string, anlass: (typeof ANLAESSE)[number] = 'elifbe') =>
  renderToStaticMarkup(<Urkundenblatt anlass={anlass} name={name} satz="Satz" datum="" lehrkraft="" texte={TEXTE} />);
const fliese = (html: string) => html.slice(html.indexOf('<svg'), html.indexOf('</svg>'));

describe('Urkundenblatt', () => {
  it('derselbe Name ergibt dieselbe Fliese, ein anderer Name eine andere', () => {
    expect(fliese(blatt('Beispiel A'))).toBe(fliese(blatt('Beispiel A')));
    expect(new Set(['Beispiel A', 'Beispiel B', 'Beispiel C', 'Beispiel D'].map((n) => fliese(blatt(n)))).size).toBe(4);
  });

  it('jeder Anlass hat ein Wort im Stern; lange Namen werden kleiner', () => {
    expect(new Set(ANLAESSE.map((a) => blatt('Beispiel', a).match(/lang="ar"[^>]*>([^<]+)</)?.[1])).size).toBe(ANLAESSE.length);
    const mass = (n: string) => Number(blatt(n).match(/--mass:([\d.]+)/)?.[1]);
    expect(mass('Kurz')).toBe(12);
    expect(mass('x'.repeat(40))).toBeLessThan(4);
  });
});
