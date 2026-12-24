import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GebetszeitTag } from '@/lib/gebetszeiten/typen';

/**
 * Eine Seite, die älter ist als ihr Fenster (gestern bis in 45 Tagen), holt die Tage aus der eigenen Lese-API nach und zeigt bis
 * dahin – und ohne Netz – keine Zeit statt einer falschen. Im Alltag geht keine Anfrage hinaus.
 */
const zeiten = { imsak: '06:24', gunes: '08:18', ogle: '12:30', ikindi: '14:14', aksam: '16:33', yatsi: '18:15' };
const tag = (datum: string, aksam = '16:33'): GebetszeitTag => ({ datum, quelle: 'berechnet', ...zeiten, aksam });
const mitgebracht = [tag('2026-12-23'), tag('2026-12-24'), tag('2026-12-25')];
const abruf = vi.fn<(adresse: string) => Promise<Response>>();
// Der Nachschub liegt im Modul: Jeder Fall beginnt mit einem frischen
const lade = () => import('@/lib/gebetszeiten/useGebetstage');

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('fetch', abruf.mockReset());
});
afterEach(() => vi.unstubAllGlobals());

describe('Nachschub der Gebetstage', () => {
  it('vor der Uhr und im Fenster gelten die mitgebrachten Tage, ohne Anfrage', async () => {
    const { geltendeTage } = await lade();
    expect(geltendeTage(mitgebracht, [], null)).toEqual({ knapp: false, tage: mitgebracht, bekannt: true });
    expect(geltendeTage(mitgebracht, [], '2026-12-24')).toEqual({ knapp: false, tage: mitgebracht, bekannt: true });
  });

  it('am letzten Tag wird schon nachgeholt, bis dahin gelten die mitgebrachten', async () => {
    const { geltendeTage } = await lade();
    expect(geltendeTage(mitgebracht, [], '2026-12-25')).toEqual({ knapp: true, tage: mitgebracht, bekannt: true });
  });

  it('nach dem Fenster gilt der Nachschub; ohne ihn ist heute unbekannt', async () => {
    const { geltendeTage } = await lade();
    expect(geltendeTage(mitgebracht, [], '2027-02-08').bekannt).toBe(false);
    const mehr = [tag('2027-02-08', '17:38'), tag('2027-02-09', '17:40')];
    expect(geltendeTage(mitgebracht, mehr, '2027-02-08')).toEqual({ knapp: true, tage: mehr, bekannt: true });
  });

  it('holt laufenden und nächsten Monat, auch über den Jahreswechsel, jeden nur einmal', async () => {
    const { holeMonat, monateAb, nachgeholt } = await lade();
    expect(monateAb('2026-12-25')).toEqual(['2026-12', '2027-01']);
    expect(monateAb('2027-02-08')).toEqual(['2027-02', '2027-03']);
    abruf.mockImplementation((a) => Promise.resolve(Response.json({ tage: [tag(`${a.slice(-7)}-01`)] })));
    await Promise.all(['2027-01', '2026-12', '2026-12'].map(holeMonat));
    expect(abruf.mock.calls.map(([a]) => a)).toEqual(['/api/gebetszeiten/2027-01', '/api/gebetszeiten/2026-12']);
    expect(nachgeholt().map((t) => t.datum)).toEqual(['2026-12-01', '2027-01-01']);
  });

  it('ohne Netz bleibt nichts hängen: Der nächste Versuch fragt noch einmal', async () => {
    const { holeMonat, nachgeholt } = await lade();
    abruf.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(new Response(null, { status: 404 }));
    await holeMonat('2027-02');
    await holeMonat('2027-02');
    expect(nachgeholt()).toEqual([]);
    abruf.mockResolvedValueOnce(Response.json({ tage: [tag('2027-02-08')] }));
    await holeMonat('2027-02');
    expect(nachgeholt()).toHaveLength(1);
  });
});
