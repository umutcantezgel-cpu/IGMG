import { describe, expect, it } from 'vitest';
import { ausgabeDatensatz, ausgabeSchema } from '@/lib/validierung/newsletter';

/** Newsletter-Ausgabe: Ein Text ohne ein Wort ist kein Text, sonst ginge eine leere Mail statt der deutschen Fassung hinaus. */
const doc = (...content: unknown[]) => JSON.stringify({ type: 'doc', content });
const absatz = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const LEER = {
  'leere Überschrift': doc({ type: 'heading', attrs: { level: 2 } }),
  'leere Aufzählung': doc({ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] }),
  'nur Umbrüche': doc({ type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'hardBreak' }] }] }),
};
const ausgabe = { betreffDe: 'Rundbrief', betreffTr: '', inhaltDe: doc(absatz('Guten Tag')), inhaltTr: '', inhaltEn: '' };
const fehler = (werte: object) => ausgabeSchema.safeParse(werte).error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? [];

describe('ausgabeSchema', () => {
  it.each(Object.entries(LEER))('%s: Pflichtfeld auf Deutsch und neben einem türkischen Betreff', (_name, leer) => {
    expect(fehler({ ...ausgabe, inhaltDe: leer })).toEqual(['inhaltDe: pflicht']);
    expect(fehler({ ...ausgabe, betreffTr: 'Bülten', inhaltTr: leer })).toEqual(['inhaltTr: pflicht']);
  });

  it('ohne Betreff und ohne ein Wort gibt es keine Übersetzung', () => {
    const daten = ausgabeDatensatz(ausgabeSchema.parse({ ...ausgabe, inhaltTr: LEER['leere Überschrift'] }));
    expect(Object.keys(daten.inhalt)).toEqual(['de']);
  });

  it('eine Aufzählung mit Text bleibt, wie sie ist', () => {
    const liste = doc({ type: 'bulletList', content: [{ type: 'listItem', content: [absatz('Freitag')] }] });
    expect(ausgabeSchema.parse({ ...ausgabe, inhaltDe: liste }).inhaltDe).toEqual(JSON.parse(liste));
  });
});
