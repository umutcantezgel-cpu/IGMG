import { buendle, type Buendel } from './buendel';
import { farbeBei, farbenNachMenge, netzFuer, zellen } from './raster';
import type { Punkt } from './stern';
import { GLASUREN, type Glasur, type Raster, WAND } from './werkstatt';

/**
 * Hintergrundbild aus der eigenen Wand (Fliesenwerkstatt): Unten steht die Wand, nach oben werden die Fliesen kleiner und
 * verlieren sich im Grund. So bleibt es oben ruhig für Uhr und Datum. Reine Rechnung, ohne DOM.
 */
export const GERAETE = ['telefon', 'tablet', 'rechner'] as const;
export type Geraet = (typeof GERAETE)[number];
/**
 * Bildpunkte; Breite in Fliesen, bei den großen Zwölfsternen in ganzen Sternen (`gross`); Anteil der Höhe von unten: bis
 * `ganz` steht die Wand, ab `leer` ist Ruhe für Uhr und Datum.
 */
export type Mass = { b: number; h: number; fliesen: number; gross: number; ganz: number; leer: number };
export const MASSE: Record<Geraet, Mass> = {
  telefon: { b: 1290, h: 2796, fliesen: 5, gross: 3, ganz: 0.26, leer: 0.74 },
  tablet: { b: 2048, h: 2732, fliesen: 7, gross: 5, ganz: 0.24, leer: 0.68 },
  rechner: { b: 2560, h: 1600, fliesen: 13, gross: 7, ganz: 0.22, leer: 0.64 },
};
export type Hintergrund = { breite: number; hoehe: number; grund: number; teile: Buendel[] };

/** Glasuren der Wand, die als Grund taugen: zuerst die der Zwischenfelder, höchstens vier */
export function gruende(raster: Raster, farben: readonly number[]): number[] {
  const netz = netzFuer(raster);
  const felder = farben.filter((_, nr) => netz.orte[nr]?.art === 'feld');
  const erste = [...new Set(felder)].sort((a, b) => felder.filter((f) => f === b).length - felder.filter((f) => f === a).length)[0];
  return [...new Set([erste ?? 0, ...farbenNachMenge(netz, farben)])].slice(0, 4);
}

/** Auf hellem Grund steht die Uhr dunkel. */
export const istHell = (glasur: number) =>
  (['papier', 'tuerkis-hell', 'gold'] as readonly (Glasur | undefined)[]).includes(GLASUREN[glasur]);

export function hintergrund(raster: Raster, innen: number, farben: readonly number[], grund: number, mass: Mass): Hintergrund {
  const breite = raster === 'zwoelf' ? (mass.gross * WAND) / 3 : mass.fliesen * 100;
  const hoehe = Math.round((breite * mass.h) / mass.b);
  const x0 = (WAND - breite) / 2;
  const y0 = WAND - hoehe;
  const bei = farbeBei(netzFuer(raster), farben);
  const rang = { feld: 0, stern: 1, kern: 2 };
  const teile = zellen(raster, innen, { x0, y0: y0 + hoehe * (1 - mass.leer), x1: x0 + breite, y1: WAND }).flatMap((z) => {
    // Zwischenfelder von Acht- und Zwölfsternen läsen sich allein als Kreuze: Dort trägt der Grund das Muster
    if (raster !== 'zehn' && z.art === 'feld') return [];
    const hoch = (WAND - z.y) / hoehe + (z.art === 'feld' ? 0.05 : 0);
    const t = Math.min(1, Math.max(0, (hoch - mass.ganz) / (mass.leer - mass.ganz)));
    const groesse = 1 - t * t * (3 - 2 * t);
    const farbe = bei(z.art, z.x, z.y);
    // Die Fuge zeigt den Grund: Jede Fliese ist ein wenig kleiner als ihr Platz
    if (groesse < 0.07 || (farbe === grund && z.art !== 'kern')) return [];
    const s = groesse * (z.art === 'feld' ? 0.93 : 0.96);
    return [{ p: z.p.map((q): Punkt => [z.x + (q[0] - z.x) * s - x0, z.y + (q[1] - z.y) * s - y0]), farbe, lage: rang[z.art] }];
  });
  return { breite, hoehe, grund, teile: buendle(teile) };
}

/** Als eigenständiges SVG in Bildpunkten */
export function hintergrundSvg(h: Hintergrund, mass: { b: number; h: number }, farbe: (g: Glasur) => string): string {
  const f = (nr: number) => farbe(GLASUREN[nr] ?? 'papier');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${h.breite} ${h.hoehe}" width="${mass.b}" height="${mass.h}" preserveAspectRatio="xMidYMax slice">` +
    `<path d="M0 0H${h.breite}V${h.hoehe}H0z" fill="${f(h.grund)}"/>` +
    h.teile.map((t) => `<path d="${t.d}" fill="${f(t.farbe)}"/>`).join('') +
    '</svg>'
  );
}
