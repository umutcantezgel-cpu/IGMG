import { mkdtempSync, readFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { schema } from '@/lib/db';
import type { RollenZuweisung } from '@/lib/rechte/matrix';
import { angemeldetAls, formular, verwaltungsUmgebung } from './hilfen/verwaltung';

/**
 * Unterschriebene Vereinbarungen (Rezitation, Lern-App) sind vertraulich (ADR 0007, Nachtrag 24.12.2026): Auslieferung nur mit
 * Sitzung, zweitem Faktor und passendem Recht, nie aus einem Zwischenspeicher; in keiner Liste der Mediathek und auf keiner Seite;
 * das Merkmal übersteht das Lösen der Verknüpfung; der Löschlauf kommt an einer verknüpften Datei vorbei. Nur synthetische PDF.
 */
const verzeichnis = mkdtempSync(join(tmpdir(), 'igmg-vertraulich-'));
process.env.MEDIEN_VERZEICHNIS = verzeichnis;
delete process.env.SPEICHER;
const { client, db } = await verwaltungsUmgebung();
const medien = await import('@/server/actions/medien');
const rezitationen = await import('@/server/actions/rezitationen');
const audio = await import('@/server/actions/lernapp-audio');
const mediathek = await import('@/server/queries/verwaltung/medien');
const { ladeVereinbarungsAuswahl } = await import('@/server/queries/verwaltung/rezitationen');
const { ladeDateiAuswahl } = await import('@/server/queries/verwaltung/seiten');
const { ladeDateien } = await import('@/server/queries/seiten');
const { loescheAbgelaufene } = await import('@/lib/eingaenge/loeschlauf');
const { GET } = await import('@/app/medien/[...schluessel]/route');
afterAll(async () => {
  await client.close();
  await rm(verzeichnis, { recursive: true, force: true });
});

const m = schema.medium;
const IMAM: RollenZuweisung[] = [{ rolle: 'religioese_pruefung' }];
const BILDUNG: RollenZuweisung[] = [{ rolle: 'bildung' }];
const REDAKTION: RollenZuweisung[] = [{ rolle: 'redaktion' }];
const pdf = (text: string) => new File([new Uint8Array(Buffer.from(`%PDF-1.4\n% ${text} (synthetisch)\n`))], `${text}.pdf`);
const mitDatei = (felder: Record<string, string>, datei: File) => {
  const fd = formular(felder);
  fd.append('datei', datei);
  return fd;
};
const holen = (schluessel: string, init?: RequestInit) =>
  GET(new Request(`http://localhost/medien/${schluessel}`, init), { params: Promise.resolve({ schluessel: schluessel.split('/') }) });
const zeile = async (id: string) => (await db.select().from(m).where(eq(m.id, id)))[0]!;
const mediumId = async (rezitation: string) =>
  (await db.select().from(schema.quranRezitation).where(eq(schema.quranRezitation.id, rezitation)))[0]!.vereinbarungMediumId!;
/** PDF über die Mediathek hochladen (Redaktion) → Kennung aus der Weiterleitung */
async function inMediathek(datei: File): Promise<string> {
  const e = await medien.hochladen({}, mitDatei({ altDe: 'Aushang zum Test', personen: 'nein' }, datei)).then(
    () => null,
    (f: { ziel?: string }) => f,
  );
  return e!.ziel!.match(/\/verwaltung\/medien\/([0-9a-f-]{36})/)![1]!;
}

beforeAll(async () => {
  const basis = { name: { de: 'Testrezitation' }, rezitator: '[Rezitator]', art: 'eigen' as const, lizenz: '[Lizenz]' };
  await db.insert(schema.quranRezitation).values(['eins', 'zwei', 'drei'].map((id) => ({ id: `rez-${id}`, ...basis })));
});

describe('Vertrauliche Vereinbarungen', () => {
  let id = '';
  let schluessel = '';

  it('hochgeladen: nur mit Sitzung, zweitem Faktor und passendem Recht abrufbar, nie zwischengespeichert', async () => {
    await angemeldetAls(IMAM);
    expect(await rezitationen.vereinbarungSetzen({}, mitDatei({ id: 'rez-eins' }, pdf('vereinbarung-eins')))).toMatchObject({
      gespeichert: expect.any(Number),
    });
    id = await mediumId('rez-eins');
    schluessel = (await zeile(id)).schluessel;
    expect((await zeile(id)).vertraulich).toBe(true);
    for (const [rollen, zweiFaktor] of [
      [null, true],
      [REDAKTION, true],
      [[{ rolle: 'mitgliederverwaltung' }], true],
      [[{ rolle: 'organisationsredaktion', organisation: 'kt' }], true],
      [IMAM, false],
    ] as [RollenZuweisung[] | null, boolean][]) {
      await angemeldetAls(rollen, zweiFaktor);
      for (const [pfad, init] of [
        [schluessel, {}],
        [schluessel, { method: 'HEAD' }],
        [schluessel, { headers: { range: 'bytes=0-3' } }],
        [`${schluessel}.w480.webp`, {}],
      ] as [string, RequestInit][]) {
        const r = await holen(pfad, init);
        expect([r.status, r.headers.get('content-length'), await r.text()]).toEqual([404, null, '']);
      }
    }
    for (const rollen of [IMAM, BILDUNG]) {
      await angemeldetAls(rollen);
      const r = await holen(schluessel);
      expect(r.status).toBe(200);
      expect(r.headers.get('cache-control')).toBe('private, no-store');
      expect(await r.text()).toContain('vereinbarung-eins');
    }
  });

  it('Mediathek, Dateiauswahl und Seiten kennen sie nicht; nur die Auswahl der Vereinbarungen zeigt sie', async () => {
    await angemeldetAls([{ rolle: 'administration' }]);
    for (const filter of [{ ansicht: 'aktiv' }, { ansicht: 'aktiv', art: 'pdf' }, { ansicht: 'papierkorb' }] as const)
      expect((await mediathek.ladeMedien(filter)).map((z) => z.id)).not.toContain(id);
    expect(await mediathek.ladeMedium(id)).toBeNull();
    expect((await ladeDateiAuswahl()).map((z) => z.id)).not.toContain(id);
    expect(await ladeDateien([id])).toEqual({});
    expect((await ladeVereinbarungsAuswahl()).map((z) => z.id)).toContain(id);
    await expect(medien.aendern({}, formular({ id, altDe: 'Anderer Text' }))).rejects.toThrow('KEIN_RECHT');
    await expect(medien.inPapierkorb(formular({ id }))).rejects.toThrow('KEIN_RECHT');
    // Dieselbe Datei in der Mediathek hochladen: klare Meldung statt einer Weiterleitung ins Leere
    expect(
      (await medien.hochladen({}, mitDatei({ altDe: 'Aushang zum Test', personen: 'nein' }, pdf('vereinbarung-eins')))).feldFehler,
    ).toEqual({
      datei: 'datei_vertraulich',
    });
  });

  it('gewählt oder am Inhalt wiedergefunden: wird vertraulich und bleibt es nach dem Lösen', async () => {
    await angemeldetAls(REDAKTION);
    const gewaehlt = await inMediathek(pdf('vereinbarung-gewaehlt'));
    const gefunden = await inMediathek(pdf('vereinbarung-gefunden'));
    await angemeldetAls(null);
    const oeffentlich = await holen((await zeile(gewaehlt)).schluessel);
    expect([oeffentlich.status, oeffentlich.headers.get('cache-control')]).toEqual([200, 'public, max-age=86400']);

    await angemeldetAls(IMAM);
    expect(await rezitationen.vereinbarungSetzen({}, formular({ id: 'rez-zwei', mediumId: gewaehlt }))).toMatchObject({
      gespeichert: expect.any(Number),
    });
    expect(await rezitationen.vereinbarungLoesen({}, formular({ id: 'rez-zwei' }))).toMatchObject({ gespeichert: expect.any(Number) });
    await angemeldetAls([{ rolle: 'administration' }]);
    expect(await audio.sprecherAnlegen({}, mitDatei({ name: '[Sprecherin A]' }, pdf('vereinbarung-gefunden')))).toMatchObject({
      gespeichert: expect.any(Number),
    });
    expect(await audio.sprecherAnlegen({}, mitDatei({ name: '[Sprecherin B]' }, pdf('vereinbarung-neu')))).toMatchObject({
      gespeichert: expect.any(Number),
    });
    const neu = (await db.select().from(schema.lernappSprecher).where(eq(schema.lernappSprecher.name, '[Sprecherin B]')))[0]!;
    await angemeldetAls(null);
    for (const k of [gewaehlt, gefunden, neu.vereinbarungMediumId]) {
      expect((await zeile(k)).vertraulich).toBe(true);
      expect((await holen((await zeile(k)).schluessel)).status).toBe(404);
    }
  });

  it('eine Datei, die auf einer Seite steht, wird keine Vereinbarung und bleibt öffentlich', async () => {
    await angemeldetAls(REDAKTION);
    const flyer = await inMediathek(pdf('flyer'));
    await db.insert(schema.seite).values({
      slugDe: 'mit-flyer',
      titel: { de: 'Mit Flyer' },
      bloecke: [{ id: 'b1', typ: 'download', mediumId: flyer, titel: { de: 'Flyer' } }],
    });
    await angemeldetAls([{ rolle: 'administration' }]);
    for (const fd of [formular({ id: 'rez-drei', mediumId: flyer }), mitDatei({ id: 'rez-drei' }, pdf('flyer'))])
      expect(await rezitationen.vereinbarungSetzen({}, fd)).toEqual({ fehler: 'pruefen', feldFehler: { datei: 'datei_verwendet' } });
    expect(await audio.sprecherAnlegen({}, mitDatei({ name: '[Sprecherin C]' }, pdf('flyer')))).toMatchObject({
      feldFehler: { datei: 'datei_verwendet' },
    });
    expect(await mediumId('rez-drei')).toBeNull();
    expect((await zeile(flyer)).vertraulich).toBe(false);
    // Als Verwendung zählt die Seite auch für den Papierkorb
    await expect(medien.inPapierkorb(formular({ id: flyer }))).rejects.toMatchObject({
      ziel: `/verwaltung/medien/${flyer}?fehler=verwendet`,
    });
  });
});

describe('Verwendung und Löschlauf', () => {
  it('jeder Fremdschlüssel auf medium, der das Löschen sperrt, zählt als Verwendung; der Löschlauf läuft weiter', async () => {
    const sperren = await db.execute<{ ort: string }>(
      sql`select c.conrelid::regclass || '.' || a.attname as ort from pg_constraint c
          join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
          where c.contype = 'f' and c.confrelid = 'medium'::regclass and c.confdeltype not in ('n', 'c', 'd') order by 1`,
    );
    expect(sperren.rows.map((z) => z.ort)).toEqual([
      'elifbe_audio.medium_id',
      'elifbe_audio.vereinbarung_medium_id',
      'lernapp_sprecher.vereinbarung_medium_id',
      'quran_rezitation.vereinbarung_medium_id',
    ]);
    // Bestand von früher: verknüpft und trotzdem seit über 30 Tagen im Papierkorb
    const seit = new Date(Date.now() - 31 * 86_400_000);
    const lege = async (name: string) =>
      (
        await db
          .insert(m)
          .values({ schluessel: `test/${name}.pdf`, typ: 'application/pdf', groesse: 10, alt: { de: name }, imPapierkorbSeit: seit })
          .returning({ id: m.id })
      )[0]!.id;
    const [ton, zurAussprache, zurRezitation, zumSprecher, frei] = [
      await lege('ton'),
      await lege('zur-aussprache'),
      await lege('zur-rezitation'),
      await lege('zum-sprecher'),
      await lege('frei'),
    ];
    await db
      .insert(schema.elifbeAudio)
      .values({ schluessel: 'buchstabe:0628', mediumId: ton, sprecher: '[Sprecherin]', vereinbarungMediumId: zurAussprache });
    await db.update(schema.quranRezitation).set({ vereinbarungMediumId: zurRezitation }).where(eq(schema.quranRezitation.id, 'rez-drei'));
    await db.insert(schema.lernappSprecher).values({ name: '[Sprecherin D]', vereinbarungMediumId: zumSprecher });
    expect(
      (await Promise.all([ton, zurAussprache, zurRezitation, zumSprecher, frei].map(mediathek.verwendungVon))).map((v) =>
        v.map((x) => x.art),
      ),
    ).toEqual([['aussprache'], ['vereinbarung'], ['vereinbarung'], ['vereinbarung'], []]);
    expect((await loescheAbgelaufene()).papierkorb).toBe(1);
    expect((await db.select({ id: m.id }).from(m).where(eq(m.imPapierkorbSeit, seit))).map((z) => z.id).sort()).toEqual(
      [ton, zurAussprache, zurRezitation, zumSprecher].sort(),
    );
  });

  it('Migration 0028 kennzeichnet den Bestand: verknüpfte und früher als Vereinbarung hochgeladene Dateien, sonst nichts', async () => {
    const [frueher] = await db
      .insert(m)
      .values({ schluessel: 'test/geloest.pdf', typ: 'application/pdf', groesse: 10, alt: { de: 'geloest' } })
      .returning({ id: m.id });
    await db.insert(schema.auditEintrag).values({
      aktion: 'medium.hochgeladen',
      zielTyp: 'medium',
      zielId: frueher!.id,
      details: { zweck: 'vereinbarung_rezitation' },
    });
    await db.update(m).set({ vertraulich: false });
    const datei = readFileSync(join(import.meta.dirname, '../../drizzle/migrations/0028_vertrauliche_unterlagen.sql'), 'utf8');
    await db.execute(sql.raw(datei.split('--> statement-breakpoint')[1]!));
    const vertraulich = await db.select({ schluessel: m.schluessel }).from(m).where(eq(m.vertraulich, true));
    const namen = vertraulich.map((z) => z.schluessel.split('/')[1]).sort();
    expect(namen).toEqual([
      'geloest.pdf',
      'vereinbarung-eins.pdf',
      'vereinbarung-gefunden.pdf',
      'vereinbarung-neu.pdf',
      'zum-sprecher.pdf',
      'zur-aussprache.pdf',
      'zur-rezitation.pdf',
    ]);
  });
});
