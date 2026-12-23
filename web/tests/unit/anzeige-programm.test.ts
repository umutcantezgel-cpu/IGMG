import { describe, expect, it } from 'vitest';
import { anzeigeEinstellungAusFormular, anzeigeEinstellungWerte, leseAnzeigeEinstellung } from '@/lib/anzeige/einstellung';
import { kachelzeichnung, netzbild } from '@/lib/anzeige/kachelzeichnung';
import { glasurFuer, type AnzeigeFolie } from '@/lib/anzeige/folien';
import { anzeigeZustand, sprachIndex, STANDARD_ANZEIGE, takt } from '@/lib/anzeige/plan';
import { programmFolien, runde, tageBis, ZEILEN, type AnzeigeProgramm, type Vorkommen } from '@/lib/anzeige/programm';
import { ABSTAND, FELD, satzhoehe, textfolie, titelGroesse, wortbreite } from '@/lib/anzeige/satz';
import { zeitpunkt } from '@/lib/gebetszeiten/naechstes';

/**
 * Foyer-Programm (ADR 0055, Welle 11): Folien ohne Handarbeit aus Terminen und besonderen Tagen, die Runde mit den gepflegten
 * Folien, Sprache im Takt, Schriftgrößen ohne Überlauf und die Schalter der Einstellung. Alles rechnet an der Uhrzeit in Wetzlar.
 */
const MITTWOCH = '2026-12-23';
const um = (datum: string, zeit: string) => zeitpunkt(datum, zeit);
const v = (kennung: string, datum: string, von: string, bis: string | null = null, ganztaegig = false): Vorkommen => ({
  kennung,
  beginn: um(datum, von).toISOString(),
  ende: bis ? um(datum, bis).toISOString() : null,
  ganztaegig,
});
const veranstaltung = (titel: string, serie = true) => ({
  titel: { de: titel },
  ort: null,
  ton: 'gruen' as const,
  serie,
  bild: null,
  fliese: `<svg data-f="${titel}"/>`,
});
const tag = (datum: string, tage = 1) => ({
  schluessel: 'mirac' as const,
  titel: null,
  datum,
  tage,
  abend: true,
  vorlaeufig: false,
});
const programm = (extra: Partial<AnzeigeProgramm> = {}): AnzeigeProgramm => ({
  veranstaltungen: { kurs: veranstaltung('Kurs'), treff: veranstaltung('Treff'), fest: veranstaltung('Fest', false) },
  vorkommen: [],
  tage: [],
  code: null,
  netz: '<svg/>',
  ...extra,
});
const CODE = { adresse: 'beispiel.invalid', pfad: 'M0 0h1v1h-1z', groesse: 21, fliese: '<svg/>' };
const eigene = (id: string, extra: Partial<AnzeigeFolie> = {}): AnzeigeFolie =>
  ({ id, von: null, bis: null, wochentage: [], reihenfolge: 1, art: 'text', titel: { de: id }, text: null, ...extra }) as AnzeigeFolie;

