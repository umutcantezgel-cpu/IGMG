import { describe, expect, it } from 'vitest';
import { buchstabenDer, LEKTIONEN } from '@/lib/elifbe/lektionen';
import { fuege, RIEGEL, riegelfolge, WEITESTER_DREH } from '@/lib/elifbe/schloss';
import { schlossringe } from '@/lib/elifbe/schlossringe';
import { erlaubt, silbe } from '@/lib/elifbe/silben';

const MIT_SCHLOSS = LEKTIONEN.filter((l) => l.arten.length > 1);
const SPRACHEN = ['de', 'tr', 'en'] as const;
const faelle = MIT_SCHLOSS.flatMap((l) => SPRACHEN.map((s) => ({ l, s, nr: l.nr })));

describe('Buchstabenschloss', () => {
  it('steht in den Lektionen 4, 7 und 8', () => {
    expect(MIT_SCHLOSS.map((l) => l.nr)).toEqual([4, 7, 8]);
  });

  it.each(faelle)('Lektion $nr, $s: Die Ringe ergeben genau die Silben der Tafel', ({ l, s }) => {
    const { buchstaben, zeichen } = schlossringe(l, s);
    const erlaubte = buchstabenDer(l).filter((b) => l.arten.every((a) => erlaubt(b, a)));
    expect(buchstaben).toHaveLength(l.nr === 8 ? 27 : 29);
    erlaubte.forEach((b, i) =>
      l.arten.forEach((a, j) => {
        const soll = silbe(b, a);
        expect(fuege(buchstaben[i]!, zeichen[j]!)).toEqual({ text: soll.text, umschrift: soll.umschrift[s] });
      }),
    );
  });

  it.each(faelle)('Lektion $nr, $s: Jede Stellung hat einen eindeutigen Namen und eine eindeutige Umschrift', ({ l, s }) => {
    const { buchstaben, zeichen } = schlossringe(l, s);
    const alle = buchstaben.flatMap((b) => zeichen.map((z) => ({ name: `${b.name} + ${z.name}`, laut: fuege(b, z).umschrift })));
    expect(new Set(alle.map((x) => x.name)).size).toBe(alle.length);
    expect(new Set(alle.map((x) => x.laut)).size).toBe(alle.length);
  });

  it.each(MIT_SCHLOSS.map((l) => [l.nr, l] as const))('Lektion %i: jeden Tag sechs lösbare Riegel, nah beieinander', (_nr, l) => {
    const { buchstaben, zeichen } = schlossringe(l, 'de');
    const gefragt = new Set<number>();
    for (let saat = 0; saat < 400; saat++) {
      // Auch „Wieder zuschließen“ mit einer beliebigen Stellung am Anfang
      const start = { b: (saat * 7) % buchstaben.length, z: saat % 3 };
      for (const von of [{ b: 0, z: 0 }, start]) {
        const folge = riegelfolge(buchstaben, zeichen.length, saat, von);
        expect(folge).toHaveLength(RIEGEL);
        expect(new Set(folge.map((f) => f.b)).size).toBe(RIEGEL);
        for (const z of [0, 1, 2]) expect(folge.filter((f) => f.z === z)).toHaveLength(2);
        folge.forEach((f, i) => {
          const vor = folge[i - 1] ?? von;
          expect(buchstaben[f.b]?.frei).toBeUndefined();
          expect(f.z).not.toBe(vor.z);
          expect(Math.abs(f.b - vor.b)).toBeGreaterThan(1);
          expect(Math.abs(f.b - vor.b)).toBeLessThanOrEqual(WEITESTER_DREH);
          gefragt.add(f.b);
        });
      }
    }
    expect(gefragt.size).toBe(buchstaben.filter((b) => !b.frei).length);
    expect(riegelfolge(buchstaben, 3, 4)).toEqual(riegelfolge(buchstaben, 3, 4));
  });
});
