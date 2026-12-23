import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Root-Service-Worker der Website und Lern-App (ADR 0037 Nr. 8, Fortschreibung S1 Nr. 6; PLAN Befund 4): Beim Aktivieren
 * bleiben alle Vorräte `igmg-lernapp-*` erhalten, und Anfragen unter `/lern-app` beantwortet er nie (keine Offline-Seite
 * der Website im Bereich der Lern-App). Der Worker läuft hier in einer kleinen Nachbildung der Worker-Umgebung.
 */
const QUELLE = readFileSync(join(import.meta.dirname, '../../../public/sw.js'), 'utf8');

type Hoerer = (e: Record<string, unknown>) => void;

function ladeWorker(vorraete: string[]) {
  const hoerer = new Map<string, Hoerer>();
  const geloescht: string[] = [];
  const gelegt: string[] = [];
  const self = {
    location: { origin: 'https://igmg.test' },
    navigator: {},
    addEventListener: (art: string, f: Hoerer) => hoerer.set(art, f),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve(), matchAll: () => Promise.resolve([]) },
    registration: { showNotification: () => Promise.resolve() },
  };
  const caches = {
    keys: () => Promise.resolve([...vorraete]),
    delete: (name: string) => {
      geloescht.push(name);
      return Promise.resolve(true);
    },
    open: () =>
      Promise.resolve({
        addAll: () => Promise.resolve(),
        put: (was: string | { url: string }) => Promise.resolve(void gelegt.push(typeof was === 'string' ? was : was.url)),
        match: () => Promise.resolve(undefined),
      }),
    match: () => Promise.resolve(undefined),
  };
  const holen = () => Promise.resolve(new Response('netz'));
  new Function('self', 'caches', 'fetch', 'URL', 'Response', QUELLE)(self, caches, holen, URL, Response);
  return { hoerer, geloescht, gelegt };
}

describe('Root-Service-Worker neben der Lern-App', () => {
  it('Aktivieren behält igmg-lernapp-*, den Koran-Vorrat und die eigene Version; Fremdes wird gelöscht', async () => {
    const { hoerer, geloescht } = ladeWorker([
      'igmg-v1-seiten',
      'igmg-v1-dateien',
      'igmg-koran-v1',
      'igmg-lernapp-schale-v1',
      'igmg-lernapp-pakete',
      'igmg-lernapp-audio',
      'igmg-lernapp-modelle',
      'igmg-v0-seiten',
      'fremd',
    ]);
    let warten: Promise<unknown> = Promise.resolve();
    hoerer.get('activate')!({ waitUntil: (p: Promise<unknown>) => (warten = p) });
    await warten;
    expect(geloescht.sort()).toEqual(['fremd', 'igmg-v0-seiten']);
  });

  it('Anfragen unter /lern-app beantwortet er nie, auch nicht die Navigation; die Website schon', () => {
    const { hoerer } = ladeWorker([]);
    const fetchen = hoerer.get('fetch')!;
    const ereignis = (pfad: string, mode = 'navigate') => {
      let beantwortet = false;
      fetchen({
        request: { method: 'GET', url: `https://igmg.test${pfad}`, mode, headers: new Headers() },
        respondWith: () => {
          beantwortet = true;
        },
        waitUntil: () => undefined,
      });
      return beantwortet;
    };
    for (const pfad of ['/lern-app', '/lern-app/de', '/lern-app/ar/tr-aus-ar/ueben', '/lern-app/sw.js', '/lern-app/audio/tr/x.lpa'])
      expect(ereignis(pfad), pfad).toBe(false);
    expect(ereignis('/')).toBe(true);
    expect(ereignis('/gebetszeiten')).toBe(true);
    expect(ereignis('/lern-appx')).toBe(true);
  });

  it('Vorrat: die drei Seiten der Tasche in der Sprache des Besuchs, nie Verwaltung, Mein Bereich, Konto oder Formulare', async () => {
    for (const [pfad, tasche] of [
      ['/verwaltung', []],
      ['/mein-bereich', ['/offline', '/gebetszeiten', '/tesbih', '/kalender']],
      ['/anmelden', ['/offline', '/gebetszeiten', '/tesbih', '/kalender']],
      ['/kontakt', ['/offline', '/gebetszeiten', '/tesbih', '/kalender']],
      ['/tr/iletisim', ['/tr/offline', '/tr/namaz-vakitleri', '/tr/tesbih', '/tr/takvim']],
      ['/en/contact', ['/en/offline', '/en/prayer-times', '/en/tesbih', '/en/calendar']],
    ] as const) {
      const { hoerer, gelegt } = ladeWorker([]);
      let warten: Promise<unknown> = Promise.resolve();
      hoerer.get('fetch')!({
        request: { method: 'GET', url: `https://igmg.test${pfad}`, mode: 'navigate', headers: new Headers() },
        respondWith: () => undefined,
        waitUntil: (p: Promise<unknown>) => (warten = p),
      });
      await warten;
      expect(gelegt.sort(), pfad).toEqual([...tasche].sort());
    }
  });

  it('nach dem Einrichten liegt jede vorgehaltene Seite samt ihren Programmteilen da, auch die Gebetszeiten auf Deutsch', async () => {
    const kiste = new Map<string, Map<string, Response>>();
    const antwort = (pfad: string) =>
      new Response(pfad.startsWith('/_next/') ? '' : `<script src="/_next/static/chunks/seite${pfad.replaceAll('/', '_')}.js"></script>`);
    const vorrat = (name: string) => {
      const m = kiste.get(name) ?? kiste.set(name, new Map()).get(name)!;
      return {
        addAll: (pfade: string[]) => Promise.resolve(pfade.forEach((p) => m.set(p, antwort(p)))),
        put: (was: string, r: Response) => Promise.resolve(void m.set(was, r)),
        match: (was: string) => Promise.resolve(m.get(was)?.clone()),
      };
    };
    const hoerer = new Map<string, Hoerer>();
    const self = {
      location: { origin: 'https://igmg.test' },
      navigator: {},
      addEventListener: (art: string, f: Hoerer) => hoerer.set(art, f),
      skipWaiting: () => Promise.resolve(),
      clients: { matchAll: () => Promise.resolve([{ url: 'https://igmg.test/' }]) },
    };
    const caches = { open: (name: string) => Promise.resolve(vorrat(name)) };
    new Function('self', 'caches', 'fetch', 'URL', 'Response', QUELLE)(
      self,
      caches,
      (p: string) => Promise.resolve(antwort(p)),
      URL,
      Response,
    );
    let warten: Promise<unknown> = Promise.resolve();
    hoerer.get('install')!({ waitUntil: (p: Promise<unknown>) => (warten = p) });
    await warten;
    const seiten = [...kiste.get('igmg-v1-seiten')!.keys()];
    expect(seiten).toEqual(expect.arrayContaining(['/offline', '/tr/offline', '/en/offline', '/gebetszeiten', '/tesbih', '/kalender']));
    const teile = [...kiste.get('igmg-v1-dateien')!.keys()];
    expect(teile.sort()).toEqual(seiten.map((p) => `/_next/static/chunks/seite${p.replaceAll('/', '_')}.js`).sort());
  });
});
