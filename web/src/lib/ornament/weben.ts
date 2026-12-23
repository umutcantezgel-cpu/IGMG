/**
 * „Ihr Platz“ als gewebte Nische (`Platzteppich`, ADR 0055): ein Gebetsteppich aus Knoten, 40 breit und 58 hoch, wie auf Karopapier
 * gezeichnet. Gerechnet wird die linke Hälfte, die rechte ist ihr Spiegelbild. Zeile 0 liegt oben; gewebt wird von unten.
 */
export const KNOTEN = 8;
export const SPALTEN = 40;
export const ZEILEN = 58;
const HALB = SPALTEN / 2;

export type Garn = 'gruen-950' | 'zypresse' | 'minze' | 'koralle' | 'gold' | 'lampe';

/** Umriss der Ampel: halbe Breite je Zeile, von der Kette bis zum Fuß */
const AMPEL = [1, 1, 1, 1, 1, 1, 2, 3, 3, 2, 3, 4, 5, 5, 5, 4, 3, 2, 3];
const AMPEL_AB = 12;
/** Spitze der Nische und Tiefe ihrer Stufen: alle zwei Spalten eine Stufe um zwei Zeilen */
const SPITZE = 10;
const NISCHE = 12;
const scheitel = (c: number) => SPITZE + 2 * Math.floor(c / 2);
/** Achtstern aus Knoten: Quadrat und Raute übereinander */
const imStern = (dx: number, dy: number, r: number) => Math.max(dx, dy) <= r || dx + dy <= Math.round(r * 1.6);

/** Farbe eines Knotens; `x` zählt vom Rand zur Mitte (0 … 19) */
export function garn(x: number, y: number): Garn {
  const unten = ZEILEN - 1 - y;
  const rand = Math.min(x, y, unten);
  if (rand === 0) return 'gold';
  // Borte: Zacken wie am Reihenteppich darüber, an den Seiten gedreht
  if (rand <= 4) {
    const laengs = rand === x ? y : x;
    return Math.abs((laengs % 8) - 4) < rand - 1.5 ? 'gold' : 'gruen-950';
  }
  if (rand === 5) return 'gold';
  const c = HALB - 1 - x;
  const fuss = ZEILEN - 9;
  // Nische: Umriss in Gold, darin das helle Feld
  if (c <= NISCHE && y >= scheitel(Math.min(c, NISCHE)) - 1 && y <= fuss) {
    const innen = c < NISCHE && y > scheitel(c) && y < fuss && y > (c < NISCHE - 1 ? scheitel(c + 1) - 1 : 0);
    if (!innen) return 'gold';
    const a = y - AMPEL_AB;
    if (a >= 0 && a < AMPEL.length && c < AMPEL[a]) return a >= 12 && a <= 14 && c < 2 ? 'lampe' : 'koralle';
    const dy = Math.abs(y - 40.5);
    const dx = c + 0.5;
    if (imStern(dx, dy, 1.5)) return 'gold';
    if (imStern(dx, dy, 3.5)) return 'minze';
    if (imStern(dx, dy, 5.5)) return 'zypresse';
    return 'lampe';
  }
  // Eine Raute in jedem Zwickel
  const raute = (mx: number, my: number, r: number) => Math.abs(x - mx) + Math.abs(y - my) <= r;
  if (raute(10, 11, 1.9) && !raute(10, 11, 0.9)) return 'gold';
  return 'koralle';
}

/** Die Ampel allein, über die ganze Breite: Sie liegt über ihrem Schein, sobald sie brennt */
export const AMPELPFAD = AMPEL.map(
  (b, a) => `M${(HALB - b) * KNOTEN} ${(AMPEL_AB + a) * KNOTEN}h${2 * b * KNOTEN}v${KNOTEN}h${-2 * b * KNOTEN}z`,
).join('');
/** Fenster der Ampel: Hier sitzt das Licht */
export const LICHT = { x: (HALB - 2) * KNOTEN, y: (AMPEL_AB + 12) * KNOTEN, b: 4 * KNOTEN, h: 3 * KNOTEN };

/** Pfad je Garnfarbe über die linke Hälfte: gleiche Knoten einer Zeile sind ein Rechteck, gleiche Rechtecke untereinander ebenso */
export function webpfade(): { farbe: Garn; d: string }[] {
  const stuecke = new Map<Garn, string>();
  const offen = new Map<string, { farbe: Garn; x: number; w: number; y: number; h: number }>();
  const lege = (s: { farbe: Garn; x: number; w: number; y: number; h: number }) =>
    stuecke.set(s.farbe, `${stuecke.get(s.farbe) ?? ''}M${s.x * KNOTEN} ${s.y * KNOTEN}h${s.w * KNOTEN}v${s.h * KNOTEN}h${-s.w * KNOTEN}z`);
  for (let y = 0; y <= ZEILEN; y++) {
    const jetzt = new Set<string>();
    for (let x = 0; y < ZEILEN && x < HALB;) {
      const farbe = garn(x, y);
      let w = 1;
      while (x + w < HALB && garn(x + w, y) === farbe) w++;
      const id = `${farbe} ${x} ${w}`;
      jetzt.add(id);
      const alt = offen.get(id);
      if (alt) alt.h++;
      else offen.set(id, { farbe, x, w, y, h: 1 });
      x += w;
    }
    for (const [id, s] of offen)
      if (!jetzt.has(id)) {
        lege(s);
        offen.delete(id);
      }
  }
  return [...stuecke].map(([farbe, d]) => ({ farbe, d }));
}
