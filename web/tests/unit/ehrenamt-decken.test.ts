import { describe, expect, it } from 'vitest';
import {
  deckeVor,
  lagen,
  mindestens,
  setzeMuendliche,
  stelleTeller,
  tellerIn,
  tischAus,
  VORSCHLAEGE,
  wendeTeller,
} from '@/lib/ehrenamt/decken';
import { HOECHSTENS_TELLER, SPEISEN } from '@/lib/ehrenamt/symbole';

/** Der Tisch beim Decken (Welle 30): Zusagen bleiben immer stehen, jeder Teller behält seine Kennung */
describe('Tafel decken', () => {
  const tisch = tischAus([{ speise: 'brot', teller: 5, zusagen: 2, ohneKonto: 1 }]);
  const brot = tisch.plaetze.brot;

  it('zeigt Zusagen, mündliche Zusagen und leere Teller in dieser Reihenfolge', () => {
    expect(lagen(brot, 2)).toEqual(['konto', 'konto', 'muendlich', 'leer', 'leer']);
    expect(mindestens(brot, 2)).toBe(3);
  });

  it('nimmt nur leere Teller weg und hört bei den Zusagen auf', () => {
    expect(stelleTeller(brot, 4, 2, 1).map((p) => p.id)).toEqual([0, 1, 2, 3]);
    expect(stelleTeller(brot, 0, 2, 1).map((p) => p.id)).toEqual([0, 1, 2]);
    // Der letzte ist mündlich vergeben: Dann geht der davor
    expect(stelleTeller(wendeTeller(brot, 4), 4, 2, 1).map((p) => p.id)).toEqual([0, 1, 2, 4]);
  });

  it('stellt höchstens zwölf Teller hin, jeder mit neuer Kennung', () => {
    const voll = stelleTeller(brot, 99, 2, 1);
    expect(voll).toHaveLength(HOECHSTENS_TELLER);
    expect(new Set(voll.map((p) => p.id)).size).toBe(HOECHSTENS_TELLER);
  });

  it('verteilt mündliche Zusagen auf leere Teller und nie mehr, als da sind', () => {
    expect(lagen(setzeMuendliche(brot, 9, 2), 2)).toEqual(['konto', 'konto', 'muendlich', 'muendlich', 'muendlich']);
    expect(lagen(setzeMuendliche(brot, 0, 2), 2)).toEqual(['konto', 'konto', 'leer', 'leer', 'leer']);
  });

  it('jeder Vorschlag passt auf den Tisch', () => {
    for (const v of Object.keys(VORSCHLAEGE) as (keyof typeof VORSCHLAEGE)[]) {
      const gedeckt = deckeVor(tischAus([]), v);
      expect(SPEISEN.reduce((n, s) => n + gedeckt.plaetze[s].length, 0)).toBe(tellerIn(v));
    }
  });
});
