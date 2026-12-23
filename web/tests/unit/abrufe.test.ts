import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Seitenwechsel erst, wenn alles geladen ist (ADR 0055 „Flüssig“ Nr. 22): Der Zähler darf nie hängen bleiben, sonst wartet nach
 * jedem Antippen die Seite bis zur Obergrenze.
 */
type Melder = (liste: { getEntries: () => { initiatorType: string; name: string }[] }) => void;
type Kopfmelder = (aenderungen: { addedNodes: EventTarget[] }[]) => void;

const HER = 'https://igmg.test';
let fertig: (adresse: string) => void;
let neuImKopf: (el: EventTarget) => void;
let antworte: { ja: () => void; nein: () => void }[];

class Skript extends EventTarget {
  src = '/_next/static/chunks/a.js';
}

async function lade() {
  const abrufe = await import('@/lib/abrufe');
  abrufe.beobachteAbrufe();
  return abrufe;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  antworte = [];
  const melder: Melder[] = [];
  const kopfmelder: Kopfmelder[] = [];
  fertig = (adresse) => melder.forEach((m) => m({ getEntries: () => [{ initiatorType: 'fetch', name: HER + adresse }] }));
  neuImKopf = (el) => kopfmelder.forEach((m) => m([{ addedNodes: [el] }]));
  vi.stubGlobal('location', { href: `${HER}/kontakt`, origin: HER });
  vi.stubGlobal('window', {
    fetch: () =>
      new Promise((ja, nein) => {
        antworte.push({ ja: () => ja(new Response('')), nein: () => nein(new Error('ohne Netz')) });
      }),
  });
  vi.stubGlobal('document', { head: {} });
  vi.stubGlobal('HTMLScriptElement', Skript);
  vi.stubGlobal('HTMLLinkElement', class {});
  vi.stubGlobal(
    'MutationObserver',
    class {
      constructor(m: Kopfmelder) {
        kopfmelder.push(m);
      }
      observe() {}
    },
  );
  vi.stubGlobal(
    'PerformanceObserver',
    class {
      static supportedEntryTypes = ['resource'];
      constructor(m: Melder) {
        melder.push(m);
      }
      observe() {}
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Warten auf die Zielseite', () => {
  it('ohne offene Abrufe geht es sofort weiter', async () => {
    const { warteAufAbrufe } = await lade();
    await expect(warteAufAbrufe('/quran', 3000)).resolves.toBe(true);
  });

  it('wartet auf Seite und Bausteine, andere Seiten zählen nicht', async () => {
    const { warteAufAbrufe } = await lade();
    void window.fetch('/quran?_rsc=1');
    void window.fetch('/spenden?_rsc=1');
    void window.fetch('/api/suche');
    let da: boolean | null = null;
    void warteAufAbrufe('/quran', 3000).then((v) => (da = v));
    await vi.advanceTimersByTimeAsync(500);
    expect(da).toBeNull();
    const skript = new Skript();
    neuImKopf(skript);
    fertig('/quran?_rsc=1');
    await vi.advanceTimersByTimeAsync(200);
    expect(da).toBeNull();
    skript.dispatchEvent(new Event('load'));
    await vi.advanceTimersByTimeAsync(100);
    expect(da).toBe(true);
  });

  it('ein Abruf ohne Netz hält niemanden auf', async () => {
    const { warteAufAbrufe } = await lade();
    window.fetch('/quran?_rsc=1').catch(() => {});
    antworte[0]?.nein();
    await vi.advanceTimersByTimeAsync(1);
    await expect(warteAufAbrufe('/quran', 3000)).resolves.toBe(true);
  });

  it('nach der Obergrenze ist Schluss', async () => {
    const { warteAufAbrufe } = await lade();
    void window.fetch('/quran?_rsc=1');
    const warten = warteAufAbrufe('/quran', 3000);
    await vi.advanceTimersByTimeAsync(3100);
    await expect(warten).resolves.toBe(false);
  });
});
