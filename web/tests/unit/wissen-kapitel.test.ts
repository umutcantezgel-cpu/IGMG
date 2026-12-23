import { describe, expect, it } from 'vitest';
import { kapitelAus } from '@/components/website/wissen/kapitel';

/**
 * Kapitel der Themenseite (ADR 0055): Der gepflegte Text wird nur an seinen Überschriften geteilt – kein Knoten geht verloren,
 * die Reihenfolge bleibt, der Vorspann vor der ersten Überschrift hat keinen Titel.
 */
const absatz = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const titel = (...teile: string[]) => ({ type: 'heading', attrs: { level: 3 }, content: teile.map((text) => ({ type: 'text', text })) });

describe('kapitelAus', () => {
  it('Vorspann ohne Titel, danach je Überschrift ein Kapitel mit eindeutiger Kennung', () => {
    const doc = {
      type: 'doc',
      content: [absatz('Kurz gesagt.'), titel('Erste ', 'Frage'), absatz('a'), absatz('b'), titel('Zweite Frage')],
    };
    const k = kapitelAus(doc);
    expect(k.map((x) => x.titel)).toEqual([null, 'Erste Frage', 'Zweite Frage']);
    expect(new Set(k.map((x) => x.id)).size).toBe(3);
    // Zusammengesetzt ergibt sich wieder genau der Text
    expect(k.flatMap((x) => x.doc.content)).toEqual(doc.content);
  });

  it('Text ohne Überschrift ist ein Kapitel, ein leerer Text keines', () => {
    expect(kapitelAus({ type: 'doc', content: [absatz('a'), absatz('b')] })).toHaveLength(1);
    expect(kapitelAus({ type: 'doc', content: [] })).toEqual([]);
    expect(kapitelAus(null)).toEqual([]);
  });
});
