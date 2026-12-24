/**
 * Buchstabenschloss der Lektionen mit mehreren Lesezeichen: Der eine Ring trägt die Buchstaben, der andere, was hinter dem
 * Buchstaben steht (Lesezeichen, bei der Dehnung samt Dehnungsbuchstabe). Der Server liefert beide Ringe (`schlossringe.ts`), die Insel
 * fügt sie hier nur zusammen und stellt die Aufgaben.
 */
import { mischen, zufall } from './zufall';

export type RingBuchstabe = { name: string; zeichen: string; laut: string; /** kommt nie als Aufgabe vor */ frei?: true };
export type RingZeichen = {
  name: string;
  /** Zeichen auf einem Tatweel, damit es im Ring nicht in der Luft hängt */
  bild: string;
  /** Steht unter der Zeile (Kasra); im Ring rückt es dann nach oben statt nach unten in die Mitte */
  unten?: true;
  /** Mit Dehnungsbuchstabe */
  dehnt?: true;
  /** Codepunkte und Umschrift, die auf den Buchstaben folgen */
  nach: string;
  lautNach: string;
};
/** Stellung beider Ringe */
export type Stellung = { b: number; z: number };

export const RIEGEL = 6;
/** So weit liegt der nächste Buchstabe höchstens entfernt: ein kurzer Dreh am Telefon, wenige Tasten auf der Tastatur */
export const WEITESTER_DREH = 8;

export function fuege(b: RingBuchstabe, z: RingZeichen): { text: string; umschrift: string } {
  return { text: b.zeichen + z.nach, umschrift: b.laut + z.lautNach };
}

/** Sechs Stellungen, bei denen sich immer beide Ringe drehen; jedes Zeichen kommt gleich oft vor, kein Buchstabe zweimal. */
export function riegelfolge(
  buchstaben: readonly Pick<RingBuchstabe, 'frei'>[],
  zeichen: number,
  saat: number,
  start: Stellung = { b: 0, z: 0 },
): Stellung[] {
  const wuerfel = zufall(saat);
  const liste: Stellung[] = [];
  const genommen = new Set([start.b]);
  let zuletzt = start;
  let runde: number[] = [];
  while (liste.length < RIEGEL) {
    if (!runde.length) {
      runde = mischen(
        Array.from({ length: zeichen }, (_, i) => i),
        wuerfel,
      );
      if (runde[0] === zuletzt.z) runde.push(runde.shift()!);
    }
    const nah = buchstaben.flatMap((b, i) => {
      const weg = Math.abs(i - zuletzt.b);
      return b.frei || genommen.has(i) || weg < 2 || weg > WEITESTER_DREH ? [] : [i];
    });
    zuletzt = { b: nah[Math.floor(wuerfel() * nah.length)]!, z: runde.shift()! };
    genommen.add(zuletzt.b);
    liste.push(zuletzt);
  }
  return liste;
}
