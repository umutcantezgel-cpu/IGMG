/** Maße und Umrisse des Rings der Amtszeiten (Feld 500 × 500, Mitte 250/250). Genutzt vom Kopfbild und vom Jahresrad. */
export const AUSSEN = 246;
export const INNEN = 150;
/** Halbe Fuge zwischen zwei Amtszeiten */
const FUGE = 2.5;
/** Der Ring bleibt oben offen: Die Geschichte geht weiter. */
export const LUECKE = 0.05;

export const rund = (n: number) => Math.round(n * 100) / 100;

/** Punkt auf dem Ring; Anteil 0…1 läuft im Uhrzeigersinn ab der Lücke oben. */
function punkt(anteil: number, radius: number, versatz = 0): string {
  const winkel = (LUECKE / 2 + anteil * (1 - LUECKE)) * 2 * Math.PI - Math.PI / 2 + versatz / radius;
  return `${rund(250 + Math.cos(winkel) * radius)} ${rund(250 + Math.sin(winkel) * radius)}`;
}

/** Umriss einer Amtszeit als Pfad */
export function feld(von: number, bis: number): string {
  const gross = (bis - von) * (1 - LUECKE) > 0.5 ? 1 : 0;
  return [
    `M${punkt(von, INNEN, FUGE)}`,
    `L${punkt(von, AUSSEN, FUGE)}`,
    `A${AUSSEN} ${AUSSEN} 0 ${gross} 1 ${punkt(bis, AUSSEN, -FUGE)}`,
    `L${punkt(bis, INNEN, -FUGE)}`,
    `A${INNEN} ${INNEN} 0 ${gross} 0 ${punkt(von, INNEN, FUGE)}Z`,
  ].join('');
}
