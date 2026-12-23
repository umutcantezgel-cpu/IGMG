import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KONZEPTHINWEIS_GESEHEN } from '@/components/website/konzepthinweis-merker';
import { TOR_ERWACHT, TOR_SKRIPT } from '@/components/website/start/tor-merker';

/** Auftritt des Tors (Welle 20): wann das Inline-Skript `data-torwacht` setzt und wieder nimmt. Nachgebaute DOM-Teile, ohne Browser. */
function lauf({ schonErwacht = false, imRahmen = false, anker = '', gerollt = 0, ruhig = false, hinweis = false } = {}) {
  const daten: Record<string, string> = {};
  const speicher = new Map<string, string>(schonErwacht ? [[TOR_ERWACHT, '1']] : []);
  const hoerer: Record<string, (e: unknown) => void> = {};
  const beobachter: { rueckruf: () => void; disconnect: ReturnType<typeof vi.fn> }[] = [];
  class Beobachter {
    observe = vi.fn();
    disconnect = vi.fn();
    constructor(public rueckruf: () => void) {
      beobachter.push(this);
    }
  }
  const dialog = { showModal: vi.fn(), addEventListener: (art: string, f: (e: unknown) => void) => (hoerer[art] = f) };
  const dokument = {
    documentElement: { dataset: daten },
    getElementById: () => dialog,
  };
  const selbst = {};
  new Function(
    ...['document', 'localStorage', 'sessionStorage', 'MutationObserver', 'matchMedia', 'self', 'top', 'location', 'scrollY'],
    TOR_SKRIPT,
  )(
    dokument,
    { getItem: (k: string) => (k === KONZEPTHINWEIS_GESEHEN && !hinweis ? '1' : null) },
    { getItem: (k: string) => speicher.get(k) ?? null, setItem: (k: string, w: string) => speicher.set(k, w) },
    Beobachter,
    () => ({ matches: ruhig }),
    selbst,
    imRahmen ? {} : selbst,
    { hash: anker },
    gerollt,
  );
  return {
    daten,
    gemerkt: () => speicher.get(TOR_ERWACHT) ?? null,
    schliesse: (ueberVerweis = false) => {
      hoerer.click({ target: { closest: () => (ueberVerweis ? {} : null) } });
      hoerer.close({});
    },
    /** Wie React beim Sprachwechsel: Alle Merkmale am <html> sind weg */
    neueSeite: () => {
      delete daten.torwacht;
      delete daten.uebergang;
      beobachter[0].rueckruf();
    },
    aendere: (uebergang: string | null) => {
      if (uebergang) daten.uebergang = uebergang;
      else delete daten.uebergang;
      beobachter[0]?.rueckruf();
    },
  };
}

describe('Das Tor erwacht: Inline-Skript', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('erster Aufruf: läuft sofort, danach ist das Merkmal weg und der Besuch gemerkt', () => {
    const tor = lauf();
    expect(tor.daten.torwacht).toBe('los');
    expect(tor.gemerkt()).toBeNull();
    vi.advanceTimersByTime(1700);
    expect(tor.daten).not.toHaveProperty('torwacht');
    expect(tor.gemerkt()).toBe('1');
  });

  it.each([
    ['zweiter Aufruf', { schonErwacht: true }],
    ['im Rahmen der Selbstpräsentation', { imRahmen: true }],
    ['an einer Sprungmarke', { anker: '#ueberblick-titel' }],
    ['nach dem Zurückkommen an eine Rollstelle', { gerollt: 400 }],
    ['reduzierte Bewegung', { ruhig: true }],
  ])('kein Auftritt: %s', (_, lage) => {
    expect(lauf(lage).daten).not.toHaveProperty('torwacht');
  });

  it('hinter dem Hinweisfenster wartet es, bis das Fenster zu und ausgeblendet ist', () => {
    const tor = lauf({ hinweis: true });
    expect(tor.daten.torwacht).toBe('wartet');
    tor.schliesse();
    expect(tor.daten.torwacht).toBe('wartet');
    vi.advanceTimersByTime(200);
    expect(tor.daten.torwacht).toBe('los');
  });

  it('andere Sprache im Hinweisfenster: Es erwacht auf der neuen Seite, erst nach dem Übergang', () => {
    const tor = lauf({ hinweis: true });
    tor.schliesse(true);
    tor.aendere('sprache');
    vi.advanceTimersByTime(3000);
    expect(tor.daten.torwacht).toBe('wartet');
    tor.neueSeite();
    expect(tor.daten.torwacht).toBe('wartet');
    vi.advanceTimersByTime(500);
    expect(tor.daten.torwacht).toBe('wartet');
    tor.aendere('sprache');
    vi.advanceTimersByTime(700);
    expect(tor.daten.torwacht).toBe('wartet');
    tor.aendere(null);
    vi.advanceTimersByTime(100);
    expect(tor.daten.torwacht).toBe('los');
  });

  it('Sprachwechsel ohne Übergang: Es erwacht kurz nach der neuen Seite', () => {
    const tor = lauf({ hinweis: true });
    tor.schliesse(true);
    tor.neueSeite();
    vi.advanceTimersByTime(300);
    expect(tor.daten.torwacht).toBe('los');
  });
});