describe('Automatische Folien', () => {
  it('ohne Stoff keine Folie', () => {
    expect(programmFolien(programm(), um(MITTWOCH, '10:00'))).toEqual([]);
  });

  it('nächster Termin: heute zählt die Uhrzeit, laufend bis zum Ende, danach kommt der nächste', () => {
    const p = programm({ vorkommen: [v('kurs', MITTWOCH, '18:00', '19:30'), v('treff', '2026-12-26', '14:00')] });
    const naechster = (zeit: string) => {
      const f = programmFolien(p, um(MITTWOCH, zeit))[0];
      return f?.art === 'termin' ? { kennung: f.termin.kennung, abstand: f.termin.abstand, laeuft: f.termin.laeuft } : null;
    };
    expect(naechster('10:00')).toEqual({ kennung: 'kurs', abstand: 0, laeuft: false });
    expect(naechster('18:00')).toEqual({ kennung: 'kurs', abstand: 0, laeuft: true });
    expect(naechster('19:29')).toEqual({ kennung: 'kurs', abstand: 0, laeuft: true });
    expect(naechster('19:30')).toEqual({ kennung: 'treff', abstand: 3, laeuft: false });
  });

  it('ohne Ende gilt ein Termin eine Stunde, ein ganztägiger bis Mitternacht', () => {
    const p = programm({ vorkommen: [v('kurs', MITTWOCH, '18:00')] });
    expect(programmFolien(p, um(MITTWOCH, '18:59'))).toHaveLength(1);
    expect(programmFolien(p, um(MITTWOCH, '19:00'))).toHaveLength(0);
    const ganz = programm({ vorkommen: [v('kurs', MITTWOCH, '00:00', null, true)] });
    expect(programmFolien(ganz, um(MITTWOCH, '23:59'))).toHaveLength(1);
    expect(programmFolien(ganz, um('2026-12-24', '00:00'))).toHaveLength(0);
  });

  it('der Abstand zählt Kalendertage in Wetzlar, auch über Mitternacht und die Zeitumstellung', () => {
    expect(tageBis('2026-12-31', '2027-01-01')).toBe(1);
    expect(tageBis('2027-03-27', '2027-03-29')).toBe(2);
    const p = programm({ vorkommen: [v('kurs', '2026-12-24', '00:30')] });
    // 23:45 in Wetzlar: der Termin um 00:30 ist morgen, obwohl er in UTC noch am selben Tag liegt
    const f = programmFolien(p, um(MITTWOCH, '23:45'))[0];
    expect(f?.art === 'termin' && f.termin.abstand).toBe(1);
  });

  it('„Heute“ erst ab zwei Terminen am Tag', () => {
    const einer = programm({ vorkommen: [v('kurs', MITTWOCH, '18:00')] });
    const zwei = programm({ vorkommen: [v('kurs', MITTWOCH, '18:00'), v('treff', MITTWOCH, '20:00')] });
    const heute = (p: AnzeigeProgramm) => programmFolien(p, um(MITTWOCH, '10:00')).some((f) => f.id === 'programm-heute');
    expect(heute(einer)).toBe(false);
    expect(heute(zwei)).toBe(true);
  });

  it('„Diese Woche“ nur bis Sonntag, darüber hinaus „Die nächsten Tage“; jede Veranstaltung einmal', () => {
    const spanne = (...vorkommen: Vorkommen[]) => {
      const f = programmFolien(programm({ vorkommen }), um(MITTWOCH, '10:00')).find((x) => x.id === 'programm-woche');
      return f?.art === 'termine' ? [f.spanne, f.termine.map((x) => x.kennung)] : null;
    };
    // 27.12.2026 ist Sonntag
    expect(spanne(v('kurs', '2026-12-24', '18:00'), v('treff', '2026-12-27', '14:00'))).toEqual(['woche', ['kurs', 'treff']]);
    expect(spanne(v('kurs', '2026-12-24', '18:00'), v('treff', '2026-12-28', '14:00'))).toEqual(['tage', ['kurs', 'treff']]);
    expect(spanne(v('kurs', '2026-12-24', '18:00'), v('kurs', '2026-12-25', '18:00'))).toBeNull();
    expect(spanne(v('kurs', '2026-12-24', '18:00'), v('treff', '2026-12-30', '14:00'))).toBeNull();
  });

  it('lange Listen enden nach fünf Zeilen mit der Zahl der weiteren', () => {
    const namen = Array.from({ length: 8 }, (_, i) => `t${i}`);
    const p = programm({
      veranstaltungen: Object.fromEntries(namen.map((n) => [n, veranstaltung(n)])),
      vorkommen: namen.map((n, i) => v(n, MITTWOCH, `${11 + i}:00`)),
    });
    const f = programmFolien(p, um(MITTWOCH, '10:00')).find((x) => x.id === 'programm-heute');
    expect(f?.art === 'termine' && [f.termine.length, f.weitere]).toEqual([ZEILEN, 3]);
  });

  it('ein einmaliger Termin hängt schon Wochen vorher, aber nicht doppelt', () => {
    const p = programm({ vorkommen: [v('kurs', '2026-12-24', '18:00'), v('fest', '2027-01-16', '12:00')] });
    const ids = programmFolien(p, um(MITTWOCH, '10:00')).map((f) => f.id);
    expect(ids).toEqual(['programm-naechster', 'programm-besonders']);
    const nurFest = programm({ vorkommen: [v('fest', '2027-01-16', '12:00')] });
    expect(programmFolien(nurFest, um(MITTWOCH, '10:00')).map((f) => f.id)).toEqual(['programm-naechster']);
  });

  it('besonderer Tag: Tage bis dahin, am Tag selbst 0, danach der nächste', () => {
    const p = programm({ tage: [tag('2027-01-04'), tag('2027-01-22', 3)] });
    const stand = (datum: string) => {
      const f = programmFolien(p, um(datum, '10:00'))[0];
      return f?.art === 'tag' ? [f.tag.datum, f.abstand] : null;
    };
    expect(stand(MITTWOCH)).toEqual(['2027-01-04', 12]);
    expect(stand('2027-01-04')).toEqual(['2027-01-04', 0]);
    expect(stand('2027-01-05')).toEqual(['2027-01-22', 17]);
    expect(stand('2027-01-24')).toEqual(['2027-01-22', 0]);
    expect(stand('2027-01-25')).toBeNull();
  });
});

