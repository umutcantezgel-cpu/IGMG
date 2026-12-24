import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Merkzettel des Stundenabschlusses: Antworten bleiben auf dem Gerät, räumen sich auf und stören ohne Speicherzugriff nie. */
const TAG = 86_400_000;
const laden = async () => {
  vi.resetModules();
  return import('@/lib/lernen/stundenschluss');
};

describe('Merkzettel einer Stunde', () => {
  let speicher: Map<string, string>;
  beforeEach(() => {
    speicher = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => speicher.get(k) ?? null,
      setItem: (k: string, w: string) => void speicher.set(k, w),
    });
    vi.stubGlobal('addEventListener', vi.fn());
    vi.stubGlobal('removeEventListener', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('hält Antworten je Termin und sagt Bescheid', async () => {
    const m = await laden();
    const melde = vi.fn();
    const ab = m.abonniereMerkzettel(melde);
    m.schreibeMerkzettel('t1', { ohne: ['aufgabe'] });
    m.schreibeMerkzettel('t1', { gesehen: ['aufgabe'] });
    expect(melde).toHaveBeenCalledTimes(2);
    ab();
    expect(m.entfalte(m.liesMerkzettel('t1'))).toEqual({ ohne: ['aufgabe'], gesehen: ['aufgabe'] });
    expect(m.liesMerkzettel('t2')).toBe('');
    expect(m.entfalte('')).toEqual({ ohne: [], gesehen: [] });
  });

  it('räumt nach zwei Wochen auf', async () => {
    vi.useFakeTimers({ now: 0 });
    const m = await laden();
    m.schreibeMerkzettel('alt', { ohne: ['fortschritt'] });
    vi.setSystemTime(m.SCHLUSS_TAGE * TAG + 1);
    expect(m.liesMerkzettel('alt')).toBe('');
    m.schreibeMerkzettel('neu', { ohne: ['aufgabe'] });
    expect(Object.keys(JSON.parse(speicher.get('igmg-stundenschluss')!) as object)).toEqual(['neu']);
  });

  it('nimmt Unlesbares und Fremdes nicht ernst', async () => {
    const { leseAlle } = await laden();
    for (const roh of [null, '{', '7', 'null', '{"t":null}', '{"t":{"ohne":["aufgabe"]}}']) expect(leseAlle(roh, 0)).toEqual({});
    expect(leseAlle('{"t":{"am":0,"ohne":["aufgabe","x"],"gesehen":3}}', 1)).toEqual({ t: { am: 0, ohne: ['aufgabe'], gesehen: [] } });
  });

  it('ohne Speicherzugriff gilt die Antwort, solange die Seite offen ist', async () => {
    const m = await laden();
    const zu = () => {
      throw new DOMException('zu', 'SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: zu, setItem: zu });
    m.schreibeMerkzettel('t1', { ohne: ['aufgabe'] });
    expect(m.entfalte(m.liesMerkzettel('t1')).ohne).toEqual(['aufgabe']);
  });

  it('blendet eine erledigte Stunde schon vor React aus, eine offene nicht', async () => {
    const m = await laden();
    const weg = (termin: string) => {
      const dataset: Record<string, string> = { termin };
      const zeilen = [{ dataset: { punkt: 'anwesenheit', da: '' } }, { dataset: { punkt: 'aufgabe' } }];
      vi.stubGlobal('document', { currentScript: { previousElementSibling: { dataset, querySelectorAll: () => zeilen } } });
      new Function(m.SCHON_ERLEDIGT)();
      return dataset.weg === '';
    };
    expect(weg('t1')).toBe(false);
    m.schreibeMerkzettel('t1', { ohne: ['aufgabe'], gesehen: ['anwesenheit'] });
    expect(weg('t1')).toBe(false);
    m.schreibeMerkzettel('t1', { gesehen: ['anwesenheit', 'aufgabe'] });
    expect(weg('t1')).toBe(true);
    m.schreibeMerkzettel('t1', { ohne: [] });
    expect(weg('t1')).toBe(false);
    expect(weg('t2')).toBe(false);
  });
});
