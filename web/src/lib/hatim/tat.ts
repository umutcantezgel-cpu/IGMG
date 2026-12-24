import type { CuzStand } from './dienst';

/** Was man mit einem Cüz tut: nehmen, als gelesen melden, das gleich darauf zurücknehmen, zurückgeben */
export type CuzTat = 'nimm' | 'gelesen' | 'doch' | 'zurueck';

/** Höchstens so viele Cüz liest man zugleich (wie `uebernehmeCuz`) */
export const HOECHSTENS = 3;

export type Kastenstand = {
  teile: readonly CuzStand[];
  /** Eigene, die ich noch lese, in der Reihenfolge der Übernahme */
  eigene: readonly number[];
  /** Eigene, die ich gelesen habe */
  geschafft: readonly number[];
};

/** Der Kasten gleich nach dem Tipp, noch bevor der Server antwortet */
export function nachTat(k: Kastenstand, { tat, cuz }: { tat: CuzTat; cuz: number }): Kastenstand {
  const stand: CuzStand = tat === 'gelesen' ? 'gelesen' : tat === 'zurueck' ? 'frei' : 'vergeben';
  const ohne = (l: readonly number[]) => l.filter((n) => n !== cuz);
  return {
    teile: k.teile.map((s, i) => (i + 1 === cuz ? stand : s)),
    eigene: stand === 'vergeben' ? [...ohne(k.eigene), cuz] : ohne(k.eigene),
    geschafft: stand === 'gelesen' ? [...ohne(k.geschafft), cuz] : ohne(k.geschafft),
  };
}
