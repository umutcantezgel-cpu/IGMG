import { describe, expect, it } from 'vitest';
import { HANDLUNGS_MODULE, MODULE, modulZu, rechtListe, VIELE, ZAEHLER_MODULE, zaehlerText } from '@/components/verwaltung/shell/module';
import { sichtbareKacheln, sichtbareModule } from '@/components/verwaltung/uebersicht/sichtbarkeit';
import { sichtbareGriffe } from '@/components/verwaltung/uebersicht/Startwand';
import { darf, MATRIX, type Rolle, type RollenZuweisung } from '@/lib/rechte/matrix';

const rolle = (r: Rolle): RollenZuweisung[] => [{ rolle: r }];

describe('Schnellzugriff der Verwaltung', () => {
  it('zeigt höchstens vier Handgriffe und nur erlaubte', () => {
    expect(sichtbareGriffe(rolle('administration'), true).map((g) => g.schluessel)).toEqual([
      'veranstaltung',
      'neuigkeit',
      'schuelertabelle',
      'planer',
    ]);
    expect(sichtbareGriffe([], true)).toEqual([]);
  });

  it('ohne Lernplattform fehlen Schülertabelle und Planer', () => {
    const s = sichtbareGriffe(rolle('administration'), false).map((g) => g.schluessel);
    expect(s).not.toContain('schuelertabelle');
    expect(s).not.toContain('planer');
  });

  it('Imam und Hoca haben vier Platten: prüfen, besondere Tage, Wissen, Koran', () => {
    expect(sichtbareGriffe(rolle('religioese_pruefung'), true).map((g) => g.schluessel)).toEqual([
      'pruefen',
      'besondereTage',
      'wissen',
      'koran',
    ]);
  });

  it('„Prüfen“ sieht nur, wer religiöse Texte freigeben darf; die übrigen Rollen behalten ihre Platten', () => {
    const s = (r: Rolle) => sichtbareGriffe(rolle(r), true).map((g) => g.schluessel);
    expect(s('redaktion')).toEqual(['veranstaltung', 'neuigkeit', 'ankuendigung', 'anzeige']);
    expect(s('bildung')).toEqual(['schuelertabelle', 'planer', 'nachricht']);
    expect(s('leitung')).toEqual(['gemeindeImBlick', 'planer', 'nachricht']);
    expect(s('mitgliederverwaltung')).toEqual(['nachricht']);
    expect(s('sprachpruefung')).toEqual([]);
  });

  it('der Bericht liegt dem Vorstand zuerst, auch mit weiteren Rollen; die Administration behält ihre vier', () => {
    const beide = sichtbareGriffe([{ rolle: 'redaktion' }, { rolle: 'leitung' }], true).map((g) => g.schluessel);
    expect(beide[0]).toBe('gemeindeImBlick');
    expect(beide).toHaveLength(4);
    expect(sichtbareGriffe(rolle('administration'), true).map((g) => g.schluessel)).not.toContain('gemeindeImBlick');
  });

  it('jeder Griff verlangt das Recht seiner Zielseite', () => {
    for (const r of Object.keys(MATRIX) as Rolle[])
      for (const g of sichtbareGriffe(rolle(r), true)) {
        const modul = modulZu(g.pfad);
        expect(modul, g.pfad).toBeDefined();
        expect(
          rechtListe(modul!).some((recht) => darf(rolle(r), recht)),
          `${r} → ${g.pfad}`,
        ).toBe(true);
      }
  });
});

describe('Eine Zählung für Übersicht und Seitenleiste', () => {
  it('jedes Handlungsmodul hat einen Zähler; über 200 steht „200+“', () => {
    for (const m of HANDLUNGS_MODULE) expect(ZAEHLER_MODULE).toContain(m);
    expect([0, 1, VIELE, VIELE + 1, 3316].map(zaehlerText)).toEqual(['0', '1', '200', '200+', '200+']);
  });

  it('die Übersicht zeigt genau die sichtbaren Module der Seitenleiste mit Zähler', () => {
    const an = { lernplattform: true, konten: true, lernapp: true, ehrenamt: true };
    for (const r of Object.keys(MATRIX) as Rolle[]) {
      const leiste = sichtbareModule(rolle(r), an).map((m) => m.schluessel);
      expect(sichtbareKacheln(MODULE, rolle(r), an).map((k) => k.schluessel)).toEqual(
        leiste.filter((m) => (ZAEHLER_MODULE as readonly string[]).includes(m)),
      );
    }
    expect(sichtbareModule(rolle('administration'), { ...an, lernapp: false }).map((m) => m.schluessel)).not.toContain('lernapp');
  });
});
