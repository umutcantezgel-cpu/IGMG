import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bewerte } from '@/lib/lernapp/aufgaben/bewerte';
import type { Lektion } from '@/lib/lernapp/aufgaben/schema';
import {
  aktuell,
  beende,
  haelt,
  haltepunkte,
  pruefe,
  setzeFort,
  type Sitzung,
  type SitzungsStand,
  standVon,
  starte,
  ueberspringe,
  weiter,
  zusammenfassung,
} from '@/lib/lernapp/engine/sitzung';
import type { EreignisEntwurf } from '@/lib/lernapp/ereignisse/typen';
import { LEKTIONSSTAND_SCHLUESSEL, liesStand, merkeStand } from '@/lib/lernapp/oberflaeche/sitzungsstand';
import { LEKTION } from './lernapp/hilfen/lektion';

/**
 * Die Lektion wartet auf dich (Welle 20, E2): Der Stand einer laufenden Lektion liegt auf dem Gerät. Beim Weitermachen zählt
 * keine Karte ein zweites Mal, und XP kommen genau einmal – an jeder Stelle, an der man unterbrechen kann.
 */
type Art = 'richtig' | 'falsch' | 'weg';

/** Zwölf Aufgaben mit eigenen Karten: Auswahl und freie Antworten im Wechsel */
const LANG: Lektion = {
  ...LEKTION,
  aufgaben: Array.from({ length: 12 }, (_, i) => {
    const nr = String(i + 1).padStart(3, '0');
    return i % 2
      ? { ...LEKTION.aufgaben[3]!, schluessel: `tr.a1.e01.a${nr}`, karten: [`tr.a1.l0${nr}`] }
      : { ...LEKTION.aufgaben[0]!, schluessel: `tr.a1.e01.a${nr}`, karten: [`tr.a1.l0${nr}`] };
  }) as Lektion['aufgaben'],
};
const antwort = (typ: string, art: Art) =>
  (typ === 'auswahl' ? { typ, wahl: art === 'richtig' ? 0 : 1 } : { typ, text: art === 'richtig' ? 'ekmek' : 'su' }) as never;

/** Neu laden: Nur der gespeicherte Text bleibt, die Sitzung beginnt aus der frisch geladenen Lektion. */
function neuGeladen(s: Sitzung, lektion = LANG): Sitzung | null {
  const stand = standVon(s);
  return stand && setzeFort(starte(structuredClone(lektion)), JSON.parse(JSON.stringify(stand)) as SitzungsStand);
}

/** Spielt zu Ende; `unterbrich` sagt nach jedem Schritt, ob die Seite neu geladen wird. */
function spiele(plan: (index: number, versuch: number) => Art, unterbrich: (schritt: number) => boolean = () => false) {
  let s = starte(LANG);
  const ereignisse: EreignisEntwurf[] = [];
  let schritt = 0;
  const pause = () => {
    if (unterbrich(schritt++)) s = neuGeladen(s) ?? s;
  };
  while (s.phase !== 'fertig') {
    const a = aktuell(s);
    if (!a) {
      // letzte Rückmeldung stand noch da: „Weiter“ schließt die Lektion ab
      const r = beende(s);
      ereignisse.push(...r.ereignisse);
      s = r.sitzung;
      break;
    }
    const art = plan(a.index, s.versuche[a.index]!);
    const p = art === 'weg' ? ueberspringe(s) : pruefe(s, antwort(a.aufgabe.typ, art), bewerte);
    ereignisse.push(...p.ereignisse);
    s = p.sitzung;
    if (s.phase === 'fertig') break;
    pause();
    if (s.phase === 'rueckmeldung') {
      const w = weiter(s);
      ereignisse.push(...w.ereignisse);
      s = w.sitzung;
      if (s.phase !== 'fertig') pause();
    }
  }
  return { s, ereignisse };
}

const PLAENE: [string, (index: number, versuch: number) => Art][] = [
  ['alles richtig', () => 'richtig'],
  ['zwei daneben, am Ende richtig', (i, v) => ((i === 2 || i === 10) && v === 0 ? 'falsch' : 'richtig')],
  ['eine immer daneben, eine übersprungen', (i) => (i === 4 ? 'falsch' : i === 7 ? 'weg' : 'richtig')],
  ['die letzte daneben', (i, v) => (i === 11 && v < 2 ? 'falsch' : 'richtig')],
];

