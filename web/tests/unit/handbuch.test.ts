import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { baueBuecher, ladeBilder, SPRACHEN, zielDatei } from '../../scripts/handbuch/bauen.mjs';
import { leseBand, markeErlaubt } from '../../scripts/handbuch/lesen.mjs';
import { MODULE } from '@/components/verwaltung/shell/module';
import aufnahmen from '@/lib/handbuch/aufnahmen.generated.json';
import { adressenIn, adressenVon, alleZeilen, baendeFuer, kapitelnamen, schlageAuf, verzeichnis } from '@/lib/handbuch/buecher';
import { aufnahmenIn, eigeneBaende, orteVon, wegeFuer, weitereZu } from '@/lib/handbuch/mein-bereich';
import { ORTE_MEIN_BEREICH, ORTE_VERWALTUNG, ortZu, selbeSeite } from '@/lib/handbuch/orte';
import { finde } from '@/lib/handbuch/suche';
import { oeffnetVerwaltung } from '@/lib/handbuch/zugang';
import type { Abschnitt, Band, Zeile } from '@/lib/handbuch/typen';
import type { Konto } from '@/lib/rechte/gemeinde';
import { ROLLEN } from '@/lib/rechte/matrix';

vi.mock('server-only', () => ({}));
// Beides fragt die Datenbank: Hier ist alles eingeschaltet
vi.mock('@/components/mein-bereich/lage', () => ({ bereichLage: () => Promise.resolve({ aus: [] }) }));
vi.mock('@/server/queries/verwaltung/uebersicht', () => ({
  ladeSchalter: () => Promise.resolve({ lernplattform: true, konten: true, lernapp: true, ehrenamt: true }),
}));

const wurzel = join(import.meta.dirname, '../..');
const verwaltung = baendeFuer('verwaltung');
const alle: Band[] = [...new Map([...verwaltung, ...baendeFuer('mein-bereich')].map((b) => [b.band, b])).values()];
const abschnitteVon = (b: Band): Abschnitt[] => b.kapitel.flatMap((k) => [k, ...k.abschnitte]);

/** Alle Seiten der App als Muster, ohne Gruppen „(…)“; `[…]` steht für irgendein Stück */
const seiten = globSync('src/app/[[]locale[]]/**/{page.tsx,route.ts}', { cwd: wurzel })
  .filter((s) => !s.includes('[...'))
  .map((s) =>
    s
      .split('/')
      .slice(3, -1)
      .filter((t) => !t.startsWith('(')),
  );
