import { describe, expect, it } from 'vitest';
import {
  aufAusgefallenen,
  ausplanen,
  darfHinein,
  einplanen,
  fortschritt,
  freieTermine,
  isoWoche,
  nachbarTermin,
  nachMonaten,
  nachWochen,
  PLAN_GRENZEN,
  planEingabe,
  stufenIn,
  termineJeStufe,
  verschiebe,
  verteileStufen,
  vorschlagFuer,
  type Belegung,
  type PlanTermin,
} from '@/lib/lernen/plan';
import { PLAN_FEHLER, PLAN_HOECHSTENS_ZEICHEN, planAusFormular, planFehler, planSchema } from '@/lib/validierung/planer';
import texte from '../../messages/verwaltung/planer.json';

/**
 * Lehrplan-Planer (ADR 0054): reine Regeln der Belegung (einplanen, verschieben über ausgefallene Termine hinweg,
 * automatisch verteilen), Kalenderwochen nach ISO 8601, Fortschritt und die Prüfung der Eingabe von `planSpeichern`.
 * Alle Kennungen sind erfunden.
 */

// Zeitleiste: Sa/So über drei Wochen ab Sa, 09.01.2027; der So, 17.01. fällt aus
const T: PlanTermin[] = [
  { id: 't1', datum: '2027-01-09', ausgefallen: false },
  { id: 't2', datum: '2027-01-10', ausgefallen: false },
  { id: 't3', datum: '2027-01-16', ausgefallen: false },
  { id: 't4', datum: '2027-01-17', ausgefallen: true },
  { id: 't5', datum: '2027-01-23', ausgefallen: false },
  { id: 't6', datum: '2027-01-24', ausgefallen: false },
];
const HEUTE = '2027-01-09';
const LEER: Belegung = {};

describe('einplanen, ausplanen, verschieben', () => {
  it('plant ans Ende oder an eine Stelle ein und lässt die alte Belegung unverändert', () => {
    const a = einplanen(T, LEER, 's1', 't1');
    expect(a).toEqual({ t1: ['s1'] });
    expect(LEER).toEqual({});
    const b = einplanen(T, a, 's2', 't1');
    expect(stufenIn(b, 't1')).toEqual(['s1', 's2']);
    expect(stufenIn(einplanen(T, b, 's3', 't1', 0), 't1')).toEqual(['s3', 's1', 's2']);
    expect(stufenIn(einplanen(T, b, 's3', 't1', 99), 't1')).toEqual(['s1', 's2', 's3']);
    expect(stufenIn(einplanen(T, b, 's3', 't1', -4), 't1')).toEqual(['s3', 's1', 's2']);
  });

  it('lehnt ausgefallene, unbekannte und doppelte Ziele ab (gleiche Referenz)', () => {
    const a = einplanen(T, LEER, 's1', 't1');
    expect(einplanen(T, a, 's2', 't4')).toBe(a);
    expect(einplanen(T, a, 's2', 'gibt-es-nicht')).toBe(a);
    expect(einplanen(T, a, 's1', 't1')).toBe(a);
    expect(darfHinein(T, a, 's1', 't1')).toBe(false);
    expect(darfHinein(T, a, 's1', 't2')).toBe(true);
    expect(darfHinein(T, a, 's1', 't4')).toBe(false);
  });

  it('hält höchstens 20 Stufen je Termin', () => {
    let b: Belegung = LEER;
    for (let i = 0; i < PLAN_GRENZEN.stufenJeTermin; i++) b = einplanen(T, b, `s${i}`, 't1');
    expect(stufenIn(b, 't1')).toHaveLength(PLAN_GRENZEN.stufenJeTermin);
    expect(einplanen(T, b, 'noch-eine', 't1')).toBe(b);
    expect(darfHinein(T, b, 'noch-eine', 't1')).toBe(false);
  });

  it('nimmt heraus und räumt leere Termine weg', () => {
    const b = einplanen(T, einplanen(T, LEER, 's1', 't1'), 's2', 't1');
    expect(ausplanen(b, 's1', 't1')).toEqual({ t1: ['s2'] });
    expect(ausplanen(ausplanen(b, 's1', 't1'), 's2', 't1')).toEqual({});
    expect(ausplanen(b, 's9', 't1')).toBe(b);
    expect(ausplanen(b, 's1', 't2')).toBe(b);
  });

  it('verschiebt zwischen Terminen, auch an eine Stelle, aber nie auf ausgefallene', () => {
    const b: Belegung = { t1: ['s1', 's2'], t2: ['s3'] };
    expect(verschiebe(T, b, 's1', 't1', 't2')).toEqual({ t1: ['s2'], t2: ['s3', 's1'] });
    expect(verschiebe(T, b, 's1', 't1', 't2', 0)).toEqual({ t1: ['s2'], t2: ['s1', 's3'] });
    expect(verschiebe(T, { t1: ['s1'] }, 's1', 't1', 't3')).toEqual({ t3: ['s1'] });
    expect(verschiebe(T, b, 's1', 't1', 't4')).toBe(b);
    expect(verschiebe(T, b, 's1', 't1', 't1')).toBe(b);
    expect(verschiebe(T, b, 's9', 't1', 't2')).toBe(b);
    // Ziel hat die Stufe schon
    expect(verschiebe(T, { t1: ['s1'], t2: ['s1'] }, 's1', 't1', 't2')).toEqual({ t1: ['s1'], t2: ['s1'] });
  });
});

