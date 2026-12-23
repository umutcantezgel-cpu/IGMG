import type { NetzwerkSchluessel } from './netzwerk';

/** Fächer für „Mehr bei der IGMG“ (`/igmg`): vier Fragen statt einer Liste. Reihenfolge = Anzeige. */
export const FAECHER = ['verband', 'alltag', 'dabei', 'lesen'] as const;
export type Fach = (typeof FAECHER)[number];

const FACH: Partial<Record<NetzwerkSchluessel, Fach>> = {
  freitagspredigt: 'alltag',
  gebetskalender: 'alltag',
  ramazanYoldasim: 'alltag',
  umreYoldasim: 'alltag',
  reisen: 'alltag',
  hasene: 'alltag',
  zakatRechner: 'alltag',
  ukba: 'alltag',
  ehz: 'alltag',
  kinderclub: 'alltag',
  qalam: 'alltag',
  klimaRatgeber: 'alltag',
  mitgliedschaft: 'dabei',
  kontakt: 'dabei',
  frauenorganisation: 'dabei',
  jugendorganisation: 'dabei',
  frauenjugendorganisation: 'dabei',
  perspektif: 'lesen',
  camiaHaber: 'lesen',
  sabahUlkesi: 'lesen',
  islamSchnellErklaert: 'lesen',
  derIslam: 'lesen',
  feste: 'lesen',
};

/** Ordnet Verweise den Fächern zu; leere Fächer entfallen, die Reihenfolge der Redaktion bleibt je Fach erhalten.
 * Eigene Verweise der Redaktion und alles ohne Zuordnung stehen beim Verband. */
export function nachFaechern<T>(eintraege: readonly (NetzwerkSchluessel | T)[]): { fach: Fach; eintraege: (NetzwerkSchluessel | T)[] }[] {
  const fachVon = (e: NetzwerkSchluessel | T): Fach => (typeof e === 'string' ? FACH[e as NetzwerkSchluessel] : undefined) ?? 'verband';
  return FAECHER.map((fach) => ({ fach, eintraege: eintraege.filter((e) => fachVon(e) === fach) })).filter((f) => f.eintraege.length);
}
