import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eintritt, kante, RUECKMELDUNG, WECHSEL } from '@/lib/gestaltung/takt';

const css = readFileSync('src/app/globals.css', 'utf8');
const ms = (name: string) => Number(new RegExp(`--${name}: (\\d+)ms`).exec(css)?.[1]);

describe('Takt der Zustandswechsel (ADR 0055, „Flüssig“)', () => {
  it('trägt dieselben Dauern wie die Token', () => {
    expect(RUECKMELDUNG).toBe(ms('dauer-rueckmeldung'));
    expect(WECHSEL).toBe(ms('dauer-wechsel'));
  });

  it('lässt jeden neuen Eintrag nach höchstens 350 ms stehen', () => {
    for (let nr = 0; nr <= 200; nr++) {
      const { delay, duration } = eintritt(nr, true);
      expect(delay + duration).toBeLessThanOrEqual(350);
    }
    expect(eintritt(0, false).delay).toBe(0);
  });

  it('kappt den Weg einer Kante am Fensterrand', () => {
    // beide im Fenster: der ganze Weg
    expect(kante(300, 500, 800)).toEqual([-200, 0]);
    // beide darunter: nichts zu sehen, nichts zu bewegen
    const [von, bis] = kante(1200, 2000, 800);
    expect(von).toBe(bis);
    // aus dem Bild hinaus: nur bis zum Rand
    expect(kante(500, 2000, 800)).toEqual([-1500, -1200]);
  });
});