describe('früher und später', () => {
  it('überspringt ausgefallene Termine', () => {
    const b: Belegung = { t3: ['s1'] };
    expect(nachbarTermin(T, b, 's1', 't3', 1)).toBe('t5');
    expect(nachbarTermin(T, { t5: ['s1'] }, 's1', 't5', -1)).toBe('t3');
    expect(nachbarTermin(T, b, 's1', 't3', -1)).toBe('t2');
  });

  it('überspringt Termine, die die Stufe schon haben oder voll sind', () => {
    const voll = Array.from({ length: PLAN_GRENZEN.stufenJeTermin }, (_, i) => `v${i}`);
    expect(nachbarTermin(T, { t1: ['s1'], t2: ['s1'] }, 's1', 't1', 1)).toBe('t3');
    expect(nachbarTermin(T, { t1: ['s1'], t2: voll }, 's1', 't1', 1)).toBe('t3');
  });

  it('meldet am Rand und bei unbekanntem Termin keinen Nachbarn', () => {
    expect(nachbarTermin(T, { t1: ['s1'] }, 's1', 't1', -1)).toBeNull();
    expect(nachbarTermin(T, { t6: ['s1'] }, 's1', 't6', 1)).toBeNull();
    expect(nachbarTermin(T, LEER, 's1', 'unbekannt', 1)).toBeNull();
    // Nur noch ausgefallene Termine dahinter
    const kurz: PlanTermin[] = [T[2], T[3]];
    expect(nachbarTermin(kurz, { t3: ['s1'] }, 's1', 't3', 1)).toBeNull();
  });
});