describe('Runde', () => {
  const p = programm({
    vorkommen: [v('kurs', MITTWOCH, '18:00'), v('treff', MITTWOCH, '20:00')],
    tage: [tag('2027-01-04')],
    code: CODE,
  });

  it('gepflegte Folien in ihrer Reihenfolge, Programm dazwischen, QR-Code zuletzt und nur einmal', () => {
    const r = runde([eigene('b', { reihenfolge: 2 }), eigene('a')], p, um(MITTWOCH, '10:00')).map((f) => f.id);
    expect(r).toEqual(['a', 'programm-naechster', 'programm-heute', 'b', 'programm-tag', 'programm-code']);
  });

  it('beachtet den Zeitplan der gepflegten Folien und kommt ohne Programm aus', () => {
    const folien = [eigene('a'), eigene('nur-freitag', { wochentage: [5] }), eigene('alt', { bis: '2026-12-01T00:00:00Z' })];
    expect(runde(folien, undefined, um(MITTWOCH, '10:00')).map((f) => f.id)).toEqual(['a']);
    expect(runde([], undefined, um(MITTWOCH, '10:00'))).toEqual([]);
  });

  it('jede Folie der Runde kommt genau einmal dran, im Gebetsfenster keine', () => {
    const zeiten = { imsak: '06:24', gunes: '08:18', ogle: '12:30', ikindi: '14:14', aksam: '16:33', yatsi: '18:15' };
    const beginn = takt(um(MITTWOCH, '10:00'), STANDARD_ANZEIGE).beginn.getTime();
    const r = runde([eigene('a')], p, new Date(beginn));
    const gesehen = r.map((_, i) => {
      const z = anzeigeZustand(MITTWOCH, zeiten, r, STANDARD_ANZEIGE, new Date(beginn + i * 12_000));
      return z.modus === 'folien' ? z.folieId : null;
    });
    expect([...gesehen].sort()).toEqual(r.map((f) => f.id).sort());
    expect(anzeigeZustand(MITTWOCH, zeiten, r, STANDARD_ANZEIGE, um(MITTWOCH, '12:35')).modus).toBe('ruhe');
  });
});

describe('Takt und Sprache', () => {
  it('der Takt beginnt an derselben Marke wie der Folienwechsel', () => {
    const t = takt(new Date(1_000_000_000_000 + 7_300), { folienDauerSek: 12 });
    expect(t.beginn.getTime() % 12_000).toBe(0);
    expect(takt(new Date(t.beginn.getTime() + 11_999), { folienDauerSek: 12 }).nummer).toBe(t.nummer);
    expect(takt(new Date(t.beginn.getTime() + 12_000), { folienDauerSek: 12 }).nummer).toBe(t.nummer + 1);
  });

  it.each([1, 2, 3, 4, 5, 6])('bei %i Folien erscheint jede in beiden Sprachen', (folien) => {
    const gesehen = new Set<string>();
    for (let n = 0; n < folien * 2; n += 1) gesehen.add(`${n % folien}-${sprachIndex(n, folien, 2)}`);
    expect(gesehen.size).toBe(folien * 2);
  });
});

