import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { nachDemLesen } from '@/components/lernapp/inseln/WiederholenInsel';

/**
 * Inseln, die den Lernstand des Geräts zeigen: Bringt der Abgleich etwas Neues (`STAND_GEAENDERT`), lesen sie neu; scheitert
 * das Lesen, endet das Laden trotzdem. „Wiederholen“ nennt einen Tag und eine Zahl und darf damit nicht stehen bleiben – nur
 * eine Runde und ihr Ergebnis bleiben, was auch kommt.
 */
const quelle = (insel: string) =>
  readFileSync(join(import.meta.dirname, '..', '..', '..', 'src', 'components', 'lernapp', 'inseln', `${insel}.tsx`), 'utf8');

describe('Lernstand nachlesen', () => {
  it.each(['HeuteInsel', 'FortschrittInsel', 'WortschatzInsel', 'LernpfadInsel', 'WiederholenInsel'])(
    '%s hört auf Änderungen am Lernstand und räumt danach auf',
    (insel) => {
      expect(quelle(insel)).toContain('window.addEventListener(STAND_GEAENDERT, ');
      expect(quelle(insel)).toContain('window.removeEventListener(STAND_GEAENDERT, ');
    },
  );

  it('Wiederholen liest auch neu, wenn die App wieder in den Vordergrund kommt', () => {
    expect(quelle('WiederholenInsel')).toContain("document.addEventListener('visibilitychange', ");
    expect(quelle('WiederholenInsel')).toContain("document.removeEventListener('visibilitychange', ");
  });

  it.each(['HeuteInsel', 'FortschrittInsel', 'WortschatzInsel'])('%s: ein gescheitertes Lesen beendet das Laden', (insel) => {
    expect(quelle(insel)).toMatch(/\.catch\(\(\) => aktiv && set(?:Geladen|Stand)\(/);
  });
});

describe('Wiederholen: was nach dem Lesen dasteht', () => {
  type Zustand = Parameters<typeof nachDemLesen>[0];
  const runde = { art: 'bereit', lektion: { schluessel: '[Runde]' } } as unknown as Zustand;
  const andere = { art: 'bereit', lektion: { schluessel: '[andere Runde]' } } as unknown as Zustand;
  const leer: Zustand = { art: 'leer', tage: [], weiter: null, ziffern: 'westlich' };
  const neuerLeer: Zustand = { ...leer, tage: [{ tag: '2027-01-05', anzahl: 2, ab: '2027-01-05T10:00:00.000Z' }] };

  it('eine Runde wird durch nichts ersetzt', () => {
    for (const neu of [leer, andere, { art: 'fehlt' } as const, null]) expect(nachDemLesen(runde, neu)).toBe(runde);
  });

  it('der Leerstand nimmt den neuen Stand oder die fällige Runde', () => {
    expect(nachDemLesen(leer, neuerLeer)).toBe(neuerLeer);
    expect(nachDemLesen(leer, runde)).toBe(runde);
    expect(nachDemLesen({ art: 'fehlt' }, runde)).toBe(runde);
  });

  it('scheitert das Lesen: beim ersten Mal der Hinweis, danach bleibt stehen, was da ist', () => {
    expect(nachDemLesen({ art: 'laedt' }, null)).toEqual({ art: 'fehlt' });
    expect(nachDemLesen(leer, null)).toBe(leer);
  });
});