describe('Fortschritt, freie Termine, Vorschlag', () => {
  it('zählt verschiedene eingeplante Stufen der Liste', () => {
    const b: Belegung = { t1: ['s1'], t2: ['s1', 's2'], t3: ['fremd'] };
    expect(fortschritt(['s1', 's2', 's3', 's4'], T, b)).toEqual({ eingeplant: 2, gesamt: 4, prozent: 50 });
    expect(fortschritt([], T, b)).toEqual({ eingeplant: 0, gesamt: 0, prozent: 0 });
    expect(fortschritt(['s1', 's2', 's3'], T, b).prozent).toBe(67);
    expect(termineJeStufe(T, b).get('s1')).toEqual(['t1', 't2']);
  });

  it('frei heißt: ab heute, nicht ausgefallen, ohne Stufen und ohne Thema', () => {
    const b: Belegung = { t2: ['s1'] };
    const frei = freieTermine(T, b, { t3: 'Wiederholung', t5: '   ' }, '2027-01-10').map((t) => t.id);
    expect(frei).toEqual(['t5', 't6']);
  });

  it('schlägt den nächsten freien künftigen Termin vor, sonst einen künftigen, sonst irgendeinen', () => {
    expect(vorschlagFuer(T, { t1: ['s9'] }, {}, 's1', HEUTE)).toBe('t2');
    // Alle künftigen belegt, aber die Stufe darf noch dazu
    const alleBelegt: Belegung = { t1: ['x'], t2: ['x'], t3: ['x'], t5: ['x'], t6: ['x'] };
    expect(vorschlagFuer(T, alleBelegt, {}, 's1', HEUTE)).toBe('t1');
    // Alles liegt in der Vergangenheit
    expect(vorschlagFuer(T, LEER, {}, 's1', '2027-02-01')).toBe('t1');
    // Die Stufe steht schon überall
    const ueberall: Belegung = { t1: ['s1'], t2: ['s1'], t3: ['s1'], t5: ['s1'], t6: ['s1'] };
    expect(vorschlagFuer(T, ueberall, {}, 's1', HEUTE)).toBeNull();
  });

  it('zählt Stufen auf ausgefallenen Terminen', () => {
    expect(aufAusgefallenen(T, { t4: ['s1', 's2'], t1: ['s3'] })).toBe(2);
    expect(aufAusgefallenen(T, { t1: ['s3'] })).toBe(0);
  });
});

describe('Automatisch verteilen', () => {
  it('verteilt offene Stufen in Lehrplan-Reihenfolge gleichmäßig auf freie künftige Termine', () => {
    const r = verteileStufen(['s1', 's2'], T, LEER, {}, HEUTE);
    expect(r.verteilt).toBe(2);
    // 5 freie Termine (t4 fällt aus): Stufe 0 → frei[0] = t1, Stufe 1 → frei[⌊5/2⌋] = t3
    expect(r.belegung).toEqual({ t1: ['s1'], t3: ['s2'] });
  });

  it('lässt eingeplante Stufen, belegte Termine, Themen und Vergangenes in Ruhe', () => {
    const b: Belegung = { t2: ['s1'] };
    const r = verteileStufen(['s1', 's2', 's3'], T, b, { t3: 'Wiederholung' }, '2027-01-10');
    // offen: s2, s3; frei: t5, t6
    expect(r).toEqual({ belegung: { t2: ['s1'], t5: ['s2'], t6: ['s3'] }, verteilt: 2 });
    expect(b).toEqual({ t2: ['s1'] });
  });

  it('legt bei mehr Stufen als Terminen mehrere Stufen in einen Termin, in Reihenfolge', () => {
    const zwei: PlanTermin[] = [T[0], T[1]];
    const r = verteileStufen(['a', 'b', 'c', 'd', 'e'], zwei, LEER, {}, HEUTE);
    expect(r.verteilt).toBe(5);
    expect(r.belegung).toEqual({ t1: ['a', 'b', 'c'], t2: ['d', 'e'] });
  });

  it('hält die Grenze je Termin ein', () => {
    const viele = Array.from({ length: PLAN_GRENZEN.stufenJeTermin + 5 }, (_, i) => `s${i}`);
    const r = verteileStufen(viele, [T[0]], LEER, {}, HEUTE);
    expect(r.verteilt).toBe(PLAN_GRENZEN.stufenJeTermin);
    expect(stufenIn(r.belegung, 't1')).toEqual(viele.slice(0, PLAN_GRENZEN.stufenJeTermin));
  });

  it('tut nichts, wenn nichts offen oder kein Termin frei ist (gleiche Referenz)', () => {
    const b: Belegung = { t1: ['s1'] };
    expect(verteileStufen(['s1'], T, b, {}, HEUTE)).toEqual({ belegung: b, verteilt: 0 });
    expect(verteileStufen(['s1'], T, b, {}, HEUTE).belegung).toBe(b);
    expect(verteileStufen(['s2'], T, b, {}, '2027-02-01').belegung).toBe(b);
    expect(verteileStufen([], T, LEER, {}, HEUTE).verteilt).toBe(0);
  });
});