describe('Schriftgrößen', () => {
  const lang =
    'Am Samstag treffen wir uns nach dem Mittagsgebet im Hof. Es gibt Tee und Kuchen, für die Kinder eine Bastelecke. Wer helfen möchte, meldet sich bitte bis Donnerstag im Büro. '
      .repeat(3)
      .slice(0, 400);

  it('Titel und Text passen zusammen in das Feld, auch bei den längsten erlaubten Eingaben', () => {
    const titel = 'Sommerfest der Gemeinde mit allen Gruppen im Hof und im großen Saal der Moschee!';
    for (const [a, b] of [
      ['Basar im Hof', 'Samstag und Sonntag ab 12 Uhr.'],
      [titel, lang],
      ['Öffnungszeiten', 'Mo\nDi\nMi\nDo\nFr\nSa\nSo'],
      [titel, 'Danke!'],
    ] as const) {
      const g = textfolie(a, b);
      const hoehe = satzhoehe(a, g.titel, FELD.breite, 'titel') + ABSTAND + satzhoehe(b, g.text, FELD.breite, 'lauf');
      expect(hoehe).toBeLessThanOrEqual(FELD.hoehe);
      expect(g.titel).toBeGreaterThan(g.text);
    }
  });

  // Breiten der ausgelieferten Schriften, im Browser gemessen (Geviert): Titelschrift, Laufschrift
  it.each([
    ['Wöchentlicher', 7.54, 6.3],
    ['Gemeindeversammlung', 12.34, 10.45],
    ['Freitagsspende', 7.99, 6.79],
    ['Öffnungszeiten', 8.14, 6.65],
    ['Jugendgruppe', 7.44, 6.39],
    ['Önümüzdeki', 6.61, 5.47],
    ['telefonunuzda', 7.59, 6.19],
  ])('die Schätzung für „%s“ ist nie schmaler als die Schrift und höchstens ein Siebtel breiter', (wort, titel, lauf) => {
    for (const [schrift, echt] of [
      ['titel', titel],
      ['lauf', lauf],
    ] as const) {
      expect(wortbreite(wort, schrift)).toBeGreaterThanOrEqual(echt * 0.995);
      expect(wortbreite(wort, schrift)).toBeLessThan(echt * 1.15);
    }
  });

  it('kurzer Titel allein steht groß, ein langes Wort läuft nie über', () => {
    expect(textfolie('Winterfest', null).titel).toBeGreaterThanOrEqual(100);
    const wort = 'Mitgliederversammlungen';
    const g = titelGroesse(wort, FELD.hoehe, [168, 112, 72, 54, 40]);
    expect(g).toBeLessThan(72);
    expect(satzhoehe(wort, g, FELD.breite, 'titel')).toBeCloseTo(g * 1.08);
  });
});

describe('Fliesen als fertige Zeichnung', () => {
  it('gültiges SVG ohne React-Schreibweise und ohne Text aus der Kennung; gleiche Kennung, gleiches Bild', () => {
    const svg = kachelzeichnung('"><script>alert(1)</script>', 'gruen');
    expect(svg).toMatch(/^<svg [\s\S]*<\/svg>$/);
    expect(svg).not.toMatch(/script|alert|className|strokeWidth/);
    expect(kachelzeichnung('kurs', 'kt')).toBe(kachelzeichnung('kurs', 'kt'));
    expect(netzbild('zwoelf34', 330, 2)).toContain('stroke="currentColor"');
  });

  it('die Glasur einer Textfolie bleibt gleich', () => {
    expect(glasurFuer('bf4da427')).toBe(glasurFuer('bf4da427'));
  });
});

describe('Schalter in der Einstellung', () => {
  it('ältere gespeicherte Werte kennen das Programm nicht: Es ist an, der Rest bleibt', () => {
    const alt = leseAnzeigeEinstellung({ iqama: { ogle: 10 }, folienDauerSek: 20 });
    expect(alt.programm).toEqual({ termine: true, besondereTage: true, code: true });
    expect([alt.iqama, alt.folienDauerSek]).toEqual([{ ogle: 10 }, 20]);
  });

  it('ein fehlendes Häkchen schaltet ab; Rundreise über das Formular', () => {
    const r = anzeigeEinstellungAusFormular({ ...anzeigeEinstellungWerte(STANDARD_ANZEIGE), programmCode: '' });
    expect(r.ok && r.wert.programm).toEqual({ termine: true, besondereTage: true, code: false });
    if (r.ok) expect(anzeigeEinstellungAusFormular(anzeigeEinstellungWerte(r.wert))).toEqual(r);
  });
});
