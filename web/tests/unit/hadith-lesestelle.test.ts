import { describe, expect, it } from 'vitest';
import { leseStelle } from '@/components/website/hadith/lesestelle';

describe('Leseband der Hadith-Sammlung: gemerkte Stelle aus dem Gerät', () => {
  it('liest Buch, Teil, Nummer und Stelle im Buch', () => {
    expect(leseStelle('{"buch":8,"teil":2,"nummer":"402.2","hadith":54}')).toEqual({ buch: 8, teil: 2, nummer: '402.2', hadith: 54 });
    expect(leseStelle('{"buch":8,"teil":1,"nummer":"349"}')).toEqual({ buch: 8, teil: 1, nummer: '349', hadith: undefined });
  });

  it('Unlesbares und Fremdes zählt wie „nichts gemerkt“', () => {
    for (const roh of [
      null,
      '',
      '{',
      'null',
      '{"buch":0,"teil":1,"nummer":"1"}',
      '{"buch":1,"teil":1,"nummer":"1\\" onclick"}',
      '{"buch":"1"}',
    ])
      expect(leseStelle(roh)).toBeNull();
  });
});