describe('Kalenderwochen und Monate', () => {
  it('rechnet ISO-Wochen auch am Jahreswechsel', () => {
    expect(isoWoche('2027-01-09')).toEqual({ jahr: 2027, woche: 1 });
    expect(isoWoche('2027-01-04')).toEqual({ jahr: 2027, woche: 1 });
    expect(isoWoche('2027-01-03')).toEqual({ jahr: 2026, woche: 53 });
    expect(isoWoche('2026-12-31')).toEqual({ jahr: 2026, woche: 53 });
    expect(isoWoche('2025-12-29')).toEqual({ jahr: 2026, woche: 1 });
    expect(isoWoche('2026-06-15')).toEqual({ jahr: 2026, woche: 25 });
    expect(isoWoche('2028-01-01')).toEqual({ jahr: 2027, woche: 52 });
  });

  it('gruppiert nach Woche und Monat und behält die Reihenfolge', () => {
    const termine = [
      { id: 'a', datum: '2027-01-30' },
      { id: 'b', datum: '2027-01-31' },
      { id: 'c', datum: '2027-02-01' },
      { id: 'd', datum: '2027-02-06' },
    ];
    const wochen = nachWochen(termine);
    expect(wochen.map((w) => [w.schluessel, w.termine.map((t) => t.id)])).toEqual([
      ['2027-W04', ['a', 'b']],
      ['2027-W05', ['c', 'd']],
    ]);
    // Woche 5 beginnt am 01.02. → Monat Februar; Woche 4 im Januar
    expect(nachMonaten(termine).map((m) => [m.monat, m.wochen.map((w) => w.woche)])).toEqual([
      ['2027-01', [4]],
      ['2027-02', [5]],
    ]);
    // Eine Woche über den Monatswechsel zählt zum Monat ihres ersten Termins
    const ueber = [
      { id: 'x', datum: '2027-03-31' },
      { id: 'y', datum: '2027-04-01' },
    ];
    expect(nachMonaten(ueber).map((m) => m.monat)).toEqual(['2027-03']);
    expect(nachWochen([])).toEqual([]);
    expect(nachMonaten([])).toEqual([]);
  });
});

