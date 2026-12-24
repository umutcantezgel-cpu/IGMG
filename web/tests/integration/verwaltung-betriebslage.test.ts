import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { schema } from '@/lib/db';
import type { Rolle } from '@/lib/rechte/matrix';
import { verschluessele } from '@/lib/krypto';
import { angemeldetAls, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * „Alles im Lot“ auf der Übersicht (Welle 28): Wer Startklar nicht öffnen darf, sieht nichts; genannt wird nur, was geprüft wurde;
 * jede Klemme führt auf ihre Seite. Alle Eingänge sind Attrappen.
 */
const { client, db } = await verwaltungsUmgebung();
const { ladeBetriebslage } = await import('@/server/queries/verwaltung/betriebslage');
const { ladeAngemeldet } = await import('@/lib/rechte/pruefe');
afterAll(() => client.close());

const jetzt = new Date('2026-12-24T09:00:00Z');
const heute = '2026-12-24';
const vor = (stunden: number) => new Date(jetzt.getTime() - stunden * 3_600_000);
const ruhig = { heute, jetzt, zeitenHeute: true, termine: 3 };
const ZEITEN = { imsak: '06:24', gunes: '08:18', ogle: '12:31', ikindi: '14:15', aksam: '16:34', yatsi: '18:15' };

async function lageVon(rolle: Rolle, angaben: Parameters<typeof ladeBetriebslage>[1] = ruhig) {
  await angemeldetAls([{ rolle, organisation: null }]);
  return ladeBetriebslage((await ladeAngemeldet())!, angaben);
}
const arten = async (angaben?: Parameters<typeof ladeBetriebslage>[1]) =>
  (await lageVon('administration', angaben))!.klemmt.map((k) => k.art);

beforeEach(async () => {
  vi.unstubAllEnvs();
  await db.delete(schema.mailAusgang);
  await db.delete(schema.eingang);
  await db.delete(schema.gebetszeitTag);
  await db.delete(schema.einstellung);
});

describe('Betriebslage', () => {
  it('ohne Recht auf die Einstellungen: nichts', async () => {
    expect(await lageVon('redaktion')).toBeNull();
  });

  it('ruhiger Betrieb: nichts klemmt, die Sicherung zählt erst, wenn sie sich je gemeldet hat', async () => {
    expect(await lageVon('administration')).toEqual({ geprueft: ['gebetszeiten', 'termine', 'post', 'eingaenge'], klemmt: [] });
  });

  it('Gebetszeiten: Ende der Tabelle meldet sich zwei Wochen vorher, danach heißt es „vorbei“', async () => {
    await db.insert(schema.gebetszeitTag).values({ datum: '2027-01-20', quelle: 'import', ...ZEITEN });
    expect(await arten()).toEqual([]);
    expect(await arten({ ...ruhig, heute: '2027-01-10' })).toEqual(['gebetszeitenEnde']);
    expect(await arten({ ...ruhig, heute: '2027-01-21' })).toEqual(['gebetszeitenVorbei']);
    expect(await arten({ ...ruhig, zeitenHeute: false })).toEqual(['gebetszeitenFehlen']);
    // Rechnet die Gemeinde bewusst, ist das Ende der Tabelle kein Mangel
    await db.insert(schema.einstellung).values({ schluessel: 'gebetszeiten', wert: { aktiveQuelle: 'berechnung' } });
    expect(await arten({ ...ruhig, heute: '2027-01-21' })).toEqual([]);
  });

  it('Post, Eingänge, Termine und Sicherung, jede mit ihrem Weg', async () => {
    const v = verschluessele('{}');
    const mail = { vorlage: 'test', datenVerschluesselt: v.daten, schluesselId: v.schluesselId };
    await db.insert(schema.mailAusgang).values([
      { ...mail, erstelltAm: vor(2) },
      { ...mail, erstelltAm: vor(30) },
      { ...mail, erstelltAm: vor(3), versuche: 6 },
      { ...mail, erstelltAm: vor(40), gesendetAm: vor(39) },
    ]);
    const eingang = { art: 'kontakt' as const, datenVerschluesselt: v.daten, schluesselId: v.schluesselId };
    await db.insert(schema.eingang).values([
      { ...eingang, erstelltAm: vor(10) },
      { ...eingang, erstelltAm: vor(100) },
      { ...eingang, erstelltAm: vor(100), status: 'erledigt' },
    ]);
    await db.insert(schema.einstellung).values({
      schluessel: 'lokaler_server',
      wert: { sicherung: { ok: true, bytes: 1, zeit: vor(100).toISOString() } },
    });
    expect((await lageVon('administration', { ...ruhig, termine: 0 }))!.klemmt).toEqual([
      { art: 'termine', pfad: '/verwaltung/veranstaltungen/neu' },
      { art: 'post', pfad: '/verwaltung/startklar', anzahl: 2 },
      { art: 'eingaenge', pfad: '/verwaltung/eingaenge', anzahl: 1 },
      { art: 'sicherung', pfad: '/verwaltung/startklar', am: vor(100) },
    ]);
    // Vorführung: kein Versand, niemand bearbeitet Eingänge
    const a = (await ladeAngemeldet())!;
    vi.stubEnv('VORFUEHRUNG', '1');
    vi.stubEnv('DATABASE_URL', '');
    expect(await ladeBetriebslage(a, ruhig)).toEqual({ geprueft: ['gebetszeiten', 'termine'], klemmt: [] });
  });
});