const gibtEs = (adresse: string) => {
  // Ein anderer Band: Ihn gibt es, sobald sein Text im Repo liegt, auch wenn er noch nicht umgestellt ist
  const band = /^\/(?:verwaltung|mein-bereich)\/hilfe\/([a-z-]+)$/.exec(adresse)?.[1];
  if (band) return existsSync(join(wurzel, 'docs/handbuch', `${band}.md`));
  const teile = adresse.split(/[?#]/)[0]!.split('/').filter(Boolean);
  return (
    seiten.some((s) => s.length === teile.length && s.every((t, i) => t.startsWith('[') || t === teile[i])) ||
    existsSync(join(wurzel, 'public', ...teile))
  );
};

/** Ziele von Links im Text */
const zieleIn = (zeilen: readonly Zeile[]): string[] =>
  zeilen.flat().flatMap((s) => (typeof s === 'string' || 'taste' in s ? [] : 'fett' in s ? zieleIn([s.fett]) : [s.ziel]));

describe('Handbuch: der Bau', () => {
  it.each(SPRACHEN)('ist aktuell (%s): node scripts/handbuch/bauen.mjs', async (sprache) => {
    const { baende, fehler } = await baueBuecher(undefined, sprache);
    expect(fehler).toEqual([]);
    expect(JSON.parse(readFileSync(zielDatei(sprache), 'utf8'))).toEqual(JSON.parse(JSON.stringify(baende)));
  });

  it('meldet, was der Vertrag nicht erlaubt', () => {
    const lese = (text: string) => {
      const fehler: string[] = [];
      leseBand(
        `---\nband: probe\nbereich: verwaltung\nfuer: redaktion\nkurz: Probe.\nstand: 2026-12-24\n---\n\n# Probe\n\n## Kapitel {#kapitel}\n\n${text}\n`,
        'probe',
        fehler,
      );
      return fehler;
    };
    expect(lese('Ein Satz mit **Feld** und `/verwaltung`.\n\n1. Tippe.\n2. Fertig.')).toEqual([]);
    for (const verboten of [
      '```\nCode\n```',
      '<b>HTML</b>',
      '#### Zu tief {#zu-tief}',
      '## Ohne Anker',
      '![Bild](https://beispiel.invalid/x.png)',
    ])
      expect(lese(verboten), verboten).not.toEqual([]);
  });
});

describe('Handbuch: Text und Bilder passen zur App', () => {
  it('jeder Sprung führt zu einem Kapitel, jede Adresse zu einer Seite', () => {
    const falsch = alle.flatMap((b) => {
      const anker = new Set(abschnitteVon(b).map((a) => a.anker));
      const sprung = zieleIn(alleZeilen([...b.vorspann, ...abschnitteVon(b).flatMap((a) => a.bloecke)]))
        .filter((z) => z.startsWith('#') && !anker.has(z.slice(1)))
        .map((z) => `${b.band}: ${z}`);
      const adressen = [...adressenIn(b.vorspann), ...adressenVon(b.kapitel)]
        // „/verwaltung/…“ steht für irgendeine Adresse. Öffentliche dürfen erfunden sein („/alte-seite“): Sie werden dann kein Link
        .filter((a) => /^\/(?:verwaltung|mein-bereich)(?:\/|$)/.test(a) && !/[<>…*]/.test(a) && !gibtEs(a))
        .map((a) => `${b.band}: ${a}`);
      return [...sprung, ...adressen];
    });
    expect(falsch).toEqual([]);
  });

  it('jedes Bild steht in einer Bilderliste, jede Aufnahme liegt in public/handbuch', async () => {
    const listen = await ladeBilder();
    const gebraucht = alle.flatMap((b) => abschnitteVon(b).flatMap((a) => a.bloecke.flatMap((x) => (x.art === 'bild' ? [x.bild] : []))));
    expect(gebraucht.filter((b) => !listen.has(b))).toEqual([]);
    expect(Object.keys(aufnahmen).filter((k) => !existsSync(join(wurzel, 'public/handbuch', `${k}.webp`)))).toEqual([]);
  });

  it('die Seite versteht jede Marke selbst', async () => {
    const marken = [...(await ladeBilder()).values()].flatMap((b) => b.marken ?? []);
    expect(marken.filter((m) => !markeErlaubt(m))).toEqual([]);
  });

  it('ist für Rollen geschrieben, die es gibt', () => {
    const rollen = new Set<string>(ROLLEN);
    expect(verwaltung.flatMap((b) => b.fuer.filter((r) => !rollen.has(r.replaceAll('-', '_'))).map((r) => `${b.band}: ${r}`))).toEqual([]);
  });
});

describe('Handbuch: Links nur, wohin die Person darf', () => {
  const keine = { lernplattform: false, chat: false, lernapp: false, ehrenamt: false } as never;
  const redaktion = oeffnetVerwaltung([{ rolle: 'redaktion' }], keine);
  it.each([
    ['/verwaltung/neuigkeiten/neu', true],
    ['/verwaltung/benutzer/einladen', false],
    ['/verwaltung/kinderschutz', false],
    ['/verwaltung/konto', true],
    ['/verwaltung/hilfe/bildung', true],
    ['/verwaltung/hilfe/gibt-es-nicht', false],
    ['/verwaltung/gibt-es-nicht', false],
    ['/mein-bereich', false],
    ['/kontakt', true],
    ['/alte-seite', false],
  ])('%s', (adresse, darf) => {
    expect(redaktion(adresse)).toBe(darf);
  });
});

describe('Handbuch: das Blatt zur Seite', () => {
  it('jeder Ort der Verwaltung zeigt auf ein Kapitel und eine Seite', () => {
    const da = kapitelnamen(verwaltung, Object.values(ORTE_VERWALTUNG));
    expect(Object.values(ORTE_VERWALTUNG).filter((s) => !(s in da))).toEqual([]);
    expect(Object.keys(ORTE_VERWALTUNG).filter((m) => !gibtEs(m) && !seiten.some((s) => gleicherAnfang(m, s)))).toEqual([]);
  });

  it('jede Seite von „Mein Bereich“ steht in den Orten, jeder Ort zeigt auf Kapitel', () => {
    const stellen = Object.values(ORTE_MEIN_BEREICH).flat();
    const da = kapitelnamen(baendeFuer('mein-bereich'), stellen);
    expect(stellen.filter((s) => !(s in da))).toEqual([]);
    const adressen = globSync('src/app/[[]locale[]]/(konto)/mein-bereich/**/page.tsx', { cwd: wurzel }).map(
      (s) => `/${s.split('/').slice(4, -1).join('/')}`,
    );
    expect(Object.keys(ORTE_MEIN_BEREICH).sort()).toEqual(adressen.filter((a) => !a.startsWith('/mein-bereich/hilfe')).sort());
  });

  it('jeder Bereich der Verwaltung hat sein eigenes Kapitel', () => {
    const start = ortZu(ORTE_VERWALTUNG, '/verwaltung');
    expect(start).toBeDefined();
    const ohne = MODULE.filter((m) => m.gebaut && m.schluessel !== 'uebersicht').filter(
      (m) => JSON.stringify(ortZu(ORTE_VERWALTUNG, m.pfad)) === JSON.stringify(start),
    );
    expect(ohne.map((m) => m.schluessel)).toEqual([]);
  });

  it('nimmt das genaueste Muster', () => {
    const orte = { '/a': 'x#a', '/a/b': 'x#b', '/a/*': 'x#stern', '/a/*/c': 'x#c' } as const;
    expect(ortZu(orte, '/a')?.anker).toBe('a');
    expect(ortZu(orte, '/a/b')?.anker).toBe('b');
    expect(ortZu(orte, '/a/b/d')?.anker).toBe('b');
    expect(ortZu(orte, '/a/17')?.anker).toBe('stern');
    expect(ortZu(orte, '/tr/a/17/c?x=1#y')?.anker).toBe('c');
    expect(ortZu(orte, '/z')).toBeUndefined();
  });

  it('erkennt dieselbe Seite mit einem anderen Eintrag', () => {
    expect(selbeSeite('/verwaltung/gruppen/3f0c9a52-1111', '/verwaltung/gruppen/77aa9a52-2222')).toBe(true);
    expect(selbeSeite('/verwaltung/eingaenge?art=voranmeldung', '/verwaltung/eingaenge')).toBe(true);
    expect(selbeSeite('/verwaltung/gruppen/neu', '/verwaltung/gruppen/77aa9a52-2222')).toBe(false);
  });

  it('schlägt einen Abschnitt allein auf und nennt seine Nachbarn', () => {
    const band = verwaltung.find((b) => b.kapitel.some((k) => k.abschnitte.length > 1))!;
    const kapitel = band.kapitel.find((k) => k.abschnitte.length > 1)!;
    const offen = schlageAuf(band, kapitel.abschnitte[0]!.anker)!;
    expect(offen.kapitel.titel).toBe(kapitel.abschnitte[0]!.titel);
    expect(offen.nachbarn[0]).toEqual({ anker: kapitel.anker, titel: kapitel.titel });
    expect(schlageAuf(band, 'gibt-es-nicht')).toBeUndefined();
  });
});

describe('Handbuch in „Mein Bereich“', () => {
  const konto = (rollen: Konto['gemeindeRollen'], mehr: Partial<Konto> = {}): Konto => ({
    benutzerId: 'beispiel',
    name: 'Beispiel',
    anzeigename: 'Beispiel',
    email: 'beispiel@beispiel.invalid',
    istKind: false,
    sprache: 'de',
    gemeindeRollen: rollen,
    verwaltungsRollen: [],
    zweiFaktorErfuellt: true,
    leitetGruppe: false,
    ...mehr,
  });
  const namen = (k: Konto) => eigeneBaende(k, 'de').map((b) => b.band);
  const eltern = konto(['gemeinde', 'eltern']);
  const kind = konto(['schueler'], { istKind: true });
  const hoca = konto(['gemeinde'], { verwaltungsRollen: [{ rolle: 'religioese_pruefung' }] });

  it('jedes Konto hat seine Bände, sonst keine', () => {
    expect(namen(eltern)).toEqual(['eltern', 'lernapp-lernende']);
    expect(namen(konto(['lehrkraft']))).toEqual(['lehrkraefte', 'lernapp-lehrkraefte']);
    expect(namen(konto(['gemeinde'], { leitetGruppe: true }))).toEqual(['lehrkraefte', 'lernapp-lehrkraefte']);
    expect(namen(konto(['eltern', 'lehrkraft']))).toEqual(['eltern', 'lehrkraefte', 'lernapp-lehrkraefte', 'lernapp-lernende']);
    expect(namen(hoca)).toContain('imam');
    // Kinder und alle ohne eigene Rolle: nur, wie man in der Lern-App lernt
    expect(namen(kind)).toEqual(['lernapp-lernende']);
    expect(namen(konto(['schueler']))).toEqual(['lernapp-lernende']);
    expect(namen(konto(['gemeinde']))).toEqual(['lernapp-lernende']);
  });

  it('dieselbe Seite schlägt je Konto und Sprache das eigene Kapitel auf', () => {
    const zu = (k: Konto, sprache: 'de' | 'tr' | 'en', pfad: string) => ortZu(orteVon(eigeneBaende(k, sprache), sprache), pfad)?.band;
    expect(zu(eltern, 'de', '/mein-bereich')).toBe('eltern');
    expect(zu(konto(['lehrkraft']), 'de', '/mein-bereich')).toBe('lehrkraefte');
    expect(zu(kind, 'de', '/mein-bereich')).toBe('lernapp-lernende');
    expect(zu(eltern, 'tr', '/tr/hesabim/cocuklarim')).toBe('eltern');
    expect(zu(eltern, 'en', '/en/my-account/children/3f0c9a52-1111')).toBe('eltern');
    // Dazu steht in keinem Band etwas: kein Stoffband
    expect(zu(eltern, 'de', '/mein-bereich/lesezeichen')).toBeUndefined();
    expect(zu(kind, 'de', '/mein-bereich/hatim')).toBeUndefined();
  });

  it('nennt unter dem Kapitel, was sonst noch zur Seite gehört', () => {
    const baende = eigeneBaende(eltern, 'de');
    const [erstes, ...weitere] = ORTE_MEIN_BEREICH['/mein-bereich/kinder/[id]']!;
    const nachbarn = weitereZu(baende, baende[0]!, erstes!.split('#')[1]!, []);
    expect(nachbarn.map((n) => `eltern#${n.anker}`)).toEqual(weitere);
  });

  it('Links führen in die eigene Sprache und nur, wohin das Konto darf', async () => {
    const adressen = [
      '/mein-bereich/kinder',
      '/mein-bereich/hilfe/lehrkraefte',
      '/verwaltung/freigaben',
      '/kontakt',
      '/lern-app',
      '/lern-app/tr',
      '/alte-seite',
    ];
    expect(await wegeFuer(eltern, eigeneBaende(eltern, 'tr'), 'tr', adressen)).toEqual({
      '/mein-bereich/kinder': '/tr/hesabim/cocuklarim',
      '/kontakt': '/tr/iletisim',
      '/lern-app': '/lern-app/tr',
      '/lern-app/tr': '/lern-app/tr',
    });
    expect(Object.keys(await wegeFuer(kind, eigeneBaende(kind, 'de'), 'de', adressen))).toEqual(['/kontakt', '/lern-app', '/lern-app/tr']);
    expect(await wegeFuer(hoca, eigeneBaende(hoca, 'en'), 'en', adressen)).toMatchObject({
      '/verwaltung/freigaben': '/verwaltung/freigaben',
    });
  });

  it('sagt, was nur auf Deutsch da ist, und sucht dort keine deutschen Knöpfe', () => {
    for (const sprache of ['tr', 'en'] as const) {
      const da = new Set((JSON.parse(readFileSync(zielDatei(sprache), 'utf8')) as Band[]).map((b) => b.band));
      for (const b of baendeFuer('mein-bereich', sprache)) {
        expect(b.nurDeutsch ?? false, `${sprache} ${b.band}`).toBe(!da.has(b.band));
        const ziele = Object.values(aufnahmenIn(b.kapitel, sprache)).flatMap((a) => a.ziele);
        expect(ziele.filter((z) => z.startsWith('role='))).toEqual([]);
      }
    }
  });
});

describe('Handbuch: Suche nach dem, was man tun möchte', () => {
  const eintraege = verzeichnis(verwaltung);
  it.each([
    ['urkunde drucken', /Urkunden/],
    ['Wie schreibe ich eine Neuigkeit?', /Neuigkeit/],
    ['passwort vergessen', /Passwort/],
    ['neuen dienst anlegen', /Dienst anlegen/],
    ['jemanden einladen', /einladen/],
  ])('„%s“', (frage, titel) => {
    expect(finde(eintraege, frage)[0]?.titel).toMatch(titel);
  });
  it('findet ohne passendes Wort nichts', () => {
    expect(finde(eintraege, 'xylophon')).toEqual([]);
    expect(finde(eintraege, '  ')).toEqual([]);
  });
});

/** Ein Muster darf auch mitten in einer Adresse enden („…/abgleich“ vor der Nummer der Sure) */
function gleicherAnfang(muster: string, seite: readonly string[]): boolean {
  const teile = muster.split('/').filter(Boolean);
  return teile.length <= seite.length && teile.every((t, i) => t === '*' || seite[i]!.startsWith('[') || t === seite[i]);
}