describe('Eingabe für planSpeichern', () => {
  const G = '00000000-0000-4000-8000-000000000001';
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

  it('enthält alle Termine in Reihenfolge, auch leere, mit getrimmtem Thema', () => {
    expect(planEingabe('g', T.slice(0, 3), { t2: ['s1', 's2'] }, { t1: '  Wiederholung  ', t3: '' })).toEqual({
      gruppeId: 'g',
      termine: [
        { id: 't1', stufen: [], thema: 'Wiederholung' },
        { id: 't2', stufen: ['s1', 's2'], thema: '' },
        { id: 't3', stufen: [], thema: '' },
      ],
    });
  });

  it('liest das Formularfeld und prüft die Grenzen', () => {
    const STAND = 'a'.repeat(64);
    const fd = (wert: unknown, stand: string | null = STAND) => {
      const f = new FormData();
      if (wert !== undefined) f.set('plan', typeof wert === 'string' ? wert : JSON.stringify(wert));
      if (stand !== null) f.set('stand', stand);
      return f;
    };
    const gut = { gruppeId: G, termine: [{ id: id(2), stufen: [id(3)], thema: '  Zeile\n  zwei ' }] };
    const p = planSchema.safeParse(planAusFormular(fd(gut)));
    expect(p.success && p.data.termine[0]).toEqual({ id: id(2), stufen: [id(3)], thema: 'Zeile zwei' });
    expect(p.success && p.data.stand).toBe(STAND);
    // Thema fehlt → leer
    const ohneThema = planSchema.safeParse({ gruppeId: G, termine: [{ id: id(2), stufen: [] }], stand: STAND });
    expect(ohneThema.success && ohneThema.data.termine[0].thema).toBe('');

    expect(planAusFormular(fd(undefined))).toBeNull();
    expect(planAusFormular(fd('{kein json'))).toBeNull();
    expect(planAusFormular(fd('[1, 2]'))).toBeNull();
    expect(planAusFormular(fd('null'))).toBeNull();
    expect(planAusFormular(fd('x'.repeat(PLAN_HOECHSTENS_ZEICHEN + 1)))).toBeNull();
    // Der Stand kommt aus seinem eigenen Feld, nicht aus dem JSON; fehlt er oder ist er kein SHA-256 → „pruefen“
    expect(planAusFormular(fd({ ...gut, stand: 'b'.repeat(64) }))).toMatchObject({ stand: STAND });
    for (const stand of [null, '', 'A'.repeat(64), 'a'.repeat(63), 'g'.repeat(64)]) {
      const r = planSchema.safeParse(planAusFormular(fd(gut, stand)));
      expect(r.success ? null : planFehler(r.error), String(stand)).toBe('pruefen');
    }

    const fehler = (wert: unknown) => {
      const r = planSchema.safeParse(wert && typeof wert === 'object' ? { stand: STAND, ...wert } : wert);
      return r.success ? null : planFehler(r.error);
    };
    expect(fehler(null)).toBe('pruefen');
    expect(fehler({ gruppeId: 'keine-uuid', termine: [] })).toBe('pruefen');
    expect(fehler({ gruppeId: G, termine: Array.from({ length: 401 }, (_, i) => ({ id: id(i + 10), stufen: [] })) })).toBe(
      'zuVieleTermine',
    );
    expect(fehler({ gruppeId: G, termine: [{ id: id(2), stufen: Array.from({ length: 21 }, (_, i) => id(i + 500)) }] })).toBe(
      'zuVieleStufen',
    );
    expect(fehler({ gruppeId: G, termine: [{ id: id(2), stufen: [], thema: 'x'.repeat(201) }] })).toBe('themaZuLang');
    expect(fehler({ gruppeId: G, termine: [{ id: id(2), stufen: [], thema: 'x'.repeat(200) }] })).toBeNull();
    expect(fehler({ gruppeId: G, termine: [{ id: id(2), stufen: [id(3), id(3)] }] })).toBe('doppelt');
    expect(
      fehler({
        gruppeId: G,
        termine: [
          { id: id(2), stufen: [] },
          { id: id(2), stufen: [] },
        ],
      }),
    ).toBe('doppelt');
    expect(fehler({ gruppeId: G, termine: [{ id: id(2), stufen: 'nein' }] })).toBe('pruefen');
  });

  it('jeder Fehlerschlüssel hat einen Text, auch „unbekannt“ (Antwort kam nicht an) – und keiner ist übrig', () => {
    const fehlerTexte: Record<string, string> = texte.planer.fehler;
    expect(Object.keys(fehlerTexte).sort()).toEqual([...PLAN_FEHLER].sort());
    for (const f of PLAN_FEHLER) expect(fehlerTexte[f].trim(), f).not.toBe('');
    // Ohne Verbindung bleiben die Änderungen: Der Text sagt, dass erneutes Speichern genügt (kein Neuladen)
    expect(fehlerTexte.unbekannt).toContain('erneut speichern');
    expect(fehlerTexte.unbekannt).not.toContain('neu laden');
    // Ein inzwischen abgesagter Termin führt zu „veraltet“; „ausgefallen“ nennt für alle Fälle auch das Neuladen
    expect(fehlerTexte.veraltet).toContain('neu laden');
    expect(fehlerTexte.ausgefallen).toContain('neu');
  });

  it('Knöpfe an eingeplanten Stufen: sichtbarer Kurztext steht am Anfang des zugänglichen Namens (WCAG 2.5.3)', () => {
    const chip: Record<string, string> = texte.planer.chip;
    for (const k of ['frueher', 'spaeter', 'entfernen']) {
      expect(chip[`${k}Kurz`], k).toBeTruthy();
      expect(chip[k].startsWith(`${chip[`${k}Kurz`]}:`), k).toBe(true);
    }
    // Hinweis und Handbuch nennen die Knöpfe beim sichtbaren Namen
    expect(texte.planer.hinweis.ausgefallen).toContain(`„${chip.spaeterKurz}“`);
  });
});
