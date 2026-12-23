import { describe, expect, it } from 'vitest';
import { sichtbareGriffe } from '@/components/verwaltung/uebersicht/Startwand';
import type { Rolle, RollenZuweisung } from '@/lib/rechte/matrix';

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
});
