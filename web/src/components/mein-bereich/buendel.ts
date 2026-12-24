import type { KindKurz, KindTermin } from '@/server/queries/mein-bereich/kinder';

export type Terminbuendel = {
  schluessel: string;
  termin: KindTermin;
  /** Alle eigenen Kinder dieser Gruppe, abgemeldete am Schluss */
  kinder: { id: string; name: string; abgemeldet: boolean }[];
};

/** So viele Termine stehen oben auf „Meine Kinder“ */
const HOECHSTENS = 2;

/**
 * Die nächsten Termine der Familie: je Tag, Uhrzeit und Gruppe ein Bündel mit allen Kindern dieser Gruppe, der früheste zuerst.
 * Ein abgemeldetes Kind bleibt mit seinem Zusatz stehen – sonst sähe es aus, als hätte es an dem Tag keinen Unterricht.
 */
export function terminbuendel(kinder: KindKurz[]): Terminbuendel[] {
  const nach = new Map<string, Terminbuendel>();
  for (const { id, name, termine } of kinder) {
    for (const termin of termine) {
      const schluessel = [termin.datum, termin.beginn ?? '', termin.ende ?? '', termin.gruppeId].join('|');
      const da = nach.get(schluessel) ?? { schluessel, termin, kinder: [] };
      da.kinder.push({ id, name, abgemeldet: termin.abgemeldet });
      nach.set(schluessel, da);
    }
  }
  return [...nach.values()]
    .sort((a, b) => (a.schluessel < b.schluessel ? -1 : 1))
    .slice(0, HOECHSTENS)
    .map((b) => ({ ...b, kinder: b.kinder.toSorted((x, y) => Number(x.abgemeldet) - Number(y.abgemeldet)) }));
}