describe('Lektion unterbrechen und weitermachen', () => {
  it.each(PLAENE)('%s: gleiche Ereignisse wie ohne Pause, an jeder Stelle', (_n, plan) => {
    const ohne = spiele(plan);
    for (let stelle = 0; stelle < 40; stelle++) {
      const mit = spiele(plan, (n) => n === stelle);
      expect(mit.ereignisse, `Unterbrechung ${stelle}`).toEqual(ohne.ereignisse);
      expect(zusammenfassung(mit.s)).toEqual(zusammenfassung(ohne.s));
    }
    // nach jedem Schritt neu geladen
    const immer = spiele(plan, () => true);
    expect(immer.ereignisse).toEqual(ohne.ereignisse);
  });

  it('keine Karte zählt doppelt, Lektion und XP kommen einmal', () => {
    const { ereignisse } = spiele(PLAENE[1]![1], () => true);
    const karten = ereignisse.flatMap((e) => (e.art === 'bewertung' ? [e.daten.karte] : []));
    expect(karten).toHaveLength(12);
    expect(new Set(karten).size).toBe(12);
    expect(ereignisse.filter((e) => e.art === 'lektion')).toHaveLength(1);
    expect(ereignisse.filter((e) => e.art === 'xp')).toHaveLength(1);
  });

  it('nach Aufgabe 11 steht Aufgabe 12 da, auch wenn die Rückmeldung noch offen war', () => {
    let s = starte(LANG);
    for (let i = 0; i < 10; i++) s = weiter(pruefe(s, antwort(LANG.aufgaben[i]!.typ, 'richtig'), bewerte).sitzung).sitzung;
    const offen = pruefe(s, antwort(LANG.aufgaben[10]!.typ, 'richtig'), bewerte).sitzung;
    expect(offen.phase).toBe('rueckmeldung');
    for (const x of [offen, weiter(offen).sitzung]) {
      const da = neuGeladen(x)!;
      expect(da.phase).toBe('frage');
      expect(aktuell(da)).toMatchObject({ index: 11, wiederholung: false });
    }
  });

  it('vor der ersten Antwort und nach dem Ende gibt es nichts zu merken; der Stand trägt keine Antworten', () => {
    expect(standVon(starte(LANG))).toBeNull();
    expect(standVon(spiele(() => 'richtig').s)).toBeNull();
    const text = JSON.stringify(standVon(pruefe(starte(LANG), antwort('auswahl', 'falsch'), bewerte).sitzung));
    expect(text).not.toMatch(/ekmek|"su"|Wasser|l0001/);
    expect(text.length).toBeLessThan(400);
  });

  it('anderes Paket oder andere Übungen: beginnt neu', () => {
    const s = weiter(pruefe(starte(LANG), antwort('auswahl', 'richtig'), bewerte).sitzung).sitzung;
    const stand = standVon(s)!;
    const geaendert = structuredClone(LANG);
    (geaendert.aufgaben[5] as { loesungen: string[] }).loesungen = ['ekmek', 'bir ekmek'];
    expect(setzeFort(starte(geaendert), stand)).toBeNull();
    expect(setzeFort(starte({ ...LANG, aufgaben: LANG.aufgaben.slice(0, 11) }), stand)).toBeNull();
    expect(setzeFort(starte(LANG, { ohne: ['frei'] }), stand)).toBeNull();
    expect(setzeFort(starte(LANG), stand)).not.toBeNull();
  });

  it('beschädigte Stände beginnen neu, statt etwas doppelt zu werten', () => {
    const s = weiter(pruefe(starte(LANG), antwort('auswahl', 'richtig'), bewerte).sitzung).sitzung;
    const gut = standVon(s)!;
    const kaputt: Partial<Record<keyof SitzungsStand, unknown>>[] = [
      { pos: 0 },
      { pos: 99 },
      { pos: 1.5 },
      { reihe: [0, 1, 99] },
      { reihe: 'nichts' },
      { versuche: [1] },
      // beantwortet, aber ohne Versuch: Die Karte zählte sonst ein zweites Mal
      { versuche: Array(12).fill(0) },
      { abgeschlossen: null },
      { urteile: Array(12).fill('x') },
    ];
    for (const teil of kaputt) expect(setzeFort(starte(LANG), { ...gut, ...teil } as SitzungsStand), JSON.stringify(teil)).toBeNull();
  });
});

describe('Halt etwa nach jeder achten Aufgabe', () => {
  it('unter vierzehn Aufgaben keiner, sonst in gleichen Stücken', () => {
    expect(haltepunkte(13)).toEqual([]);
    expect(haltepunkte(14)).toEqual([7]);
    expect(haltepunkte(16)).toEqual([8]);
    expect(haltepunkte(23)).toEqual([8, 15]);
    expect(haltepunkte(25)).toEqual([8, 17]);
    for (let n = 14; n < 60; n++) {
      const p = [0, ...haltepunkte(n), n];
      for (let i = 1; i < p.length; i++) expect(p[i]! - p[i - 1]!, `n ${n}`).toBeGreaterThanOrEqual(5);
    }
  });

  const SECHZEHN: Lektion = {
    ...LANG,
    aufgaben: Array.from({ length: 16 }, (_, i) => ({
      ...LANG.aufgaben[0]!,
      schluessel: `tr.a1.e01.a1${String(i).padStart(2, '0')}`,
    })) as Lektion['aufgaben'],
  };
  it('kommt einmal, auch nach Fehlern und übersprungenen Aufgaben, und nie in der Wiederholung', () => {
    for (const art of ['richtig', 'falsch', 'weg'] as const) {
      let s = starte(SECHZEHN);
      const halte: number[] = [];
      while (s.phase !== 'fertig') {
        s = art === 'weg' ? ueberspringe(s).sitzung : weiter(pruefe(s, antwort('auswahl', art), bewerte).sitzung).sitzung;
        const h = haelt(s);
        if (h !== null) halte.push(h);
      }
      expect(halte, art).toEqual([8]);
    }
  });
});

describe('Speicher auf dem Gerät', () => {
  const daten = new Map<string, string>();
  beforeEach(() => {
    daten.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => daten.get(k) ?? null,
      setItem: (k: string, v: string) => void daten.set(k, v),
      removeItem: (k: string) => void daten.delete(k),
    });
  });
  afterEach(() => void vi.unstubAllGlobals());
  const stand = standVon(pruefe(starte(LANG), antwort('auswahl', 'richtig'), bewerte).sitzung)!;
  const L = LANG.schluessel;
  const montag = new Date('2026-12-21T10:00:00Z');
  const spaeter = (tage: number) => new Date(montag.getTime() + tage * 86_400_000);

  it('ein Eintrag mit igmg-Vorsatz: gilt für dieses Profil und diese Lektion, höchstens sieben Tage', () => {
    merkeStand('p1', L, stand, montag);
    expect([...daten.keys()]).toEqual([LEKTIONSSTAND_SCHLUESSEL]);
    expect(LEKTIONSSTAND_SCHLUESSEL).toMatch(/^igmg-/);
    expect(liesStand('p1', L, spaeter(6.9))).toEqual(stand);
    expect(liesStand('p2', L, montag)).toBeNull();
    expect(liesStand('p1', 'tr-aus-de.a1.e01.l02', montag)).toBeNull();
    // eine andere Lektion ansehen lässt den Stand liegen
    expect(liesStand('p1', L, montag)).toEqual(stand);
    expect(liesStand('p1', L, spaeter(7.1))).toBeNull();
    expect(daten.size).toBe(0);
  });

  it('das Ende räumt nur die eigene Lektion weg; eine zweite Lektion löst die erste ab', () => {
    merkeStand('p1', L, stand, montag);
    merkeStand('p1', 'andere', null, montag);
    expect(liesStand('p1', L, montag)).toEqual(stand);
    merkeStand('p1', L, null, montag);
    expect(daten.size).toBe(0);
    merkeStand('p1', L, stand, montag);
    merkeStand('p1', 'andere', stand, montag);
    expect(liesStand('p1', L, montag)).toBeNull();
  });

  it('unlesbarer oder gesperrter Speicher: keine Fehlermeldung, die Lektion beginnt vorn', () => {
    daten.set(LEKTIONSSTAND_SCHLUESSEL, '{kaputt');
    expect(liesStand('p1', L, montag)).toBeNull();
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('gesperrt');
      },
      setItem: () => {
        throw new Error('gesperrt');
      },
    });
    expect(() => merkeStand('p1', L, stand, montag)).not.toThrow();
    expect(liesStand('p1', L, montag)).toBeNull();
  });
});
